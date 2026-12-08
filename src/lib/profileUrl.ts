import { supabase } from "@/integrations/supabase/client"

// The generated Supabase types predate these functions
const db = supabase as any

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isProfileId = (value: string) => UUID_RE.test(value)

/** `/profile/<slug>` when the profile has one, otherwise `/profile/<id>` */
export const profilePath = (profile: { id: string; slug?: string | null }) =>
	`/profile/${encodeURIComponent(profile.slug || profile.id)}`

/**
 * Turn the `/profile/:param` segment into a profile id. Accepts the readable
 * slug (`jane-wanjiku`) or, for older links, the id itself.
 */
export async function resolveProfileParam(param: string): Promise<string | null> {
	if (isProfileId(param)) return param
	const { data, error } = await db.rpc("resolve_profile_slug", { p_slug: param })
	if (error) return null
	return (data as string | null) ?? null
}

/** The readable slug for a profile, or null (e.g. before the migration is applied) */
export async function getProfileSlug(profileId: string): Promise<string | null> {
	const { data, error } = await db.rpc("get_profile_slug", { p_profile_id: profileId })
	if (error) return null
	return (data as string | null) ?? null
}
