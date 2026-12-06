import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { APPLICATION_STATUS_LABELS, type ApplicationStatus } from "@/services/opportunityApplicationsService"

const STATUS_STYLES: Record<ApplicationStatus, string> = {
	submitted: "bg-muted text-foreground",
	reviewing: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
	shortlisted: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200",
	interview: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
	offered: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
	accepted: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
	declined: "bg-muted text-muted-foreground",
	rejected: "bg-muted text-muted-foreground",
	withdrawn: "bg-muted text-muted-foreground",
}

const ApplicationStatusBadge = ({ status, className }: { status: ApplicationStatus; className?: string }) => (
	<Badge
		variant="secondary"
		className={cn("whitespace-nowrap font-medium", STATUS_STYLES[status], className)}>
		{APPLICATION_STATUS_LABELS[status]}
	</Badge>
)

export default ApplicationStatusBadge
