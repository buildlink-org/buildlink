import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Briefcase, ChevronDown, ChevronUp } from "lucide-react"
import ExperienceEditDialog from "@/components/profile-sections/ExperienceEditDialog"
import { Experiences, UserProfile } from "@/types"
import EmptyState from "@/components/profile/EmptyState"
import EditIconButton from "@/components/profile/EditIconButton"
import { sortByMostRecent } from "./profileEntryOrdering"

interface ExperienceSectionProps {
	profile: UserProfile
	handleProfileUpdate?: () => void
	maxVisible?: number
	canEdit?: boolean
}

/** Build a display date from the supported fields (legacy + current). */
const experienceDate = (exp: Experiences): string | null => {
	const e = exp as Record<string, string | undefined>
	const start = e.startDate || e.start_date
	const end = e.endDate || e.end_date
	if (start || end) return [start, end].filter(Boolean).join(" – ")
	return e.duration || e.timeline || null
}

const ExperienceSection = ({ profile, handleProfileUpdate, maxVisible, canEdit = false }: ExperienceSectionProps) => {
	const [isExpanded, setIsExpanded] = useState(false)
	const [selectedExperience, setSelectedExperience] = useState(0)
	useEffect(() => setSelectedExperience(0), [profile.experiences])
	const userType = profile.user_type?.toLowerCase() || "student"
	const savedExperiences = (profile.experiences || []).filter(
		(exp) => exp?.title || exp?.company
	)
	const experiences = userType === "professional"
		? sortByMostRecent(savedExperiences, (exp) => {
			const entry = exp as Record<string, string | undefined>
			return [
				entry.endDate,
				entry.end_date,
				entry.startDate,
				entry.start_date,
				entry.duration,
				entry.timeline,
			]
		}).slice(0, 5)
		: userType === "student"
			? savedExperiences.slice(0, 3)
			: savedExperiences
	const defaultLimit =2
	const limit = isExpanded ? experiences.length : (maxVisible ?? defaultLimit)
	const visibleExperiences = experiences.slice(0, limit)
	const hasMore = experiences.length > limit
	const hiddenCount = experiences.length - limit

	const isProfessional = userType === "professional"
	const colorTheme = userType === "company"
		? "border-company-200 bg-company-50 dark:border-company-800 dark:bg-company-900/50"
		: userType === "professional"
			? "border-professional-200 bg-professional-50 dark:border-professional-800 dark:bg-professional-900/50"
			: "border-student-200 bg-student-100 dark:border-student-800 dark:bg-student-900/50"
	let iconBg = "bg-student-100 dark:bg-yellow-950"
	let iconText = "text-student-700 dark:text-yellow-200"
	if (userType === "professional") {
		iconBg = "bg-professional-100 dark:bg-orange-950"
		iconText = "text-professional-700 dark:text-orange-300"
	} else if (userType === "company") {
		iconBg = "bg-company-100 dark:bg-green-950"
		iconText = "text-company-700 dark:text-green-400"
	}

	if (!canEdit && experiences.length ===0 && profile.user_type !== "student") return null

	return (
		<Card className={`rounded-lg border shadow-sm overflow-hidden transition-all hover:shadow-md ${colorTheme}`}>
			<CardContent className="px-4 py-4">
				<div className="mb-4 flex items-center justify-between">
					<div className="flex items-center gap-2">
						<h2 className="text-lg font-semibold text-foreground">Professional Experience</h2>
						{experiences.length > 0 && (
							<span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
								{experiences.length} {experiences.length ===1 ? "entry" : "entries"}
							</span>
						)}
					</div>
					{canEdit && (
						<ExperienceEditDialog currentProfile={profile} onProfileUpdated={handleProfileUpdate}>
							<EditIconButton label="Edit experience" />
						</ExperienceEditDialog>
					)}
				</div>
				<div className="space-y-1">
					{experiences.length > 0 ? (
						isProfessional ? (
							<div className="space-y-3">
								{experiences[selectedExperience] && (
									<div className="flex items-center gap-3 rounded-lg border border-border/50 bg-card/60 p-3">
										<div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
											<Briefcase className={`h-5 w-5 ${iconText}`} aria-hidden="true" />
										</div>
										<div className="min-w-0 flex-1">
											<div className="flex flex-wrap items-baseline gap-x-2">
												{experiences[selectedExperience].title && (
													<h3 className="font-semibold text-foreground">{experiences[selectedExperience].title}</h3>
												)}
												{experiences[selectedExperience].company && (
													<span className="text-sm text-muted-foreground">{experiences[selectedExperience].company}</span>
												)}
											</div>
											{experienceDate(experiences[selectedExperience]) && (
												<p className="mt-0.5 text-xs text-muted-foreground">{experienceDate(experiences[selectedExperience])}</p>
											)}
										</div>
									</div>
								)}
								{experiences.length > 1 && (
									<div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Select professional experience">
										{experiences.map((exp, index) => (
											<button
												key={`${exp.title || exp.company || "experience"}-${index}`}
												type="button"
												aria-pressed={selectedExperience === index}
												onClick={() => setSelectedExperience(index)}
												className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-colors ${
													selectedExperience === index
														? "border-professional-300 bg-professional-100 font-medium text-professional-900 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-100"
														: "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
												}`}>
												{experienceDate(exp) || exp.title || exp.company || `Entry ${index + 1}`}
											</button>
										))}
									</div>
								)}
							</div>
						) : (
						<>
							{visibleExperiences.map((exp, index) => {
								const date = experienceDate(exp)
								if (!exp.title && !exp.company) return null
								return (
									<div
										key={exp.title + "-" + index}
										className="relative flex gap-4 pb-6 last:pb-0">
										{/* Timeline line */}
										{index < visibleExperiences.length - 1 && (
											<div className="absolute left-6 top-14 bottom-0 w-px bg-border" />
										)}
										<div className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBg} shadow-sm`}>
											<Briefcase className={`h-6 w-6 ${iconText}`} aria-hidden="true" />
										</div>
										<div className="min-w-0 flex-1 rounded-lg border border-border/50 bg-card/50 p-3 transition-all hover:border-border hover:shadow-sm">
											<div className="flex items-start justify-between gap-2">
												<div className="min-w-0 flex-1">
													{exp.title && <h3 className="font-semibold text-foreground">{exp.title}</h3>}
													{exp.company && <p className="text-sm text-muted-foreground">{exp.company}</p>}
												</div>
												{date && (
													<span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
														{date}
													</span>
												)}
											</div>
										</div>
									</div>
								)
							})}
							{hasMore && (
								<button
									type="button"
									className="flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-primary/80 mt-2"
									onClick={() => setIsExpanded(!isExpanded)}
									aria-expanded={isExpanded}>
									{isExpanded ? (
										<><ChevronUp className="h-4 w-4" /> Read less</>
									) : (
										<><ChevronDown className="h-4 w-4" /> Read more ({hiddenCount} more)</>
									)}
								</button>
							)}
						</>
						)
					) : (
						<EmptyState
							icon={isProfessional && canEdit ? undefined : <Briefcase className="h-5 w-5" />}
							title={canEdit ? "Add your experience" : "No professional experience listed yet"}
							description={isProfessional && canEdit ? "" : canEdit ? "Add your current role or most relevant experience. Focus on what you contributed and what you learned." : userType === "student" ? "" : "Professional experience has not been added yet."}
							className={isProfessional && canEdit ? "border-0 bg-transparent px-3 py-1" : ""}
						/>
					)}
				</div>
			</CardContent>
		</Card>
	)
}

export default ExperienceSection