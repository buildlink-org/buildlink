import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }))
vi.mock("@/contexts/AuthContext", () => ({
	useAuth: () => ({ user: { id: "me", email: "me@example.com" } }),
}))
const toast = vi.fn()
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }))

const service = vi.hoisted(() => ({
	getMyApplications: vi.fn(),
	getMySubmissions: vi.fn(),
	apply: vi.fn(),
	updateStatusAsPoster: vi.fn(),
	respondAsApplicant: vi.fn(),
}))
vi.mock("@/services/opportunityApplicationsService", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@/services/opportunityApplicationsService")>()
	return { ...actual, opportunityApplicationsService: service }
})

import { buildOpportunityContent, getOpportunityMeta, getOpportunityTitle, parseOpportunityContent } from "@/lib/opportunity"
import { getNotificationDestination, groupNotifications, parseNotificationLink } from "@/services/notificationService"
import InterestsPanel from "@/components/opportunities/InterestsPanel"
import SubmissionsPanel from "@/components/opportunities/SubmissionsPanel"
import OpportunityApplyDialog from "@/components/opportunities/OpportunityApplyDialog"

const details = {
	title: "Site Engineer",
	company: "Acme Builders",
	location: "Nairobi",
	type: "Full Time",
	experience: "Competent",
	description: "Supervise works.\n\nTwo years' experience.",
}
const content = buildOpportunityContent(details)

const renderWithQuery = (ui: React.ReactElement) =>
	render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>)

const application = (overrides: Record<string, unknown> = {}) => ({
	id: "app-1",
	post_id: "post-1",
	post_content: content,
	poster_id: "poster",
	poster_name: "Jane Poster",
	poster_avatar: null,
	poster_profession: null,
	applicant_id: "applicant",
	applicant_name: "Sam Applicant",
	applicant_avatar: null,
	applicant_profession: "Civil engineer",
	message: "I'd love to help.",
	phone: null,
	email: "sam@example.com",
	portfolio_url: null,
	status: "submitted",
	poster_note: null,
	created_at: "2026-12-01T00:00:00Z",
	updated_at: "2026-12-02T00:00:00Z",
	...overrides,
})

beforeEach(() => {
	vi.clearAllMocks()
	Element.prototype.scrollIntoView = vi.fn()
})

describe("opportunity content", () => {
	it("round-trips the structured fields", () => {
		expect(parseOpportunityContent(content)).toEqual(details)
		expect(getOpportunityTitle(content)).toBe("Site Engineer")
		expect(getOpportunityMeta(details)).toEqual(["Nairobi", "Full Time", "Competent"])
	})

	it("falls back to plain text for free-form opportunity posts", () => {
		expect(parseOpportunityContent("Hiring a mason in Kisumu, DM me")).toBeNull()
	})

	it("hides undisclosed parts of the summary line", () => {
		expect(getOpportunityMeta({ ...details, location: "Undisclosed" })).toEqual(["Full Time", "Competent"])
	})
})

describe("engagement notifications", () => {
	it("reads the post and inbox targets from the link", () => {
		expect(parseNotificationLink("/feed?post=p1")).toEqual({ postId: "p1", inboxTab: undefined, applicationId: undefined })
		expect(parseNotificationLink("/feed?inbox=interests&application=a1")).toMatchObject({ inboxTab: "interests", applicationId: "a1" })
		expect(parseNotificationLink(null)).toEqual({})
	})

	it("groups likes on the same post using the link", () => {
		const now = Date.now()
		const like = (id: string, name: string, offset: number) => ({
			id,
			type: "like",
			category: "",
			priority: "normal",
			content: "liked your post",
			read: false,
			created_at: new Date(now - offset).toISOString(),
			link: "/feed?post=p1",
			from_user: { full_name: name, avatar: "" },
		})
		const grouped = groupNotifications([like("1", "Ann", 0), like("2", "Ben", 1000)])
		expect(grouped).toHaveLength(1)
		expect(grouped[0].post_id).toBe("p1")
		expect(grouped[0].groupIds?.sort()).toEqual(["1", "2"])
		expect(grouped[0].content).toBe("Ann, Ben liked your post")
	})
})

describe("notification destinations", () => {
	const from = { from_user_id: "sender-1" }

	it.each([
		["like", { link: "/feed?post=p1" }, { kind: "post", postId: "p1", openComments: false }],
		["comment", { link: "/feed?post=p1" }, { kind: "post", postId: "p1", openComments: true }],
		["share", { link: "/post/p2" }, { kind: "post", postId: "p2", openComments: false }],
		["message", {}, { kind: "conversation", userId: "sender-1" }],
		["connection_request", {}, { kind: "profile", userId: "sender-1" }],
		["connection_accepted", {}, { kind: "profile", userId: "sender-1" }],
		["application", { link: "/feed?inbox=submissions&application=a1" }, { kind: "inbox", tab: "submissions", applicationId: "a1" }],
		["application_update", { link: "/feed?inbox=interests&application=a1" }, { kind: "inbox", tab: "interests", applicationId: "a1" }],
		["training", {}, { kind: "path", path: "/resource-hub" }],
	])("%s goes to the right place", (type, extra, expected) => {
		expect(getNotificationDestination({ type, ...from, ...extra })).toEqual(expected)
	})

	it("falls back to the sender's profile when the post is unknown, and never to a dead link", () => {
		expect(getNotificationDestination({ type: "like", ...from })).toEqual({ kind: "profile", userId: "sender-1" })
		expect(getNotificationDestination({ type: "general", link: "https://evil.example/x" })).toEqual({ kind: "none" })
		expect(getNotificationDestination({ type: "general", link: "/search?q=x" })).toEqual({ kind: "path", path: "/search?q=x" })
	})
})

describe("apply dialog", () => {
	it("requires a message, then submits the application", async () => {
		service.apply.mockResolvedValue({ data: { id: "app-1" }, error: null })
		service.getMyApplications.mockResolvedValue({ data: [], error: null })
		const onOpenChange = vi.fn()
		renderWithQuery(<OpportunityApplyDialog open onOpenChange={onOpenChange} postId="post-1" details={details} posterName="Jane" />)

		expect(screen.getByText("Site Engineer")).toBeInTheDocument()
		expect(screen.getByLabelText("Email")).toHaveValue("me@example.com")

		fireEvent.click(screen.getByRole("button", { name: "Apply" }))
		expect(await screen.findByText("Tell the poster why you're a good fit.")).toBeInTheDocument()
		expect(service.apply).not.toHaveBeenCalled()

		fireEvent.change(screen.getByLabelText("Why are you interested?"), { target: { value: "Five years on site." } })
		fireEvent.click(screen.getByRole("button", { name: "Apply" }))

		await waitFor(() =>
			expect(service.apply).toHaveBeenCalledWith(
				expect.objectContaining({ postId: "post-1", applicantId: "me", message: "Five years on site.", email: "me@example.com" }),
			),
		)
		await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
	})

	it("shows the status instead of the form once applied", () => {
		renderWithQuery(
			<OpportunityApplyDialog
				open
				onOpenChange={vi.fn()}
				postId="post-1"
				details={details}
				existingApplication={application({ status: "shortlisted" }) as any}
			/>,
		)
		expect(screen.getByText("You applied to this opportunity")).toBeInTheDocument()
		expect(screen.getByText("Shortlisted")).toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Apply" })).toBeNull()
	})
})

describe("inbox panels", () => {
	it("lets the applicant accept an offer", async () => {
		service.getMyApplications.mockResolvedValue({ data: [application({ status: "offered", poster_note: "Start on Monday" })], error: null })
		service.respondAsApplicant.mockResolvedValue({ error: null })
		renderWithQuery(<InterestsPanel />)

		expect(await screen.findByText("Site Engineer")).toBeInTheDocument()
		expect(screen.getByText("Start on Monday")).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Decline" })).toBeInTheDocument()

		fireEvent.click(screen.getByRole("button", { name: "Accept" }))
		const dialog = await screen.findByRole("alertdialog")
		fireEvent.click(within(dialog).getByRole("button", { name: "Accept offer" }))

		await waitFor(() => expect(service.respondAsApplicant).toHaveBeenCalledWith("app-1", "accepted"))
	})

	it("marks a new submission as reviewing when the poster opens it, then shortlists", async () => {
		service.getMySubmissions.mockResolvedValue({ data: [application()], error: null })
		service.updateStatusAsPoster.mockResolvedValue({ error: null })
		renderWithQuery(<SubmissionsPanel />)

		fireEvent.click(await screen.findByRole("button", { name: /Sam Applicant/ }))
		await waitFor(() => expect(service.updateStatusAsPoster).toHaveBeenCalledWith("app-1", "reviewing", undefined))
		expect(screen.getByText("I'd love to help.")).toBeInTheDocument()

		fireEvent.click(screen.getByRole("button", { name: "Shortlist" }))
		await waitFor(() => expect(service.updateStatusAsPoster).toHaveBeenCalledWith("app-1", "shortlisted", undefined))
	})
})
