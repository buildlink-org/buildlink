import { useEffect, useMemo, useRef, useState } from "react"
import { formatDistanceToNow } from "date-fns"
import { ChevronDown, ExternalLink, Inbox, Mail, MessageSquare, Phone } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { useMySubmissions, useUpdateSubmissionStatus } from "@/hooks/useOpportunityApplications"
import { getOpportunityTitle } from "@/lib/opportunity"
import { cn } from "@/lib/utils"
import {
	CLOSED_STATUSES,
	describeApplicationError,
	type ApplicationStatus,
	type PosterStatus,
	type Submission,
} from "@/services/opportunityApplicationsService"
import { useMessagingStore } from "@/stores/messagingStore"
import ApplicationStatusBadge from "./ApplicationStatusBadge"

type Filter = "all" | "new" | "shortlisted" | "interview" | "offers" | "closed"

const FILTERS: { id: Filter; label: string; statuses: ApplicationStatus[] | null }[] = [
	{ id: "all", label: "All", statuses: null },
	{ id: "new", label: "New", statuses: ["submitted", "reviewing"] },
	{ id: "shortlisted", label: "Shortlisted", statuses: ["shortlisted"] },
	{ id: "interview", label: "Interview", statuses: ["interview"] },
	{ id: "offers", label: "Offers", statuses: ["offered", "accepted"] },
	{ id: "closed", label: "Closed", statuses: ["declined", "rejected", "withdrawn"] },
]

/** Next steps the poster can take from each stage */
const NEXT_ACTIONS: Record<ApplicationStatus, { status: PosterStatus; label: string; primary?: boolean }[]> = {
	submitted: [
		{ status: "shortlisted", label: "Shortlist", primary: true },
		{ status: "rejected", label: "Reject" },
	],
	reviewing: [
		{ status: "shortlisted", label: "Shortlist", primary: true },
		{ status: "rejected", label: "Reject" },
	],
	shortlisted: [
		{ status: "interview", label: "Invite to interview", primary: true },
		{ status: "offered", label: "Make offer" },
		{ status: "rejected", label: "Reject" },
	],
	interview: [
		{ status: "offered", label: "Make offer", primary: true },
		{ status: "rejected", label: "Reject" },
	],
	offered: [{ status: "rejected", label: "Withdraw offer" }],
	accepted: [],
	declined: [],
	rejected: [],
	withdrawn: [],
}

const NOTE_PLACEHOLDER: Partial<Record<PosterStatus, string>> = {
	interview: "Interview date, time and place or link",
	offered: "Offer details: start date, pay, next steps",
}

interface SubmissionsPanelProps {
	/** Application to expand and scroll to, e.g. when opened from a notification */
	focusApplicationId?: string
}

/** Poster's inbox: applications to their opportunities (reviewing, shortlisting, selection) */
const SubmissionsPanel = ({ focusApplicationId }: SubmissionsPanelProps) => {
	const { submissions, isLoading, isError, refetch } = useMySubmissions({ fresh: true })
	const [filter, setFilter] = useState<Filter>("all")
	const [expandedId, setExpandedId] = useState<string | null>(focusApplicationId ?? null)

	useEffect(() => {
		if (focusApplicationId) {
			setFilter("all")
			setExpandedId(focusApplicationId)
		}
	}, [focusApplicationId])

	const counts = useMemo(() => {
		const result = {} as Record<Filter, number>
		for (const f of FILTERS) result[f.id] = f.statuses ? submissions.filter((s) => f.statuses!.includes(s.status)).length : submissions.length
		return result
	}, [submissions])

	const visible = useMemo(() => {
		const statuses = FILTERS.find((f) => f.id === filter)?.statuses
		return statuses ? submissions.filter((s) => statuses.includes(s.status)) : submissions
	}, [filter, submissions])

	if (isLoading) return <PanelSkeleton label="Loading submissions" />

	if (isError) {
		return (
			<EmptyState
				title="Couldn't load submissions"
				body="Check your connection and try again.">
				<Button variant="outline" size="sm" onClick={() => refetch()}>
					Try again
				</Button>
			</EmptyState>
		)
	}

	if (submissions.length === 0) {
		return (
			<EmptyState
				title="No submissions yet"
				body="When people apply to opportunities you post, their applications appear here."
			/>
		)
	}

	return (
		<div className="flex h-full min-h-0 flex-col">
			<div
				role="tablist"
				aria-label="Filter submissions"
				className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-border px-3 py-2">
				{FILTERS.map((f) => (
					<button
						key={f.id}
						role="tab"
						aria-selected={filter === f.id}
						onClick={() => setFilter(f.id)}
						className={cn(
							"whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
							filter === f.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground",
						)}>
						{f.label}
						<span className="ml-1 opacity-80">{counts[f.id]}</span>
					</button>
				))}
			</div>

			<ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
				{visible.length === 0 ? (
					<li className="p-6 text-center text-sm text-muted-foreground">Nothing here right now.</li>
				) : (
					visible.map((submission) => (
						<SubmissionItem
							key={submission.id}
							submission={submission}
							expanded={expandedId === submission.id}
							onToggle={() => setExpandedId((current) => (current === submission.id ? null : submission.id))}
							scrollIntoView={focusApplicationId === submission.id}
						/>
					))
				)}
			</ul>
		</div>
	)
}

const SubmissionItem = ({
	submission,
	expanded,
	onToggle,
	scrollIntoView,
}: {
	submission: Submission
	expanded: boolean
	onToggle: () => void
	scrollIntoView: boolean
}) => {
	const { toast } = useToast()
	const updateStatus = useUpdateSubmissionStatus()
	const openConversation = useMessagingStore((state) => state.openConversation)
	const [note, setNote] = useState(submission.poster_note ?? "")
	const [pendingStatus, setPendingStatus] = useState<PosterStatus | null>(null)
	const itemRef = useRef<HTMLLIElement>(null)
	const autoReviewed = useRef(false)

	const name = submission.applicant_name || "Applicant"
	const title = getOpportunityTitle(submission.post_content)
	const actions = NEXT_ACTIONS[submission.status]
	const isClosed = CLOSED_STATUSES.includes(submission.status)

	useEffect(() => {
		if (scrollIntoView) itemRef.current?.scrollIntoView({ block: "nearest" })
	}, [scrollIntoView])

	const changeStatus = (status: PosterStatus, withNote?: string, quiet = false) => {
		updateStatus.mutate(
			{ id: submission.id, status, note: withNote },
			{
				onSuccess: () => {
					setPendingStatus(null)
					if (!quiet) toast({ title: "Applicant notified", description: `${name} can see the update in their inbox.` })
				},
				onError: (error: any) => {
					if (!quiet) toast({ title: "Couldn't update the application", description: describeApplicationError(error), variant: "destructive" })
				},
			},
		)
	}

	// Opening a new application marks it as being reviewed, which tells the applicant
	useEffect(() => {
		if (expanded && submission.status === "submitted" && !autoReviewed.current) {
			autoReviewed.current = true
			changeStatus("reviewing", undefined, true)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [expanded, submission.status])

	const handleAction = (status: PosterStatus) => {
		// Interview invites and offers usually need details; ask for them first
		if ((status === "interview" || status === "offered") && pendingStatus !== status) {
			setPendingStatus(status)
			return
		}
		changeStatus(status, status === "interview" || status === "offered" ? note : undefined)
	}

	return (
		<li ref={itemRef} className={cn("bg-card", expanded && "bg-muted/30")}>
			<button
				type="button"
				onClick={onToggle}
				aria-expanded={expanded}
				className="flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
				<Avatar className="h-9 w-9 shrink-0">
					<AvatarImage src={submission.applicant_avatar ?? undefined} />
					<AvatarFallback className="text-xs">{name[0]?.toUpperCase()}</AvatarFallback>
				</Avatar>
				<div className="min-w-0 flex-1">
					<div className="flex items-center justify-between gap-2">
						<p className="truncate text-sm font-semibold">{name}</p>
						<ApplicationStatusBadge status={submission.status} />
					</div>
					<p className="truncate text-xs text-muted-foreground">Applied to {title}</p>
					<p className="text-[11px] text-muted-foreground">{formatDistanceToNow(new Date(submission.created_at))} ago</p>
				</div>
				<ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")} aria-hidden />
			</button>

			{expanded && (
				<div className="space-y-3 px-3 pb-4 pl-[3.75rem]">
					{submission.applicant_profession && <p className="text-xs text-muted-foreground">{submission.applicant_profession}</p>}
					<p className="whitespace-pre-wrap rounded-md border bg-background p-3 text-sm">{submission.message}</p>

					<div className="flex flex-col gap-1 text-xs">
						{submission.email && (
							<a href={`mailto:${submission.email}`} className="flex items-center gap-1.5 text-primary hover:underline">
								<Mail className="h-3.5 w-3.5" aria-hidden />
								{submission.email}
							</a>
						)}
						{submission.phone && (
							<a href={`tel:${submission.phone}`} className="flex items-center gap-1.5 text-primary hover:underline">
								<Phone className="h-3.5 w-3.5" aria-hidden />
								{submission.phone}
							</a>
						)}
						{submission.portfolio_url && (
							<a href={submission.portfolio_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-primary hover:underline">
								<ExternalLink className="h-3.5 w-3.5" aria-hidden />
								CV / portfolio
							</a>
						)}
					</div>

					{submission.poster_note && pendingStatus === null && (
						<p className="text-xs text-muted-foreground">
							<span className="font-medium text-foreground">Your note:</span> {submission.poster_note}
						</p>
					)}

					{pendingStatus && (
						<div className="space-y-2">
							<Textarea
								value={note}
								onChange={(e) => setNote(e.target.value)}
								maxLength={1000}
								rows={3}
								aria-label="Note to the applicant"
								placeholder={NOTE_PLACEHOLDER[pendingStatus]}
							/>
							<div className="flex gap-2">
								<Button size="sm" onClick={() => handleAction(pendingStatus)} disabled={updateStatus.isPending}>
									{pendingStatus === "interview" ? "Send invite" : "Send offer"}
								</Button>
								<Button size="sm" variant="ghost" onClick={() => setPendingStatus(null)}>
									Cancel
								</Button>
							</div>
						</div>
					)}

					{!pendingStatus && (
						<div className="flex flex-wrap gap-2">
							{actions.map((action) => (
								<Button
									key={action.status}
									size="sm"
									variant={action.primary ? "default" : "outline"}
									disabled={updateStatus.isPending}
									onClick={() => handleAction(action.status)}>
									{action.label}
								</Button>
							))}
							<Button
								size="sm"
								variant="ghost"
								onClick={() => openConversation(submission.applicant_id, name, submission.applicant_avatar ?? undefined)}>
								<MessageSquare className="mr-1.5 h-3.5 w-3.5" aria-hidden />
								Message
							</Button>
						</div>
					)}

					{submission.status === "offered" && <p className="text-xs text-muted-foreground">Waiting for {name} to accept or decline.</p>}
					{isClosed && submission.status === "accepted" && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">{name} accepted your offer.</p>}
				</div>
			)}
		</li>
	)
}

export const PanelSkeleton = ({ label }: { label: string }) => (
	<div role="status" aria-busy="true" className="space-y-1 p-3">
		<span className="sr-only">{label}…</span>
		{Array.from({ length: 4 }).map((_, i) => (
			<div key={i} className="flex items-start gap-3 py-2">
				<Skeleton className="h-9 w-9 rounded-full" />
				<div className="flex-1 space-y-2">
					<Skeleton className="h-3.5 w-1/2" />
					<Skeleton className="h-3 w-3/4" />
				</div>
			</div>
		))}
	</div>
)

export const EmptyState = ({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) => (
	<div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
		<Inbox className="h-8 w-8 text-muted-foreground" aria-hidden />
		<p className="text-sm font-semibold">{title}</p>
		<p className="max-w-xs text-xs text-muted-foreground">{body}</p>
		{children}
	</div>
)

export default SubmissionsPanel
