import ProfileHeader from "./ProfileHeader"

import PortfolioSection from "../profile-sections/details/PortfolioSection"
import ProfileEducation from "../profile-sections/details/EducationSection"
import ProfileExperience from "../profile-sections/details/ExperienceSection"
import ProfileSkillsSection from "../profile-sections/details/ProfileSkillsSection"
import ProfileCertifications from "../profile-sections/details/CertificationsSection"

import { useProfile } from "@/hooks/useProfile"
import { Card, CardContent } from "@/components/ui/card"
import ProfileCompletionIndicator from "@/components/profile/ProfileCompletionIndicator"
import SectionHeader from "@/components/profile/SectionHeader"
import EmptyState from "@/components/profile/EmptyState"
import { BriefcaseBusiness, Users } from "lucide-react"
import { CompanyProfile, UserProfile } from "@/types"
import { connectionsService } from "@/services/connectionsService"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import AboutActivitySection from "../profile-sections/details/AboutActivitySection"
import CompanyProfileSections from "@/components/profile/CompanyProfileSections"
import SuggestedConnections from "@/components/profile/SuggestedConnections"
import FeedLayout from "@/components/FeedLayout"
import { profilePath } from "@/lib/profileUrl"
import { TabContentSkeleton } from "@/components/skeletons/PageSkeletons"

// ---------------------------------------------------------------------------
// Shared profile types
// ---------------------------------------------------------------------------

interface ConnectionProfileRow {
	id: string
	slug?: string | null
	full_name: string | null
	avatar: string | null
}

// ---------------------------------------------------------------------------
// Right discovery rail: connections
// ---------------------------------------------------------------------------

const ProfileRail = ({
	profile,
	connections,
	connectionsLoading,
}: {
	profile: UserProfile
	connections: ConnectionProfileRow[]
	connectionsLoading: boolean
}) => {
	return (
		<>
			{/* Connections preview */}
			<Card>
				<CardContent className="py-5">
					<SectionHeader
						title={profile.user_type === "company" ? "Following" : "Connections"}
						count={connections.length}
						countUnit={profile.user_type === "company" ? "following" : "connections"}
						description={profile.user_type === "company" ? "Profiles your company follows" : "People in your professional network"}
					/>
					{connectionsLoading ? (
						<p className="text-sm text-muted-foreground">Loading connections…</p>
					) : connections.length > 0 ? (
						<div className="grid grid-cols-4 gap-3">
							{connections.map((conn) => {
								const name = conn.full_name || "Member"
								return (
									<Link
										key={conn.id}
										to={profilePath(conn)}
										aria-label={`View ${name}'s profile`}
										title={name}
										className="group flex flex-col items-center gap-1.5 rounded-md p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
										{conn.avatar ? (
											<img
												src={conn.avatar}
												alt=""
												className="h-10 w-10 rounded-full object-cover transition group-hover:ring-2 group-hover:ring-primary"
												loading="lazy" />
										) : (
											<div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground transition group-hover:ring-2 group-hover:ring-primary">
												{name.charAt(0).toUpperCase()}
											</div>
										)}
										<span className="max-w-[60px] truncate text-[10px] leading-none text-muted-foreground">
											{conn.full_name?.split(" ")[0] || "Member"}
										</span>
									</Link>
								)
							})}
						</div>
					) : (
						<EmptyState
							icon={<Users className="h-5 w-5" />}
							title={profile.user_type === "company" ? "No profiles followed yet" : "No connections yet"}
							description={profile.user_type === "company" ? "Follow companies and professionals in the built environment to stay up to date." : "Connect with professionals in the built environment to grow your network."}
						/>
					)}
				</CardContent>
			</Card>
			<SuggestedConnections
				profileId={profile.id}
				showEmpty
				layout="list"
				prioritizeUserType={profile.user_type?.toLowerCase() === "company" ? "company" : undefined}
			/>
		</>
	)
}

const ProfileBoard = () => {
	const { profile, userPosts, loading, uploading, handleProfileUpdate, handleAvatarChange, handleAvatarRemove } = useProfile()
	const [connections, setConnections] = useState<ConnectionProfileRow[]>([])
	const [connectionsCount, setConnectionsCount] = useState(0)
	const [connectionsLoading, setConnectionsLoading] = useState(false)
	const [staffCount, setStaffCount] = useState<number | null>(null)
	const [staffCountLoading, setStaffCountLoading] = useState(false)
	const { toast } = useToast()

	// Load accepted connections once the profile is known (single fetch, shared by stats + rail)
	useEffect(() => {
		if (!profile?.id) return
		setConnectionsLoading(true)
		;(async () => {
			const { data } = await connectionsService.getConnections(profile.id)
			const accepted = (data || []).filter((row) => row.status === "accepted")
			setConnectionsCount(
				profile.user_type === "company"
					? accepted.filter((row) => row.user_id === profile.id).length
					: accepted.length,
			)
			const otherIds = accepted
				.map((row) => (row.user_id === profile.id ? row.connected_user_id : row.user_id) as string)
				.slice(0, 8)

			if (otherIds.length === 0) {
				setConnections([])
				return
			}

			const { data: profiles } = await supabase
				.from("profiles")
				.select("id, slug, full_name, avatar")
				.in("id", otherIds)

			setConnections(profiles || [])
		})().finally(() => setConnectionsLoading(false))
	}, [profile?.id, profile?.user_type])

	useEffect(() => {
		if (!profile?.id || profile.user_type !== "company" || !profile.organization) {
			setStaffCount(null)
			return
		}
		setStaffCountLoading(true)
		void supabase
			.from("profiles")
			.select("id", { count: "exact", head: true })
			.eq("organization", profile.organization)
			.neq("id", profile.id)
			.in("user_type", ["student", "professional"])
			.eq("profile_visibility", "public")
			.then(({ count, error }) => {
				if (error) {
					toast({
						title: "Staff count unavailable",
						description: "Public staff profiles could not be loaded.",
						variant: "destructive",
					})
					return
				}
				setStaffCount(count || 0)
			})
			.finally(() => setStaffCountLoading(false))
	}, [profile?.id, profile?.organization, profile?.user_type, toast])

	if (loading) {
		return <TabContentSkeleton tab="profile" />
	}

	if (!profile) {
		return (
			<div className="py-12 text-center">
				<h3 className="mb-2 text-lg font-semibold text-foreground">Profile not found</h3>
				<p className="text-muted-foreground">Unable to load profile data</p>
			</div>
		)
	}

	const userType = profile.user_type?.toLowerCase() || "student"
	const isCompany = userType === "company"
	const portfolio = Array.isArray(profile.portfolio) ? profile.portfolio : []
	const completion = profile.profile_completion_score || 0
	const summaryTone = isCompany
		? { bg: "bg-company-100 dark:bg-company-900/50", text: "text-company-700 dark:text-company-300" }
		: userType === "professional"
			? { bg: "bg-professional-100 dark:bg-professional-900/50", text: "text-professional-700 dark:text-professional-300" }
			: { bg: "bg-student-100 dark:bg-student-900/50", text: "text-student-700 dark:text-student-300" }

	return (
		<FeedLayout
			showAsideOnMobile
			aside={
				<ProfileRail
					profile={profile}
					connections={connections}
					connectionsLoading={connectionsLoading}
				/>
			}>
			{/* Identity header */}
			<ProfileHeader
				profile={profile}
				uploading={uploading}
				handleAvatarChange={handleAvatarChange}
				handleAvatarRemove={handleAvatarRemove}
				handleProfileUpdate={handleProfileUpdate}
			/>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
				<Card className="border border-border overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5">
					<CardContent className="p-3 sm:p-4 relative">
						<div className={`absolute top-0 right-0 h-16 w-16 rounded-bl-full ${summaryTone.bg} opacity-60`} />
						<div className="relative flex items-center justify-between">
							<div className="min-w-0">
								<p className="text-xs sm:text-sm text-muted-foreground truncate">{isCompany ? "Staff" : "Portfolio Items"}</p>
								<p className="text-xl sm:text-2xl font-bold text-foreground">{isCompany ? (staffCountLoading ? "…" : staffCount ?? 0) : portfolio.length}</p>
							</div>
							<div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${summaryTone.bg}`}>
								<BriefcaseBusiness className={`h-5 w-5 sm:h-6 sm:w-6 ${summaryTone.text}`} aria-hidden="true" />
							</div>
						</div>
					</CardContent>
				</Card>

				<Card className="border border-border overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5">
					<CardContent className="p-3 sm:p-4 relative">
						<div className={`absolute top-0 right-0 h-16 w-16 rounded-bl-full ${summaryTone.bg} opacity-60`} />
						<div className="relative flex items-center justify-between">
							<div className="min-w-0">
								<p className="text-xs sm:text-sm text-muted-foreground truncate">{isCompany ? "Following" : "Connections"}</p>
								<p className="text-xl sm:text-2xl font-bold text-foreground">{connectionsLoading ? "…" : connectionsCount}</p>
							</div>
							<div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${summaryTone.bg}`}>
								<Users className={`h-5 w-5 sm:h-6 sm:w-6 ${summaryTone.text}`} aria-hidden="true" />
							</div>
						</div>
					</CardContent>
				</Card>
				<Card className="border border-border overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5">
					<CardContent className="p-3 sm:p-4">
						<ProfileCompletionIndicator score={completion} />
					</CardContent>
				</Card>
			</div>

			<div className="min-w-0 space-y-4 sm:space-y-6">
				<AboutActivitySection
					profile={profile}
					publicProfile={false}
					userPosts={userPosts}
					handleProfileUpdate={handleProfileUpdate}
				/>
				{isCompany ? (
					<>
						<ProfileSkillsSection
							profile={profile}
							canEdit={true}
							handleProfileUpdate={handleProfileUpdate}
						/>
						<PortfolioSection
							profile={profile}
							canEdit={true}
							handleProfileUpdate={handleProfileUpdate}
						/>
						<CompanyProfileSections
							profile={profile as CompanyProfile}
							canEdit
							onProfileUpdated={handleProfileUpdate}
						/>
					</>
				) : (
					<>
						<ProfileSkillsSection
							profile={profile}
							canEdit={true}
							handleProfileUpdate={handleProfileUpdate}
						/>
						{/* Featured projects — project-first hierarchy */}
						<PortfolioSection
							profile={profile}
							canEdit={true}
							handleProfileUpdate={handleProfileUpdate}
						/>
						{/* Professional experience */}
						<ProfileExperience
							canEdit={true}
							profile={profile}
							handleProfileUpdate={handleProfileUpdate}
						/>
						{/* Education & training */}
						<ProfileEducation
							canEdit={true}
							profile={profile}
							handleProfileUpdate={handleProfileUpdate}
						/>
						{/* Licences & certifications */}
						<ProfileCertifications
							canEdit={true}
							profile={profile}
							handleProfileUpdate={handleProfileUpdate}
						/>
					</>
				)}
			</div>
		</FeedLayout>
	)
}

export default ProfileBoard