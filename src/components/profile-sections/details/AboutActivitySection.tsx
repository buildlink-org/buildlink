import { useState } from "react"
import ProfileAbout from "@/components/feeds/ProfileAbout"
import ProfileActivity from "@/components/feeds/ProfileActivity"
import { Card, CardContent } from "@/components/ui/card"
import { UserProfile } from "@/types"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@radix-ui/react-tabs"

const AboutActivitySection = ({ profile, userPosts, handleProfileUpdate, publicProfile = true }: { profile: UserProfile; userPosts: Record<string, unknown>[]; handleProfileUpdate?: () => void; publicProfile?: boolean }) => {
	const userType = profile?.user_type?.toLowerCase() || "student"

	const getColorConfig = () => {
		if (userType === "student") {
			return {
				bgColor: "bg-student-100 dark:bg-student-900/50",
				borderColor: "border-student-200 dark:border-student-800",
				activeTabColor: "data-[state=active]:bg-[#fde68a] dark:data-[state=active]:bg-yellow-900",
			}
		} else if (userType === "professional") {
			return {
				bgColor: "bg-professional-100 dark:bg-professional-900/50",
				borderColor: "border-professional-200 dark:border-professional-800",
				activeTabColor: "data-[state=active]:bg-[#fed7aa] dark:data-[state=active]:bg-orange-900",
			}
		} else if (userType === "company") {
			return {
				bgColor: "bg-company-100 dark:bg-company-900/50",
				borderColor: "border-company-200 dark:border-company-800",
				activeTabColor: "data-[state=active]:bg-green-100 dark:data-[state=active]:bg-green-900",
			}
		}
		return {
			bgColor: "bg-muted",
			borderColor: "border-border",
			activeTabColor: "data-[state=active]:bg-muted",
		}
	}

	const colorConfig = getColorConfig()
	const [tab, setTab] = useState("about")
	// Activity starts with just the latest post so it's about the size of the Bio
	const [visiblePosts, setVisiblePosts] = useState(1)

	const handleTabChange = (value: string) => {
		setTab(value)
		// Going back to Bio collapses the activity list again, so the shared
		// card returns to its compact size
		if (value !== "activity") setVisiblePosts(1)
	}

	// Both panels stay mounted in the same grid cell, so the card is always the
	// height of the taller one and doesn't jump when switching tabs. The hidden
	// one is made invisible (and removed from the accessibility tree).
	const panelClassName = "mt-0 min-h-56 p-4 [grid-area:1/1] data-[state=inactive]:invisible sm:p-5"
	const isProfessional = userType === "professional"
	const tabClassName = `h-full min-w-0 flex-1 basis-0 rounded-none border-b-2 border-transparent bg-white px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=inactive]:bg-white dark:bg-slate-950 dark:data-[state=inactive]:bg-slate-950 ${colorConfig.activeTabColor}`

	return (
		<Card className={`border ${colorConfig.borderColor} ${colorConfig.bgColor} shadow-sm overflow-hidden ${isProfessional ? "bg-[#fed7aa] dark:bg-orange-950/60" : ""}`}>
			<CardContent className="p-0">
				<Tabs
				value={tab}
				onValueChange={handleTabChange}
				className="w-full rounded-lg">
				<div className="border-b border-border">
					<TabsList className="flex h-11 w-full border-0 bg-transparent p-0">
					<TabsTrigger
						value="about"
						className={tabClassName}>
						Bio
					</TabsTrigger>
					<TabsTrigger
						value="activity"
						className={tabClassName}>
						Activity
					</TabsTrigger>
					</TabsList>
				</div>
				<div className="grid">
				<TabsContent forceMount value="about" className={panelClassName}>
					<ProfileAbout
					profile={profile}
					publicProfile={publicProfile}
					handleProfileUpdate={handleProfileUpdate}
					/>
				</TabsContent>
				<TabsContent forceMount value="activity" className={panelClassName}>
					<ProfileActivity
					userPosts={userPosts}
					noCard={true}
					userType={userType}
					publicProfile={publicProfile}
					visibleCount={visiblePosts}
					onVisibleCountChange={setVisiblePosts}
					/>
				</TabsContent>
				</div>
			</Tabs>
			</CardContent>
		</Card>
	)
}

export default AboutActivitySection