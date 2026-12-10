import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Edit } from "lucide-react"
import AboutEditDialog from "@/components/profile-sections/AboutEditDialog"
import { UserProfile } from "@/types"

interface AboutSectionProps {
	profile: UserProfile
	handleProfileUpdate: () => void
	noCard?: boolean
	publicProfile?: boolean
}

const AboutSection = ({ profile, handleProfileUpdate, noCard = false, publicProfile = true }: AboutSectionProps) => {
	const [isAboutExpanded, setIsAboutExpanded] = useState(false)

	const renderAboutContent = () => {
		if (!profile.bio) {
			return (
				// Centred like the Activity tab's empty state; a written bio stays left-aligned
				<div className="flex w-full flex-1 flex-col items-center justify-center gap-2 py-6 text-center text-muted-foreground">
					<p className="italic">No professional bio available yet.</p>
					{!publicProfile && !["professional", "company"].includes(profile.user_type?.toLowerCase() || "") && (
						<p>Share your course, your interests, and what you&apos;re working towards.</p>
					)}
				</div>
			)
		}

		const characterLimit = 200
		const shouldTruncate = profile.bio.length > characterLimit
		const displayText = isAboutExpanded || !shouldTruncate ? profile.bio : profile.bio.substring(0, characterLimit) + "..."

		return (
			<div className="space-y-3">
				<div className="whitespace-pre-wrap break-words leading-relaxed text-foreground">{displayText}</div>
				{shouldTruncate && (
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setIsAboutExpanded(!isAboutExpanded)}
						className="h-auto px-2 py-1 font-medium text-primary hover:text-white">
						{isAboutExpanded ? "Show less" : "Read more"}
					</Button>
				)}
			</div>
		)
	}

	const content = (
		<div className="relative flex flex-1 flex-col">
			{publicProfile ? (
			<div className="mb-4 flex items-center justify-between">
				<h2 className="text-lg font-semibold text-foreground">
					Bio
				</h2>
			</div>
			) : (
				<AboutEditDialog currentProfile={profile} onProfileUpdated={handleProfileUpdate}>
					<Button variant="ghost" size="sm" className="absolute right-0 top-0 z-10">
						<Edit className="h-4 w-4" />
					</Button>
				</AboutEditDialog>
			)}
			<div className={`prose prose-gray flex max-w-none flex-1 flex-col ${publicProfile ? "" : "pr-10"}`}>{renderAboutContent()}</div>
		</div>
	)

	if (noCard) {
		return content
	}

	return (
		<Card className="flex h-full flex-col border-0 shadow-sm">
			<CardContent className="flex flex-1 flex-col px-4 py-4 shadow-md">{content}</CardContent>
		</Card>
	)
}

export default AboutSection
