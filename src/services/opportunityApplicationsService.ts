import { supabase } from "@/integrations/supabase/client"

// The generated Supabase types predate this table, so go through an untyped client
const db = supabase as any

export type ApplicationStatus =
	| "submitted"
	| "reviewing"
	| "shortlisted"
	| "interview"
	| "offered"
	| "accepted"
	| "declined"
	| "rejected"
	| "withdrawn"

/** Statuses the poster can move an application to */
export type PosterStatus = Extract<ApplicationStatus, "reviewing" | "shortlisted" | "interview" | "offered" | "rejected">
/** Statuses the applicant can move their own application to */
export type ApplicantStatus = Extract<ApplicationStatus, "accepted" | "declined" | "withdrawn">

export const CLOSED_STATUSES: ApplicationStatus[] = ["accepted", "declined", "rejected", "withdrawn"]

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
	submitted: "Submitted",
	reviewing: "Reviewing",
	shortlisted: "Shortlisted",
	interview: "Interview",
	offered: "Offer",
	accepted: "Accepted",
	declined: "Declined",
	rejected: "Not selected",
	withdrawn: "Withdrawn",
}

export interface ApplicationInput {
	postId: string
	applicantId: string
	message: string
	phone?: string
	email?: string
	portfolioUrl?: string
}

interface ApplicationBase {
	id: string
	post_id: string
	post_content: string
	message: string
	phone: string | null
	email: string | null
	portfolio_url: string | null
	status: ApplicationStatus
	poster_note: string | null
	created_at: string
	updated_at: string
}

/** An application to one of my opportunities (poster's inbox) */
export interface Submission extends ApplicationBase {
	applicant_id: string
	applicant_name: string | null
	applicant_avatar: string | null
	applicant_profession: string | null
}

/** An application I sent (applicant's inbox) */
export interface MyApplication extends ApplicationBase {
	poster_id: string
	poster_name: string | null
	poster_avatar: string | null
	poster_profession: string | null
}

const emptyToNull = (value?: string) => {
	const trimmed = value?.trim()
	return trimmed ? trimmed : null
}

/** Turn database errors into something a person can act on */
export function describeApplicationError(error: { code?: string; message?: string } | null | undefined): string {
	if (!error) return "Something went wrong. Please try again."
	if (error.code === "23505") return "You've already applied to this opportunity."
	if (error.code === "42P01" || error.code === "PGRST205" || error.code === "PGRST202") {
		return "Applications aren't available yet. Please try again later."
	}
	// Messages raised by our own triggers are written for people
	if (error.code === "22023" || error.code === "P0002" || error.code === "42501") {
		return error.message || "This action isn't allowed."
	}
	return "Something went wrong. Please try again."
}

export const opportunityApplicationsService = {
	async apply(input: ApplicationInput) {
		const { data, error } = await db
			.from("opportunity_applications")
			.insert({
				post_id: input.postId,
				applicant_id: input.applicantId,
				message: input.message.trim(),
				phone: emptyToNull(input.phone),
				email: emptyToNull(input.email),
				portfolio_url: emptyToNull(input.portfolioUrl),
				// poster_id and status are set by the database trigger; poster_id is
				// NOT NULL so send a placeholder that the trigger overwrites
				poster_id: input.applicantId,
			})
			.select("id, post_id, status, created_at, updated_at")
			.single()
		return { data, error }
	},

	/** Applications I've sent, keyed for quick lookup by post */
	async getMyApplications(): Promise<{ data: MyApplication[]; error: any }> {
		const { data, error } = await db.rpc("get_my_opportunity_applications")
		return { data: (data as MyApplication[]) ?? [], error }
	},

	/** Applications to opportunities I posted */
	async getMySubmissions(): Promise<{ data: Submission[]; error: any }> {
		const { data, error } = await db.rpc("get_my_opportunity_submissions")
		return { data: (data as Submission[]) ?? [], error }
	},

	async updateStatusAsPoster(applicationId: string, status: PosterStatus, posterNote?: string) {
		const patch: Record<string, unknown> = { status }
		if (posterNote !== undefined) patch.poster_note = emptyToNull(posterNote)
		const { error } = await db.from("opportunity_applications").update(patch).eq("id", applicationId)
		return { error }
	},

	async respondAsApplicant(applicationId: string, status: ApplicantStatus) {
		const { error } = await db.from("opportunity_applications").update({ status }).eq("id", applicationId)
		return { error }
	},
}

export const opportunityQueryKeys = {
	myApplications: (userId?: string) => ["opportunity-applications", "mine", userId] as const,
	mySubmissions: (userId?: string) => ["opportunity-applications", "submissions", userId] as const,
}
