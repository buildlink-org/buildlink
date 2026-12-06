import { useEffect, useId, useState } from "react"
import { CheckCircle2, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { useApplyToOpportunity } from "@/hooks/useOpportunityApplications"
import type { OpportunityDetails } from "@/lib/opportunity"
import { describeApplicationError, type MyApplication } from "@/services/opportunityApplicationsService"
import { useMessagingStore } from "@/stores/messagingStore"
import OpportunitySummary from "./OpportunitySummary"
import ApplicationStatusBadge from "./ApplicationStatusBadge"

const MESSAGE_LIMIT = 2000

interface OpportunityApplyDialogProps {
	open: boolean
	onOpenChange: (open: boolean) => void
	postId: string
	details: OpportunityDetails
	posterName?: string
	/** The signed-in user's existing application, if any */
	existingApplication?: MyApplication
}

const isValidUrl = (value: string) => {
	try {
		const url = new URL(value)
		return url.protocol === "http:" || url.protocol === "https:"
	} catch {
		return false
	}
}

/** Expanded opportunity: full details plus the application form */
const OpportunityApplyDialog = ({ open, onOpenChange, postId, details, posterName, existingApplication }: OpportunityApplyDialogProps) => {
	const { user } = useAuth()
	const { toast } = useToast()
	const apply = useApplyToOpportunity()
	const openInbox = useMessagingStore((state) => state.openInbox)
	const formId = useId()
	const subtitle = posterName ? `Posted by ${posterName}` : "Review the details, then apply."

	const [message, setMessage] = useState("")
	const [email, setEmail] = useState("")
	const [phone, setPhone] = useState("")
	const [portfolioUrl, setPortfolioUrl] = useState("")
	const [errors, setErrors] = useState<Record<string, string>>({})

	// Start each opening with the account email filled in
	useEffect(() => {
		if (open) {
			setEmail((current) => current || user?.email || "")
			setErrors({})
		}
	}, [open, user?.email])

	const validate = () => {
		const next: Record<string, string> = {}
		if (!message.trim()) next.message = "Tell the poster why you're a good fit."
		if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Enter a valid email address."
		if (phone.trim() && !/^[+()\d\s-]{7,20}$/.test(phone.trim())) next.phone = "Enter a valid phone number."
		if (portfolioUrl.trim() && !isValidUrl(portfolioUrl.trim())) next.portfolioUrl = "Enter a full link starting with https://"
		if (!email.trim() && !phone.trim()) next.email = "Add an email or phone number so the poster can reach you."
		setErrors(next)
		return Object.keys(next).length === 0
	}

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault()
		if (!validate()) return

		apply.mutate(
			{ postId, message, email, phone, portfolioUrl },
			{
				onSuccess: () => {
					toast({ title: "Application sent", description: "Track its progress under Interests in your inbox." })
					setMessage("")
					setPhone("")
					setPortfolioUrl("")
					onOpenChange(false)
				},
				onError: (error: any) => {
					toast({ title: "Couldn't send your application", description: describeApplicationError(error), variant: "destructive" })
				},
			},
		)
	}

	const viewInInbox = () => {
		onOpenChange(false)
		openInbox("interests", existingApplication?.id)
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]" description={subtitle}>
				<DialogHeader>
					<DialogTitle>Opportunity details</DialogTitle>
					<p className="text-sm text-muted-foreground">{subtitle}</p>
				</DialogHeader>

				<OpportunitySummary details={details} />

				<Separator />

				{existingApplication ? (
					<div className="space-y-3 rounded-lg border bg-muted/40 p-4">
						<div className="flex items-center justify-between gap-3">
							<p className="flex items-center gap-2 text-sm font-medium">
								<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
								You applied to this opportunity
							</p>
							<ApplicationStatusBadge status={existingApplication.status} />
						</div>
						<p className="text-sm text-muted-foreground">Updates, interview invites and offers appear under Interests in your inbox.</p>
						<Button type="button" variant="outline" size="sm" onClick={viewInInbox}>
							View in inbox
						</Button>
					</div>
				) : (
					<form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
						<h4 className="text-sm font-semibold">Application form</h4>

						<div className="space-y-1.5">
							<div className="flex items-center justify-between">
								<Label htmlFor={`${formId}-message`}>Why are you interested?</Label>
								<span className="font-mono text-xs text-muted-foreground">
									{message.length} / {MESSAGE_LIMIT}
								</span>
							</div>
							<Textarea
								id={`${formId}-message`}
								value={message}
								maxLength={MESSAGE_LIMIT}
								onChange={(e) => setMessage(e.target.value)}
								rows={5}
								placeholder="Your relevant experience, availability and anything the poster should know"
								aria-invalid={!!errors.message}
								aria-describedby={errors.message ? `${formId}-message-error` : undefined}
							/>
							{errors.message && (
								<p id={`${formId}-message-error`} className="text-xs text-destructive">
									{errors.message}
								</p>
							)}
						</div>

						<div className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-1.5">
								<Label htmlFor={`${formId}-email`}>Email</Label>
								<Input
									id={`${formId}-email`}
									type="email"
									value={email}
									onChange={(e) => setEmail(e.target.value)}
									autoComplete="email"
									aria-invalid={!!errors.email}
									aria-describedby={errors.email ? `${formId}-email-error` : undefined}
								/>
								{errors.email && (
									<p id={`${formId}-email-error`} className="text-xs text-destructive">
										{errors.email}
									</p>
								)}
							</div>
							<div className="space-y-1.5">
								<Label htmlFor={`${formId}-phone`}>Phone (optional)</Label>
								<Input
									id={`${formId}-phone`}
									type="tel"
									value={phone}
									onChange={(e) => setPhone(e.target.value)}
									autoComplete="tel"
									placeholder="+254 7XX XXX XXX"
									aria-invalid={!!errors.phone}
									aria-describedby={errors.phone ? `${formId}-phone-error` : undefined}
								/>
								{errors.phone && (
									<p id={`${formId}-phone-error`} className="text-xs text-destructive">
										{errors.phone}
									</p>
								)}
							</div>
						</div>

						<div className="space-y-1.5">
							<Label htmlFor={`${formId}-portfolio`}>CV or portfolio link (optional)</Label>
							<Input
								id={`${formId}-portfolio`}
								type="url"
								value={portfolioUrl}
								onChange={(e) => setPortfolioUrl(e.target.value)}
								placeholder="https://"
								aria-invalid={!!errors.portfolioUrl}
								aria-describedby={errors.portfolioUrl ? `${formId}-portfolio-error` : undefined}
							/>
							{errors.portfolioUrl && (
								<p id={`${formId}-portfolio-error`} className="text-xs text-destructive">
									{errors.portfolioUrl}
								</p>
							)}
						</div>
					</form>
				)}

				<DialogFooter className="gap-2 sm:gap-0">
					<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
						Close
					</Button>
					{!existingApplication && (
						<Button type="submit" form={formId} disabled={apply.isPending} className="min-w-28 font-semibold uppercase tracking-wide">
							{apply.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
							Apply
						</Button>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

export default OpportunityApplyDialog
