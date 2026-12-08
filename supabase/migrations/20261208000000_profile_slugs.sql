-- ============================================================
-- Readable profile URLs: /profile/jane-wanjiku instead of /profile/<uuid>
--
--   * profiles.slug: unique, generated from the person's name (or the
--     organisation name for companies); clashes get -2, -3, ...
--   * Regenerated when the name changes; can't be set directly by clients
--   * resolve_profile_slug / get_profile_slug: lookups that work regardless
--     of the connection-based profile visibility rules
-- ============================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS slug text;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_slug_key ON public.profiles (slug);

-- "Jane Wanjiku-Otieno" -> "jane-wanjiku-otieno"
CREATE OR REPLACE FUNCTION public.slugify_profile_name(p_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT nullif(
    left(
      btrim(regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9]+', '-', 'g'), '-'),
      60
    ),
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.profile_display_name(p_user_type text, p_full_name text, p_organization text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN lower(coalesce(p_user_type, '')) = 'company' THEN coalesce(nullif(btrim(p_organization), ''), p_full_name)
    ELSE p_full_name
  END;
$$;

CREATE OR REPLACE FUNCTION public.generate_profile_slug(p_name text, p_profile_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_base text := coalesce(public.slugify_profile_name(p_name), 'member');
  v_candidate text;
  v_n int := 1;
BEGIN
  -- Keep clear of fixed routes (/profile/settings) and of anything that
  -- would be mistaken for a user id
  IF v_base IN ('settings', 'edit', 'new', 'me')
     OR v_base ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    v_base := v_base || '-profile';
  END IF;

  v_candidate := v_base;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE slug = v_candidate AND id <> p_profile_id) LOOP
    v_n := v_n + 1;
    v_candidate := v_base || '-' || v_n;
  END LOOP;

  RETURN v_candidate;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_profile_slug()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_name text := public.profile_display_name(NEW.user_type, NEW.full_name, NEW.organization);
  v_old_name text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    v_old_name := public.profile_display_name(OLD.user_type, OLD.full_name, OLD.organization);
  END IF;

  IF TG_OP = 'INSERT'
     OR OLD.slug IS NULL
     OR public.slugify_profile_name(v_new_name) IS DISTINCT FROM public.slugify_profile_name(v_old_name) THEN
    NEW.slug := public.generate_profile_slug(v_new_name, NEW.id);
  ELSE
    -- Name unchanged: the slug can't be edited directly
    NEW.slug := OLD.slug;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Never block a signup or profile save because of the slug; the app falls
  -- back to the id-based URL when slug is NULL
  RAISE WARNING 'set_profile_slug failed: %', SQLERRM;
  IF TG_OP = 'UPDATE' THEN
    NEW.slug := OLD.slug;
  ELSE
    NEW.slug := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_profile_slug ON public.profiles;
CREATE TRIGGER set_profile_slug
  BEFORE INSERT OR UPDATE OF full_name, organization, user_type, slug ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profile_slug();

-- Backfill existing profiles, oldest first so earlier members get the
-- clean slug when names clash
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT id FROM public.profiles WHERE slug IS NULL ORDER BY created_at NULLS LAST, id
  LOOP
    UPDATE public.profiles SET slug = NULL WHERE id = r.id;
  END LOOP;
END
$$;

-- Lookups used by the profile page (work even when the profile itself is
-- only partly visible to the viewer)
CREATE OR REPLACE FUNCTION public.resolve_profile_slug(p_slug text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.profiles WHERE slug = lower(btrim(p_slug)) LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_profile_slug(p_profile_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT slug FROM public.profiles WHERE id = p_profile_id;
$$;

REVOKE ALL ON FUNCTION public.resolve_profile_slug(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_profile_slug(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_profile_slug(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_profile_slug(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
