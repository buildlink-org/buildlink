import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { GraduationCap, ChevronDown, ChevronUp } from "lucide-react"
import EducationEditDialog from "@/components/profile-sections/EducationEditDialog"
import { Education, UserProfile } from "@/types"
import EmptyState from "@/components/profile/EmptyState"
import EditIconButton from "@/components/profile/EditIconButton"
import { sortByMostRecent } from "./profileEntryOrdering"

interface EducationSectionProps {
	profile: UserProfile
	handleProfileUpdate?: () => void
	maxVisible?: number
	canEdit?: boolean
}

/** Build a display period from the supported fields (year or start/end dates). */
const educationDate = (edu: Education): string | null => {
	if (edu.year) return String(edu.year)
	const start = edu.startDate
	const end = edu.endDate
	if (start || end) return [start, end].filter(Boolean).join(" – ")
	return null
}

const EducationSection = ({ profile, handleProfileUpdate, maxVisible, canEdit = false }: EducationSectionProps) => {
	const [isExpanded, setIsExpanded] = useState(false)
	const [selectedEducation, setSelectedEducation] = useState(0)
	useEffect(() => setSelectedEducation(0), [profile.education, profile.education_level, profile.organization])
	const userType = profile.user_type?.toLowerCase() || "student"
	const savedEducation = (profile.education || []).filter(
		(edu) => edu?.degree || edu?.institution
	)
	const education = savedEducation
	const educationLevel = profile.education_level?.trim()
	const institution = profile.organization?.trim()
	const legacyEducation: Education[] =
		educationLevel && institution &&
		!education.some(
			(edu) =>
				edu.degree?.trim().toLowerCase() === educationLevel.toLowerCase() &&
				edu.institution?.trim().toLowerCase() === institution.toLowerCase()
		)
			? [{ degree: educationLevel, institution }]
			: []
	const educationEntries = userType === "professional"
		? sortByMostRecent([...education, ...legacyEducation], (edu) => [edu.endDate, edu.startDate, edu.year]).slice(0, 5)
		: userType === "student"
			? [...education, ...legacyEducation].slice(0, 3)
			: [...education, ...legacyEducation]
	const defaultLimit = 2
	const limit = isExpanded ? educationEntries.length : (maxVisible ?? defaultLimit)
	const visibleEducation = educationEntries.slice(0, limit)
	const hasMore = educationEntries.length > limit
	const hiddenCount = educationEntries.length - limit

	const isProfessional = userType === "professional"
	const colorTheme = userType === "company"
		? "border-company-200 bg-company-50 dark:border-company-800 dark:bg-company-900/50"
		: userType === "professional"
			? "border-professional-200 bg-professional-50 dark:border-professional-800 dark:bg-professional-900/50"
			: "border-student-200 bg-student-100 dark:border-student-800 dark:bg-student-900/50"
	let iconBg = "bg-yellow-100 dark:bg-yellow-950"
	let iconText = "text-yellow-700 dark:text-yellow-200"
	if (userType === "professional") {
		iconBg = "bg-orange-100 dark:bg-orange-950"
		iconText = "text-orange-700 dark:text-orange-300"
	} else if (userType === "company") {
		iconBg = "bg-green-100 dark:bg-green-950"
		iconText = "text-green-700 dark:text-green-400"
	}

	if (!canEdit && educationEntries.length === 0 && profile.user_type !== "student") return null
	return (
		<Card className={`rounded-lg border shadow-sm overflow-hidden transition-all hover:shadow-md ${colorTheme}`}>
			<CardContent className="px-4 py-4">
				<div className="mb-4 flex items-center justify-between">
					<div className="flex items-center gap-2">
						<h2 className="text-lg font-semibold text-foreground">Education & Training</h2>
						{educationEntries.length > 0 && (
							<span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
								{educationEntries.length} {educationEntries.length === 1 ? "entry" : "entries"}
							</span>
						)}
					</div>
					{canEdit && (
						<EducationEditDialog currentProfile={profile} onProfileUpdated={handleProfileUpdate}>
							<EditIconButton label="Edit education" />
						</EducationEditDialog>
					)}
				</div>
				<div className="space-y-1">
					{educationEntries.length > 0 ? (
						isProfessional ? (
							<div className="space-y-3">
								{educationEntries[selectedEducation] && (
									<div className="flex items-center gap-3 rounded-lg border border-border/50 bg-card/60 p-3">
										<div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
											<GraduationCap className={`h-5 w-5 ${iconText}`} aria-hidden="true" />
										</div>
										<div className="min-w-0 flex-1">
											<div className="flex flex-wrap items-baseline gap-x-2">
												{educationEntries[selectedEducation].degree && (
													<h3 className="font-semibold text-foreground">{educationEntries[selectedEducation].degree}</h3>
												)}
												{educationEntries[selectedEducation].institution && (
													<span className="text-sm text-muted-foreground">{educationEntries[selectedEducation].institution}</span>
												)}
											</div>
											{educationDate(educationEntries[selectedEducation]) && (
												<p className="mt-0.5 text-xs text-muted-foreground">{educationDate(educationEntries[selectedEducation])}</p>
											)}
										</div>
									</div>
								)}
								{educationEntries.length > 1 && (
									<div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Select education and training">
										{educationEntries.map((edu, index) => (
											<button
												key={`${edu.degree || edu.institution || "education"}-${index}`}
												type="button"
												aria-pressed={selectedEducation === index}
												onClick={() => setSelectedEducation(index)}
												className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-colors ${
													selectedEducation === index
														? "border-professional-300 bg-professional-100 font-medium text-professional-900 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-100"
														: "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
												}`}>
												{educationDate(edu) || edu.degree || edu.institution || `Entry ${index + 1}`}
											</button>
										))}
									</div>
								)}
							</div>
						) : (
						<>
							{visibleEducation.map((edu, index) => {
								const period = educationDate(edu)
								if (!edu.degree && !edu.institution) return null
								return (
									<div
										key={`${edu.degree || edu.institution || "edu"}-${index}`}
										className="relative flex gap-4 pb-6 last:pb-0">
										{/* Timeline line */}
										{index < visibleEducation.length - 1 && (
											<div className="absolute left-6 top-14 bottom-0 w-px bg-border" />
										)}
										<div className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBg} shadow-sm`}>
											<GraduationCap className={`h-6 w-6 ${iconText}`} aria-hidden="true" />
										</div>
										<div className="min-w-0 flex-1 rounded-lg border border-border/50 bg-card/50 p-3 transition-all hover:border-border hover:shadow-sm">
											<div className="flex items-start justify-between gap-2">
												<div className="min-w-0 flex-1">
													{edu.degree && <h3 className="font-semibold text-foreground">{edu.degree}</h3>}
													{edu.institution && <p className="text-sm text-muted-foreground">{edu.institution}</p>}
													{edu.fieldOfStudy && (
														<p className="text-xs text-muted-foreground">Field of study: {edu.fieldOfStudy}</p>
													)}
												</div>
												{period && (
													<span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
														{period}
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
							icon={isProfessional && canEdit ? undefined : <GraduationCap className="h-5 w-5" />}
							title={canEdit ? "Add your education" : "No education & training listed yet"}
							description={isProfessional && canEdit ? "" : canEdit ? "Add your programme, institution, and study period. Education entries help you build credibility early in your career." : userType === "student" ? "" : "Education and training details have not been added yet."}
							className={isProfessional && canEdit ? "border-0 bg-transparent px-3 py-1" : ""}
						/>
					)}
				</div>
			</CardContent>
		</Card>
	)
}

export default EducationSection