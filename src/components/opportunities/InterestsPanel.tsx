import { useEffect, useRef, useState } from "react"
import { formatDistanceToNow } from "date-fns"
import { MessageSquare } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useToast } from "@/hooks/use-toast"
import { useMyApplications, useRespondToApplication } from "@/hooks/useOpportunityApplications"
import { getOpportunityTitle } from "@/lib/opportunity"
import { cn } from "@/lib/utils"
import {
	CLOSED_STATUSES,
	describeApplicationError,
	type ApplicantStatus,
	type ApplicationStatus,
	type MyApplication,
} from "@/services/opportunityApplicationsService"
import { useMessagingStore } from "@/stores/messagingStore"
import ApplicationStatusBadge from "./ApplicationStatusBadge"
import { EmptyState, PanelSkeleton } from "./SubmissionsPanel"

const STATUS_COPY: Record<ApplicationStatus, string> = {
	submitted: "Your application was sent. You'll be notified when it's reviewed.",
	reviewing: "The poster is reviewing your application.",
	shortlisted: "You've been shortlisted.",
	interview: "You've been invited to an interview.",
	offered: "You've received an offer. Accept or decline it below.",
	accepted: "You accepted this offer.",
	declined: "You declined this offer.",
	rejected: "The poster went with other applicants this time.",
	withdrawn: "You withdrew this application.",
}

interface InterestsPanelProps {
	focusApplicationId?: string
}

/** Applicant's inbox: opportunities they applied to, with updates, interviews and offers */
const InterestsPanel = ({ focusApplicationId }: InterestsPanelProps) => {
	const { applications, isLoading, isError, refetch } = useMyApplications({ fresh: true })

	if (isLoading) return <PanelSkeleton label="Loading your applications" />

	if (isError) {
		return (
			<EmptyState title="Couldn't load your applications" body="Check your connection and try again.">
				<Button variant="outline" size="sm" onClick={() => refetch()}>
					Try again
				</Button>
			</EmptyState>
		)
	}

	if (applications.length === 0) {
		return (
			<EmptyState
				title="No applications yet"
				body="Tap INTERESTED on an opportunity in the feed to apply. Updates, interviews and offers will show up here."
			/>
		)
	}

	return (
		<ul className="h-full min-h-0 divide-y divide-border overflow-y-auto">
			{applications.map((application) => (
				<InterestItem key={application.id} application={application} focused={application.id === focusApplicationId} />
			))}
		</ul>
	)
}

const InterestItem = ({ application, focused }: { application: MyApplication; focused: boolean }) => {
	const { toast } = useToast()
	const respond = useRespondToApplication()
	const openConversation = useMessagingStore((state) => state.openConversation)
	const [confirming, setConfirming] = useState<ApplicantStatus | null>(null)
	const itemRef = useRef<HTMLLIElement>(null)

	const posterName = application.poster_name || "Poster"
	const title = getOpportunityTitle(application.post_content)
	const isClosed = CLOSED_STATUSES.includes(application.status)
	const hasOffer = application.status === "offered"

	useEffect(() => {
		if (focused) itemRef.current?.scrollIntoView({ block: "nearest" })
	}, [focused])

	const submit = (status: ApplicantStatus) => {
		respond.mutate(
			{ id: application.id, status },
			{
				onSuccess: () => {
					setConfirming(null)
					toast({
						title: status === "accepted" ? "Offer accepted" : status === "declined" ? "Offer declined" : "Application withdrawn",
						description: `${posterName} has been notified.`,
					})
				},
				onError: (error: any) => {
					setConfirming(null)
					toast({ title: "Couldn't update your application", description: describeApplicationError(error), variant: "destructive" })
				},
			},
		)
	}

	return (
		<li ref={itemRef} className={cn("space-y-2 px-3 py-3", focused && "bg-muted/40", hasOffer && "border-l-2 border-l-primary")}>
			<div className="flex items-start gap-3">
				<Avatar className="h-9 w-9 shrink-0">
					<AvatarImage src={application.poster_avatar ?? undefined} />
					<AvatarFallback className="text-xs">{posterName[0]?.toUpperCase()}</AvatarFallback>
				</Avatar>
				<div className="min-w-0 flex-1">
					<div className="flex items-center justify-between gap-2">
						<p className="truncate text-sm font-semibold">{title}</p>
						<ApplicationStatusBadge status={application.status} />
					</div>
					<p className="truncate text-xs text-muted-foreground">Posted by {posterName}</p>
					<p className="text-[11px] text-muted-foreground">Updated {formatDistanceToNow(new Date(application.updated_at))} ago</p>
				</div>
			</div>

			<div className="space-y-2 pl-12">
				<p className="text-sm">{STATUS_COPY[application.status]}</p>

				{application.poster_note && (
					<p className="whitespace-pre-wrap rounded-md border bg-background p-2.5 text-sm">
						<span className="block text-xs font-medium text-muted-foreground">Note from {posterName}</span>
						{application.poster_note}
					</p>
				)}

				<div className="flex flex-wrap gap-2">
					{hasOffer && (
						<>
							<Button size="sm" className="font-semibold uppercase tracking-wide" disabled={respond.isPending} onClick={() => setConfirming("accepted")}>
								Accept
							</Button>
							<Button
								size="sm"
								variant="outline"
								className="font-semibold uppercase tracking-wide"
								disabled={respond.isPending}
								onClick={() => setConfirming("declined")}>
								Decline
							</Button>
						</>
					)}
					<Button size="sm" variant="ghost" onClick={() => openConversation(application.poster_id, posterName, application.poster_avatar ?? undefined)}>
						<MessageSquare className="mr-1.5 h-3.5 w-3.5" aria-hidden />
						Message
					</Button>
					{!isClosed && !hasOffer && (
						<Button size="sm" variant="ghost" className="text-muted-foreground" disabled={respond.isPending} onClick={() => setConfirming("withdrawn")}>
							Withdraw
						</Button>
					)}
				</div>
			</div>

			<AlertDialog open={confirming !== null} onOpenChange={(open) => !open && setConfirming(null)}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							{confirming === "accepted" ? "Accept this offer?" : confirming === "declined" ? "Decline this offer?" : "Withdraw your application?"}
						</AlertDialogTitle>
						<AlertDialogDescription>
							{confirming === "accepted"
								? `${posterName} will be told you accepted the offer for "${title}".`
								: confirming === "declined"
									? `${posterName} will be told you declined the offer for "${title}". This can't be undone.`
									: `Your application for "${title}" will be withdrawn. This can't be undone.`}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction onClick={() => confirming && submit(confirming)} disabled={respond.isPending}>
							{confirming === "accepted" ? "Accept offer" : confirming === "declined" ? "Decline offer" : "Withdraw"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</li>
	)
}

export default InterestsPanel
