import { Building2, MapPin } from "lucide-react"
import ReadMoreText from "@/components/ReadMore"
import { getOpportunityMeta, hasCompany, type OpportunityDetails } from "@/lib/opportunity"
import { cn } from "@/lib/utils"

interface OpportunitySummaryProps {
	details: OpportunityDetails
	/** Feed cards clamp the description; the details dialog shows all of it */
	descriptionMaxLength?: number
	className?: string
}

/** Title, "Nairobi | Full Time | Competent", company, then the description */
const OpportunitySummary = ({ details, descriptionMaxLength, className }: OpportunitySummaryProps) => {
	const meta = getOpportunityMeta(details)

	return (
		<div className={cn("space-y-3", className)}>
			<div className="space-y-1.5">
				<h3 className="text-base font-semibold leading-snug text-foreground sm:text-lg">{details.title}</h3>

				{meta.length > 0 && (
					<p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
						<MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
						{meta.map((part, index) => (
							<span key={`${part}-${index}`} className="flex items-center gap-2">
								{index > 0 && <span aria-hidden className="text-border">|</span>}
								{part}
							</span>
						))}
					</p>
				)}

				{hasCompany(details) && (
					<p className="flex items-center gap-2 text-sm font-medium text-foreground">
						<Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
						{details.company}
					</p>
				)}
			</div>

			{details.description && (
				<p className="whitespace-pre-wrap text-sm text-muted-foreground">
					{descriptionMaxLength ? (
						<ReadMoreText text={details.description} maxLength={descriptionMaxLength} />
					) : (
						details.description
					)}
				</p>
			)}
		</div>
	)
}

export default OpportunitySummary
