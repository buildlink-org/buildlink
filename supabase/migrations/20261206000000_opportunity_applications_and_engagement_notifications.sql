-- ============================================================
-- Engagement notifications + opportunity applications
--
--   1. Allow the new notification types ('application', ...)
--   2. Notify post authors when someone likes / comments on a post
--      (done in the database so every client path is covered)
--   3. Stream notifications over realtime so the header counter updates live
--   4. opportunity_applications: the INTERESTED -> APPLY -> Submissions /
--      Interests flow for opportunity posts, with status transitions
--      enforced server-side and notifications for each step
-- ============================================================

-- -------------------------------------------------------
-- 1. Notification types
-- -------------------------------------------------------
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;

-- NOT VALID: don't fail on legacy rows, but enforce for every new row
ALTER TABLE public.notifications
ADD CONSTRAINT notifications_type_check
CHECK (type IN (
  'like',
  'comment',
  'share',
  'post_share',
  'repost',
  'follow',
  'connection',
  'connection_request',
  'connection_accepted',
  'message',
  'mentorship',
  'mentorship_request',
  'mentorship_accepted',
  'rating',
  'general',
  'system',
  'booking',
  'booking_confirmed',
  'booking_cancelled',
  'mention',
  'post',
  'job',
  'training',
  'application',
  'application_update'
)) NOT VALID;

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
  ON public.notifications (user_id, created_at DESC)
  WHERE read = false;

-- -------------------------------------------------------
-- 2. Like / comment notifications
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_post_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_author uuid;
  v_link text;
BEGIN
  IF NEW.type IS DISTINCT FROM 'like' THEN
    RETURN NEW;
  END IF;

  SELECT author_id INTO v_author FROM public.posts WHERE id = NEW.post_id;
  IF v_author IS NULL OR v_author = NEW.user_id THEN
    RETURN NEW;
  END IF;

  v_link := '/feed?post=' || NEW.post_id::text;

  -- Like -> unlike -> like shouldn't stack up duplicate unread notifications
  IF EXISTS (
    SELECT 1 FROM public.notifications
    WHERE user_id = v_author
      AND from_user_id = NEW.user_id
      AND type = 'like'
      AND link = v_link
      AND read = false
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, type, content, from_user_id, link)
  VALUES (v_author, 'like', 'liked your post', NEW.user_id, v_link);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Never block the like itself because of a notification problem
  RAISE WARNING 'notify_post_like failed: %', SQLERRM;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_notify_post_like ON public.post_interactions;
CREATE TRIGGER trigger_notify_post_like
  AFTER INSERT ON public.post_interactions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_post_like();

CREATE OR REPLACE FUNCTION public.notify_post_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_author uuid;
  v_snippet text;
BEGIN
  SELECT author_id INTO v_author FROM public.posts WHERE id = NEW.post_id;
  IF v_author IS NULL OR v_author = NEW.author_id THEN
    RETURN NEW;
  END IF;

  v_snippet := btrim(regexp_replace(coalesce(NEW.content, ''), '\s+', ' ', 'g'));
  IF length(v_snippet) > 80 THEN
    v_snippet := left(v_snippet, 77) || '...';
  END IF;

  INSERT INTO public.notifications (user_id, type, content, from_user_id, link)
  VALUES (
    v_author,
    'comment',
    CASE WHEN v_snippet = '' THEN 'commented on your post'
         ELSE 'commented on your post: "' || v_snippet || '"' END,
    NEW.author_id,
    '/feed?post=' || NEW.post_id::text
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'notify_post_comment failed: %', SQLERRM;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_notify_post_comment ON public.comments;
CREATE TRIGGER trigger_notify_post_comment
  AFTER INSERT ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_post_comment();

-- -------------------------------------------------------
-- 3. Realtime for notifications
-- -------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'notifications'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END
$$;

-- -------------------------------------------------------
-- 4. Opportunity applications
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.opportunity_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  poster_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 2000),
  phone text CHECK (phone IS NULL OR char_length(phone) <= 40),
  email text CHECK (email IS NULL OR char_length(email) <= 254),
  portfolio_url text CHECK (portfolio_url IS NULL OR char_length(portfolio_url) <= 500),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN (
    'submitted',   -- applicant applied
    'reviewing',   -- poster opened / is reviewing
    'shortlisted', -- poster shortlisted
    'interview',   -- poster invited to interview
    'offered',     -- poster made an offer (selection)
    'accepted',    -- applicant accepted the offer
    'declined',    -- applicant declined the offer
    'rejected',    -- poster rejected
    'withdrawn'    -- applicant withdrew
  )),
  poster_note text CHECK (poster_note IS NULL OR char_length(poster_note) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, applicant_id)
);

CREATE INDEX IF NOT EXISTS opportunity_applications_poster_idx
  ON public.opportunity_applications (poster_id, created_at DESC);
CREATE INDEX IF NOT EXISTS opportunity_applications_applicant_idx
  ON public.opportunity_applications (applicant_id, created_at DESC);

ALTER TABLE public.opportunity_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Applicants can apply" ON public.opportunity_applications;
CREATE POLICY "Applicants can apply"
  ON public.opportunity_applications
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = applicant_id);

DROP POLICY IF EXISTS "Participants can view applications" ON public.opportunity_applications;
CREATE POLICY "Participants can view applications"
  ON public.opportunity_applications
  FOR SELECT TO authenticated
  USING (auth.uid() = applicant_id OR auth.uid() = poster_id);

DROP POLICY IF EXISTS "Participants can update applications" ON public.opportunity_applications;
CREATE POLICY "Participants can update applications"
  ON public.opportunity_applications
  FOR UPDATE TO authenticated
  USING (auth.uid() = applicant_id OR auth.uid() = poster_id)
  WITH CHECK (auth.uid() = applicant_id OR auth.uid() = poster_id);

-- No DELETE policy: applicants withdraw instead, so the poster keeps a history

-- Title = first line of the post with the markdown heading stripped
CREATE OR REPLACE FUNCTION public.opportunity_title(p_content text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT left(
    coalesce(
      nullif(btrim(regexp_replace(split_part(coalesce(p_content, ''), E'\n', 1), '^#+\s*', '')), ''),
      'your opportunity'
    ),
    120
  );
$$;

CREATE OR REPLACE FUNCTION public.opportunity_applications_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post record;
BEGIN
  SELECT id, author_id, location, category INTO v_post
  FROM public.posts WHERE id = NEW.post_id;

  IF v_post.id IS NULL THEN
    RAISE EXCEPTION 'Opportunity not found' USING ERRCODE = 'P0002';
  END IF;

  IF coalesce(v_post.location, '') <> 'opportunity' AND coalesce(v_post.category, '') <> 'opportunity' THEN
    RAISE EXCEPTION 'You can only apply to opportunity posts' USING ERRCODE = '22023';
  END IF;

  IF v_post.author_id = NEW.applicant_id THEN
    RAISE EXCEPTION 'You cannot apply to your own opportunity' USING ERRCODE = '22023';
  END IF;

  -- Never trust these from the client
  NEW.poster_id := v_post.author_id;
  NEW.status := 'submitted';
  NEW.poster_note := NULL;
  NEW.created_at := now();
  NEW.updated_at := now();
  NEW.message := btrim(NEW.message);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS opportunity_applications_before_insert ON public.opportunity_applications;
CREATE TRIGGER opportunity_applications_before_insert
  BEFORE INSERT ON public.opportunity_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.opportunity_applications_before_insert();

CREATE OR REPLACE FUNCTION public.opportunity_applications_before_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  -- Identity columns never change
  IF NEW.post_id <> OLD.post_id OR NEW.applicant_id <> OLD.applicant_id
     OR NEW.poster_id <> OLD.poster_id OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'Application ownership cannot be changed' USING ERRCODE = '42501';
  END IF;

  -- Service role / SQL editor (no JWT) may do anything else
  IF v_uid IS NULL THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  IF v_uid = OLD.poster_id THEN
    -- The poster moves the application through the pipeline; the
    -- applicant's answers stay as submitted
    IF NEW.message IS DISTINCT FROM OLD.message OR NEW.phone IS DISTINCT FROM OLD.phone
       OR NEW.email IS DISTINCT FROM OLD.email OR NEW.portfolio_url IS DISTINCT FROM OLD.portfolio_url THEN
      RAISE EXCEPTION 'Only the applicant can edit their application' USING ERRCODE = '42501';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF OLD.status IN ('accepted', 'declined', 'withdrawn') THEN
        RAISE EXCEPTION 'This application is closed' USING ERRCODE = '22023';
      END IF;
      IF NEW.status NOT IN ('reviewing', 'shortlisted', 'interview', 'offered', 'rejected') THEN
        RAISE EXCEPTION 'Invalid status for the poster: %', NEW.status USING ERRCODE = '22023';
      END IF;
    END IF;

  ELSIF v_uid = OLD.applicant_id THEN
    IF NEW.poster_note IS DISTINCT FROM OLD.poster_note THEN
      RAISE EXCEPTION 'Only the poster can add notes' USING ERRCODE = '42501';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF NEW.status IN ('accepted', 'declined') THEN
        IF OLD.status <> 'offered' THEN
          RAISE EXCEPTION 'There is no offer to respond to' USING ERRCODE = '22023';
        END IF;
      ELSIF NEW.status = 'withdrawn' THEN
        IF OLD.status IN ('accepted', 'declined', 'rejected', 'withdrawn') THEN
          RAISE EXCEPTION 'This application is closed' USING ERRCODE = '22023';
        END IF;
      ELSE
        RAISE EXCEPTION 'Invalid status for the applicant: %', NEW.status USING ERRCODE = '22023';
      END IF;
    ELSIF OLD.status <> 'submitted' AND (
      NEW.message IS DISTINCT FROM OLD.message OR NEW.phone IS DISTINCT FROM OLD.phone
      OR NEW.email IS DISTINCT FROM OLD.email OR NEW.portfolio_url IS DISTINCT FROM OLD.portfolio_url
    ) THEN
      RAISE EXCEPTION 'The application can no longer be edited' USING ERRCODE = '22023';
    END IF;

  ELSE
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS opportunity_applications_before_update ON public.opportunity_applications;
CREATE TRIGGER opportunity_applications_before_update
  BEFORE UPDATE ON public.opportunity_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.opportunity_applications_before_update();

CREATE OR REPLACE FUNCTION public.opportunity_applications_notify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_title text;
  v_content text;
  v_recipient uuid;
  v_sender uuid;
  v_type text := 'application_update';
  v_link text;
BEGIN
  SELECT public.opportunity_title(content) INTO v_title FROM public.posts WHERE id = NEW.post_id;
  v_title := coalesce(v_title, 'your opportunity');

  IF TG_OP = 'INSERT' THEN
    v_type := 'application';
    v_recipient := NEW.poster_id;
    v_sender := NEW.applicant_id;
    v_content := 'applied to "' || v_title || '"';
    v_link := '/feed?inbox=submissions&application=' || NEW.id::text;
  ELSE
    IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
      RETURN NEW;
    END IF;

    IF NEW.status IN ('accepted', 'declined', 'withdrawn') THEN
      -- Applicant acted -> tell the poster
      v_recipient := NEW.poster_id;
      v_sender := NEW.applicant_id;
      v_link := '/feed?inbox=submissions&application=' || NEW.id::text;
      v_content := CASE NEW.status
        WHEN 'accepted' THEN 'accepted your offer for "' || v_title || '"'
        WHEN 'declined' THEN 'declined your offer for "' || v_title || '"'
        ELSE 'withdrew their application for "' || v_title || '"'
      END;
    ELSE
      -- Poster acted -> tell the applicant
      v_recipient := NEW.applicant_id;
      v_sender := NEW.poster_id;
      v_link := '/feed?inbox=interests&application=' || NEW.id::text;
      v_content := CASE NEW.status
        WHEN 'reviewing' THEN 'is reviewing your application for "' || v_title || '"'
        WHEN 'shortlisted' THEN 'shortlisted you for "' || v_title || '"'
        WHEN 'interview' THEN 'invited you to interview for "' || v_title || '"'
        WHEN 'offered' THEN 'sent you an offer for "' || v_title || '"'
        WHEN 'rejected' THEN 'updated your application for "' || v_title || '"'
        ELSE 'updated your application for "' || v_title || '"'
      END;
    END IF;
  END IF;

  INSERT INTO public.notifications (user_id, type, content, from_user_id, link)
  VALUES (v_recipient, v_type, v_content, v_sender, v_link);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'opportunity_applications_notify failed: %', SQLERRM;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS opportunity_applications_notify ON public.opportunity_applications;
CREATE TRIGGER opportunity_applications_notify
  AFTER INSERT OR UPDATE ON public.opportunity_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.opportunity_applications_notify();

-- -------------------------------------------------------
-- Inbox queries (joined with the other party's profile)
-- -------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_my_opportunity_submissions();
CREATE OR REPLACE FUNCTION public.get_my_opportunity_submissions()
RETURNS TABLE (
  id uuid,
  post_id uuid,
  post_content text,
  applicant_id uuid,
  applicant_name text,
  applicant_avatar text,
  applicant_profession text,
  message text,
  phone text,
  email text,
  portfolio_url text,
  status text,
  poster_note text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.id, a.post_id, p.content,
         a.applicant_id, pr.full_name, pr.avatar, pr.profession,
         a.message, a.phone, a.email, a.portfolio_url,
         a.status, a.poster_note, a.created_at, a.updated_at
  FROM public.opportunity_applications a
  JOIN public.posts p ON p.id = a.post_id
  LEFT JOIN public.profiles pr ON pr.id = a.applicant_id
  WHERE a.poster_id = auth.uid()
  ORDER BY a.created_at DESC;
$$;

DROP FUNCTION IF EXISTS public.get_my_opportunity_applications();
CREATE OR REPLACE FUNCTION public.get_my_opportunity_applications()
RETURNS TABLE (
  id uuid,
  post_id uuid,
  post_content text,
  poster_id uuid,
  poster_name text,
  poster_avatar text,
  poster_profession text,
  message text,
  phone text,
  email text,
  portfolio_url text,
  status text,
  poster_note text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.id, a.post_id, p.content,
         a.poster_id, pr.full_name, pr.avatar, pr.profession,
         a.message, a.phone, a.email, a.portfolio_url,
         a.status, a.poster_note, a.created_at, a.updated_at
  FROM public.opportunity_applications a
  JOIN public.posts p ON p.id = a.post_id
  LEFT JOIN public.profiles pr ON pr.id = a.poster_id
  WHERE a.applicant_id = auth.uid()
  ORDER BY a.updated_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_my_opportunity_submissions() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_my_opportunity_applications() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_opportunity_submissions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_opportunity_applications() TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.opportunity_applications TO authenticated;

NOTIFY pgrst, 'reload schema';
