import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom"
import AboutActivitySection from "@/components/profile-sections/details/AboutActivitySection"
import ProfileActivity from "@/components/feeds/ProfileActivity"
import PostCard from "@/components/PostCard"
import AboutEditDialog from "@/components/profile-sections/AboutEditDialog"
import CertificationsSection from "@/components/profile-sections/details/CertificationsSection"
import EducationSection from "@/components/profile-sections/details/EducationSection"
import ExperienceSection from "@/components/profile-sections/details/ExperienceSection"
import PortfolioSection from "@/components/profile-sections/details/PortfolioSection"
import ProfileSkillsSection from "@/components/profile-sections/details/ProfileSkillsSection"
import PortfolioEditorDialog from "@/components/profile-sections/details/PortfolioEditorDialog"
import ProfileHeader from "@/components/feeds/ProfileHeader"
import PublicProfileView from "@/components/profile/PublicProfileView"
import CompanyProfileSections from "@/components/profile/CompanyProfileSections"
import { getProfileSubtitle } from "@/lib/profileDisplay"
import { CompanyProfile, ProfessionalProfile, StudentProfile } from "@/types"

const publicProfileMocks = vi.hoisted(() => ({
	getPublicProfile: vi.fn(),
	getPosts: vi.fn(),
	recordProfileView: vi.fn(),
	getConnectionStatus: vi.fn(),
	toast: vi.fn(),
}))

vi.mock("@/contexts/AuthContext", () => ({
	useAuth: () => ({ user: null }),
}))

vi.mock("@/hooks/use-toast", () => ({
	useToast: () => ({ toast: publicProfileMocks.toast }),
}))

vi.mock("@/services/publicProfileService", () => ({
	publicProfileService: {
		getPublicProfile: publicProfileMocks.getPublicProfile,
		recordProfileView: publicProfileMocks.recordProfileView,
	},
}))

vi.mock("@/services/postsService", () => ({
	postsService: { getPosts: publicProfileMocks.getPosts },
}))

vi.mock("@/services/connectionsService", () => ({
	connectionsService: { getConnectionStatus: publicProfileMocks.getConnectionStatus },
}))

vi.mock("@/stores/messagingStore", () => ({
	useMessagingStore: () => vi.fn(),
}))

// Test fixtures use short ids ("student-1") rather than UUIDs; treat every
// URL segment as an id and let individual tests choose the readable slug
const profileUrlMocks = vi.hoisted(() => ({
	getProfileSlug: vi.fn(async () => null as string | null),
}))
vi.mock("@/lib/profileUrl", () => ({
	isProfileId: () => true,
	resolveProfileParam: async (param: string) => param,
	getProfileSlug: profileUrlMocks.getProfileSlug,
	profilePath: (p: { id: string; slug?: string | null }) => `/profile/${p.slug || p.id}`,
}))

vi.mock("@/components/profile/SuggestedConnections", () => ({
	default: () => null,
}))

vi.mock("@/hooks/useOpportunityApplications", () => ({
	useMyApplications: () => ({ byPostId: new Map() }),
	useMySubmissions: () => ({ countByPostId: new Map() }),
}))

vi.mock("@/components/ProfileEditDialog", () => ({
	default: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

vi.mock("@/components/ProfileSettingsDialog", () => ({
	default: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

vi.mock("@/components/profile/ShareProfileDialog", () => ({
	default: ({ trigger }: { trigger: ReactNode }) => <>{trigger}</>,
}))

vi.mock("@/components/profile/SocialLinksEditDialog", () => ({
	default: ({ trigger }: { trigger: ReactNode }) => <>{trigger}</>,
}))

vi.mock("@/components/profile-sections/AvatarUploader", () => ({
	default: () => <div aria-label="Profile avatar" />,
}))

vi.mock("@/components/RatingDialog", () => ({ default: () => null }))
vi.mock("@/components/feeds/VerificationBadges", () => ({ default: () => null }))

const emptyStudentProfile: StudentProfile = {
	id: "student-1",
	title: "",
	full_name: "Test Student",
	avatar: null,
	banner: null,
	bio: null,
	account_tier: "basic",
	profile_visibility: "public",
	verification_level: "unverified",
	verification_badges: [],
	social_links: {},
	created_at: "2026-01-01T00:00:00.000Z",
	updated_at: "2026-01-01T00:00:00.000Z",
	user_type: "student",
	featured: [],
	people: [],
	products: [],
	profession: [],
	organization: "",
	education_level: null,
	skills: [],
	portfolio: [],
	experiences: [],
	education: [],
	certifications: [],
}

const professionalProfile: ProfessionalProfile = {
	...emptyStudentProfile,
	user_type: "professional",
	title: "Architect",
	profession: "Architect",
	skills: [],
	certifications: [],
}

const companyProfile: CompanyProfile = {
	...emptyStudentProfile,
	user_type: "company",
	organization: "Buildlink Company",
	education_level: "Undergraduate level",
}

describe("student profile UI", () => {
	it("renders a saved institution and education level beneath the student badge", () => {
		render(
			<ProfileHeader
				profile={{
					...emptyStudentProfile,
					education_level: "Undergraduate level",
					organization: "Buildlink University",
				}}
				uploading={false}
				handleAvatarChange={async () => {}}
				handleAvatarRemove={async () => {}}
				handleProfileUpdate={() => {}}
			/>,
		)

		expect(screen.getByText("Undergraduate level - Buildlink University")).toBeInTheDocument()
	})

	it("shows the level and institution or clear placeholders below the student badge", () => {
		expect(
			getProfileSubtitle({
				...emptyStudentProfile,
				education_level: "Undergraduate level",
				organization: "Buildlink University",
			}),
		).toBe("Undergraduate level - Buildlink University")

		expect(getProfileSubtitle(emptyStudentProfile)).toBe(
			"Education level not added - Institution not added",
		)
		expect(
			getProfileSubtitle({
				...emptyStudentProfile,
				organization: "Buildlink University",
			}),
		).toBe("Education level not added - Buildlink University")
	})

	it("shows the selected discipline for every student signup profession", () => {
		expect(
			getProfileSubtitle({
				...emptyStudentProfile,
				profession: ["technological-solutions"],
				education_level: "Undergraduate level",
				organization: "Tom Mboya University",
			}),
		).toBe("Technological Solutions - Undergraduate level - Tom Mboya University")
	})

	it("differentiates active and inactive profile tabs in light and dark themes", () => {
		render(
			<AboutActivitySection
				profile={emptyStudentProfile}
				userPosts={[]}
				publicProfile
			/>,
		)

		const bioTab = screen.getByRole("tab", { name: "Bio" })
		const activityTab = screen.getByRole("tab", { name: "Activity" })

		expect(bioTab).toHaveAttribute("aria-selected", "true")
		expect(bioTab.className).toContain("data-[state=active]:bg-[#fde68a]")
		expect(bioTab.closest(".dark\\:bg-student-900\\/50")).not.toBeNull()
		expect(activityTab.className).toContain("bg-white")
		expect(activityTab.className).toContain("dark:bg-slate-950")
		expect(screen.queryByText("Share your course, your interests, and what you're working towards.")).not.toBeInTheDocument()
	})

	it("centers public Bio and Activity empty placeholders for all account types", async () => {
		const user = userEvent.setup()
		const profiles = [emptyStudentProfile, professionalProfile, companyProfile]
		const view = render(
			<AboutActivitySection profile={profiles[0]} userPosts={[]} publicProfile />,
		)

		for (const profile of profiles) {
			view.rerender(<AboutActivitySection profile={profile} userPosts={[]} publicProfile />)
			await user.click(screen.getByRole("tab", { name: "Bio" }))
			expect(screen.getByText("No professional bio available yet.").parentElement).toHaveClass("text-center")

			await user.click(screen.getByRole("tab", { name: "Activity" }))
			const activityMessage = profile.user_type === "company" ? "This company hasn’t shared posts yet" : "No posts yet"
			expect(screen.getByRole("heading", { name: activityMessage }).parentElement).toHaveClass("items-center", "text-center")
		}
	})

	it("aligns the edit, social-links, settings, and share actions in the profile header", () => {
		render(
			<ProfileHeader
				profile={emptyStudentProfile}
				uploading={false}
				handleAvatarChange={async () => {}}
				handleAvatarRemove={async () => {}}
				handleProfileUpdate={() => {}}
			/>,
		)

		expect(screen.getByRole("button", { name: "Profile settings" })).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Share profile" })).toBeInTheDocument()

		const editButton = screen.getByRole("button", { name: "Edit Profile" })
		const socialLinksButton = screen.getByRole("button", { name: "Social Links" })
		const actionGrid = editButton.parentElement

		expect(actionGrid).toBe(socialLinksButton.parentElement)
		expect(actionGrid).toHaveClass("grid-cols-[2.75rem_12rem]")
		expect(socialLinksButton).toHaveClass("w-full")
	})

	it("shows useful empty states on public student profiles", () => {
		render(
			<>
				<ProfileSkillsSection profile={emptyStudentProfile} />
				<PortfolioSection profile={emptyStudentProfile} />
				<ExperienceSection profile={emptyStudentProfile} />
				<EducationSection profile={emptyStudentProfile} />
				<CertificationsSection profile={emptyStudentProfile} />
			</>,
		)

		expect(screen.getByText("No skills listed yet.")).toBeInTheDocument()
		expect(screen.getByText("No projects added yet")).toBeInTheDocument()
		expect(screen.getByText("No professional experience listed yet")).toBeInTheDocument()
		expect(screen.getByText("No education & training listed yet")).toBeInTheDocument()
		expect(screen.getByText("No licences or certifications listed yet")).toBeInTheDocument()
	})

	it("renders useful sections and empty states on a public profile with no student details", async () => {
		publicProfileMocks.getPublicProfile.mockResolvedValue({
			data: emptyStudentProfile,
			error: null,
		})
		publicProfileMocks.getPosts.mockResolvedValue({ data: [] })
		publicProfileMocks.getConnectionStatus.mockResolvedValue({ data: null, error: null })
		publicProfileMocks.recordProfileView.mockResolvedValue(undefined)

		render(
			<MemoryRouter initialEntries={["/profile/student-1"]}>
				<Routes>
					<Route path="/profile/:profileId" element={<PublicProfileView />} />
				</Routes>
			</MemoryRouter>,
		)

		await waitFor(() => expect(publicProfileMocks.getPublicProfile).toHaveBeenCalled())

		expect(await screen.findByRole("heading", { name: "Test Student" })).toBeInTheDocument()
		expect(screen.getByText("Education level not added - Institution not added")).toBeInTheDocument()
		expect(screen.queryByText("Share your course, your interests, and what you're working towards.")).not.toBeInTheDocument()
		expect(screen.getByText("No skills listed yet.")).toBeInTheDocument()
		expect(screen.getByText("No projects added yet")).toBeInTheDocument()
		expect(screen.queryByText("Showcase your work, blueprints, or documents")).not.toBeInTheDocument()
		expect(screen.getByText("No education & training listed yet")).toBeInTheDocument()
		expect(screen.queryByText("Education and training details have not been added yet.")).not.toBeInTheDocument()
		expect(screen.queryByText("No professional experience listed yet")).not.toBeInTheDocument()
		expect(screen.queryByText("No licences or certifications listed yet")).not.toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Social Links" })).not.toBeInTheDocument()
	})

	it("shows student optional public sections when they contain data", async () => {
		publicProfileMocks.getPublicProfile.mockResolvedValue({
			data: {
				...emptyStudentProfile,
				experiences: [{ title: "Summer Intern", company: "BuildLink", duration: "Jun 2026 - Aug 2026" }],
				certifications: [{ name: "Site Safety Certificate" }],
			},
			error: null,
		})
		publicProfileMocks.getPosts.mockResolvedValue({ data: [] })
		publicProfileMocks.getConnectionStatus.mockResolvedValue({ data: null, error: null })
		publicProfileMocks.recordProfileView.mockResolvedValue(undefined)

		render(
			<MemoryRouter initialEntries={["/profile/student-1"]}>
				<Routes>
					<Route path="/profile/:profileId" element={<PublicProfileView />} />
				</Routes>
			</MemoryRouter>,
		)

		expect(await screen.findByText("Summer Intern")).toBeInTheDocument()
		expect(screen.getByText("Site Safety Certificate")).toBeInTheDocument()
	})

	it("shows the saved education level and institution on a public student profile", async () => {
		publicProfileMocks.getPublicProfile.mockResolvedValue({
			data: {
				...emptyStudentProfile,
				education_level: "Undergraduate level",
				organization: "Buildlink University",
			},
			error: null,
		})
		publicProfileMocks.getPosts.mockResolvedValue({ data: [] })
		publicProfileMocks.getConnectionStatus.mockResolvedValue({ data: null, error: null })
		publicProfileMocks.recordProfileView.mockResolvedValue(undefined)

		render(
			<MemoryRouter initialEntries={["/profile/student-1"]}>
				<Routes>
					<Route path="/profile/:profileId" element={<PublicProfileView />} />
				</Routes>
			</MemoryRouter>,
		)

		expect(await screen.findByText("Undergraduate level - Buildlink University")).toBeInTheDocument()
	})
})

describe("professional profile design", () => {
	it("limits the editable Bio to 200 characters", () => {
		render(
			<AboutEditDialog currentProfile={{ bio: "Existing bio" }} onProfileUpdated={() => {}}>
				<button type="button">Edit Bio</button>
			</AboutEditDialog>,
		)

		fireEvent.click(screen.getByRole("button", { name: "Edit Bio" }))
		expect(screen.getByLabelText("Bio")).toHaveAttribute("maxLength", "200")
		expect(screen.getByText("Maximum 200 characters.")).toBeInTheDocument()
	})

	it("uses equally sized Bio and Activity tabs with distinct active and inactive colours", async () => {
		const user = userEvent.setup()
		render(
			<AboutActivitySection
				profile={professionalProfile}
				userPosts={[]}
				handleProfileUpdate={() => {}}
			/>,
		)

		const bioTab = screen.getByRole("tab", { name: "Bio" })
		const activityTab = screen.getByRole("tab", { name: "Activity" })
		expect(bioTab).toHaveAttribute("aria-selected", "true")
		expect(bioTab.className).toContain("data-[state=active]:bg-[#fed7aa]")
		expect(bioTab).toHaveClass("basis-0")
		expect(activityTab).toHaveClass("basis-0")
		expect(activityTab.className).toContain("bg-white")
		expect(activityTab.className).toContain("dark:bg-slate-950")

		await user.click(activityTab)
		expect(activityTab).toHaveAttribute("aria-selected", "true")
		expect(bioTab).toHaveAttribute("aria-selected", "false")
	})

	it("shows only the current professional job title beneath the profile badge", () => {
		expect(
			getProfileSubtitle({
				...professionalProfile,
				title: "Senior Architect",
				education_level: "Undergraduate level",
				organization: "Buildlink University",
			}),
		).toBe("Senior Architect")
		expect(getProfileSubtitle({ ...professionalProfile, title: null })).toBeNull()
	})

	it("shows the most recent professional experience, education, and certification first", () => {
		const datedProfessionalProfile: ProfessionalProfile = {
			...professionalProfile,
			experiences: [
				{ title: "Earlier role", company: "Earlier firm", startDate: "2018", endDate: "2020" },
				{ title: "Current role", company: "Current firm", startDate: "2023", endDate: "Present" },
			],
			education: [
				{ degree: "Earlier degree", institution: "Earlier school", year: "2018-2020" },
				{ degree: "Recent degree", institution: "Recent school", year: "2022-2025" },
			],
			certifications: [
				{ name: "Earlier license", issuer: "Earlier authority", date: "2019" },
				{ name: "Recent license", issuer: "Recent authority", date: "2024" },
			],
		}

		render(
			<>
				<ExperienceSection profile={datedProfessionalProfile} />
				<EducationSection profile={datedProfessionalProfile} />
				<CertificationsSection profile={datedProfessionalProfile} />
			</>,
		)

		expect(screen.getByText("Current role")).toBeInTheDocument()
		expect(screen.queryByText("Earlier role")).not.toBeInTheDocument()
		expect(screen.getByText("Recent degree")).toBeInTheDocument()
		expect(screen.queryByText("Earlier degree")).not.toBeInTheDocument()
		expect(screen.getByText("Recent license")).toBeInTheDocument()
		expect(screen.queryByText("Earlier license")).not.toBeInTheDocument()

		fireEvent.click(screen.getByRole("button", { name: /2018 – 2020/ }))
		expect(screen.getByText("Earlier role")).toBeInTheDocument()
	})

	it("keeps empty private professional sections compact", () => {
		render(
			<>
				<ExperienceSection profile={professionalProfile} canEdit />
				<EducationSection profile={{ ...professionalProfile, education: [], education_level: null, organization: null }} canEdit />
				<CertificationsSection profile={{ ...professionalProfile, certifications: [] }} canEdit />
			</>,
		)

		expect(screen.getByText("Add your experience")).toBeInTheDocument()
		expect(screen.getByText("Add your education")).toBeInTheDocument()
		expect(screen.getByText("Add your licences & certifications")).toBeInTheDocument()
		expect(screen.queryByText(/Focus on what you contributed/)).not.toBeInTheDocument()
		expect(screen.queryByText(/Education entries help you build credibility/)).not.toBeInTheDocument()
		expect(screen.queryByText(/credential ID to build trust/)).not.toBeInTheDocument()
	})

	it("shows at most five professional experience cards ordered by date", () => {
		const experiences = Array.from({ length: 6 }, (_, index) => ({
			title: `Role ${2018 + index}`,
			company: `Firm ${2018 + index}`,
			duration: `${2018 + index}`,
		}))
		render(
			<ExperienceSection
				profile={{
					...professionalProfile,
					experiences,
				}}
			/>,
		)

		expect(screen.getByText("Role 2023")).toBeInTheDocument()
		expect(screen.queryByText("Role 2018")).not.toBeInTheDocument()
		expect(screen.getByRole("group", { name: "Select professional experience" }).querySelectorAll("button")).toHaveLength(5)
	})

	it("limits professional education and certification card selectors to five entries", () => {
		const profileWithSixEntries: ProfessionalProfile = {
			...professionalProfile,
			education: Array.from({ length: 6 }, (_, index) => ({
				degree: `Degree ${2018 + index}`,
				institution: `School ${2018 + index}`,
				year: String(2018 + index),
			})),
			certifications: Array.from({ length: 6 }, (_, index) => ({
				name: `License ${2018 + index}`,
				issuer: `Authority ${2018 + index}`,
				date: String(2018 + index),
			})),
		}

		render(
			<>
				<EducationSection profile={profileWithSixEntries} />
				<CertificationsSection profile={profileWithSixEntries} />
			</>,
		)

		expect(screen.getByText("Degree 2023")).toBeInTheDocument()
		expect(screen.getByText("License 2023")).toBeInTheDocument()
		expect(screen.getByRole("group", { name: "Select education and training" }).querySelectorAll("button")).toHaveLength(5)
		expect(screen.getByRole("group", { name: "Select licenses and certifications" }).querySelectorAll("button")).toHaveLength(5)
	})

	it("rejects portfolio projects over the 10MB upload limit", () => {
		render(
			<PortfolioEditorDialog
				open
				setOpen={() => {}}
				portfolioList={[]}
				profileId="professional-1"
				handleProfileUpdate={() => {}}
			/>,
		)

		const oversizedPdf = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "project.pdf", {
			type: "application/pdf",
		})
		fireEvent.change(screen.getByTitle("Upload an Image/Document"), {
			target: { files: [oversizedPdf] },
		})

		expect(screen.getByText("The combined media size for each item must be 10MB or less.")).toBeInTheDocument()
	})

	it("shows all professional portfolio items together without carousel controls", () => {
		render(
			<PortfolioSection
				profile={{
					...professionalProfile,
					portfolio: [
						{ id: "project-1", name: "Project One", url: "https://example.com/1", type: "link" },
						{ id: "project-2", name: "Project Two", url: "https://example.com/2", type: "link" },
						{ id: "project-3", name: "Project Three", url: "https://example.com/3", type: "link" },
					],
				}}
				canEdit
			/>,
		)

		expect(screen.getByRole("heading", { name: "Portfolio (3/3 items uploaded)" })).toBeInTheDocument()
		expect(screen.getByRole("heading", { name: "Project One" })).toBeInTheDocument()
		expect(screen.getByRole("heading", { name: "Project Two" })).toBeInTheDocument()
		expect(screen.getByRole("heading", { name: "Project Three" })).toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Previous project" })).not.toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Next project" })).not.toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Arrange" })).not.toBeInTheDocument()
	})

	it("opens the original PDF from the profile portfolio viewer", async () => {
		const user = userEvent.setup()
		const mediaUrl = "https://example.com/portfolio.pdf"
		const openSpy = vi.spyOn(window, "open").mockImplementation(() => null)

		try {
			render(
				<PortfolioSection
					profile={{
						...professionalProfile,
						portfolio: [{ id: "portfolio-pdf", name: "Portfolio PDF", type: "pdf", url: mediaUrl }],
					}}
				/>,
			)

			await user.click(screen.getByRole("button", { name: "Learn More" }))
			await user.click(await screen.findByRole("button", { name: "Open original media" }))

			expect(openSpy).toHaveBeenCalledWith(mediaUrl, "_blank", "noopener,noreferrer")
		} finally {
			openSpy.mockRestore()
		}
	})

	it("renders company Featured items as one switchable card", async () => {
		const user = userEvent.setup()
		render(<PortfolioSection profile={{
			...companyProfile,
			portfolio: [
				{ id: "featured-1", name: "Item One", type: "link", projectType: "Architecture", description: "First scope" },
				{ id: "featured-2", name: "Item Two", type: "pdf", projectType: "Engineering", description: "Second scope" },
			],
		}} canEdit />)

		expect(screen.getByRole("heading", { name: "Item One" })).toBeInTheDocument()
		expect(screen.queryByRole("heading", { name: "Item Two" })).not.toBeInTheDocument()

		await user.click(screen.getByRole("button", { name: "Engineering" }))
		expect(screen.getByRole("heading", { name: "Item Two" })).toBeInTheDocument()
		expect(screen.queryByRole("heading", { name: "Item One" })).not.toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Previous project" })).not.toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Next project" })).not.toBeInTheDocument()
	})

	it("uses company Featured item language and hides professional project metadata", async () => {
		const user = userEvent.setup()
		render(<PortfolioSection profile={{ ...companyProfile, portfolio: [] }} canEdit />)

		await user.click(screen.getByRole("button", { name: "Add Item" }))
		await user.type(screen.getByLabelText("Or add an item link"), "https://example.com")

		expect(screen.getByRole("heading", { name: "Add a Featured Item" })).toBeInTheDocument()
		expect(screen.getByLabelText("Item title")).toHaveAttribute("maxLength", "200")
		expect(screen.getByLabelText("Featured item description")).toHaveAttribute("maxLength", "200")
		expect(screen.getByLabelText("Featured item type or field")).toBeInTheDocument()
		expect(screen.queryByLabelText("Project discipline")).not.toBeInTheDocument()
		expect(screen.queryByPlaceholderText("Your role — e.g. Project Coordinator")).not.toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Add Item" })).toBeEnabled()
	})

	it("keeps the public professional portfolio empty state free of editing controls", () => {
		render(<PortfolioSection profile={{ ...professionalProfile, portfolio: [] }} />)

		expect(screen.getByText("No projects yet")).toBeInTheDocument()
		expect(screen.queryByText("Showcase your work, blueprints, or documents")).not.toBeInTheDocument()
		expect(screen.queryByLabelText(/choose file/i)).not.toBeInTheDocument()
	})

	it("shows saved education level and institution in the professional education section", () => {
		render(
			<EducationSection
				profile={{
					...professionalProfile,
					education_level: "Undergraduate level",
					organization: "Tom Mboya University",
				}}
			/>,
		)

		expect(screen.getByText("Undergraduate level")).toBeInTheDocument()
		expect(screen.getByText("Tom Mboya University")).toBeInTheDocument()
		expect(screen.getByText("1 entry")).toBeInTheDocument()
	})

	it("shows the company-specific public profile without student or professional sections", async () => {
		publicProfileMocks.getPublicProfile.mockResolvedValue({
			data: {
				...companyProfile,
				profession: ["construction"],
				locations: ["Nairobi"],
				social_links: {},
			},
			error: null,
		})
		publicProfileMocks.getPosts.mockResolvedValue({ data: [] })
		publicProfileMocks.getConnectionStatus.mockResolvedValue({ data: null, error: null })
		publicProfileMocks.recordProfileView.mockResolvedValue(undefined)

		render(
			<MemoryRouter initialEntries={["/profile/company-1"]}>
				<Routes>
					<Route path="/profile/:profileId" element={<PublicProfileView />} />
				</Routes>
			</MemoryRouter>,
		)

		expect(await screen.findByRole("heading", { name: "Buildlink Company" })).toBeInTheDocument()
		expect(screen.getByText("Construction - Nairobi")).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Social Links" })).toBeInTheDocument()
		expect(screen.getByRole("heading", { name: "Featured (0 items)" })).toBeInTheDocument()
		expect(screen.getByText("No developments featured yet")).toBeInTheDocument()
		expect(screen.getByRole("heading", { name: "Locations" })).toBeInTheDocument()
		expect(screen.queryByRole("heading", { name: "Products & Services" })).not.toBeInTheDocument()
		expect(screen.queryByRole("heading", { name: "Milestones & Achievements" })).not.toBeInTheDocument()
		expect(screen.queryByRole("heading", { name: "Education & Training" })).not.toBeInTheDocument()
		expect(screen.queryByText("No skills listed yet.")).not.toBeInTheDocument()
		expect(screen.queryByText("Share your course, your interests, and what you're working towards.")).not.toBeInTheDocument()
		expect(screen.queryByText(/Languages/i)).not.toBeInTheDocument()

		const user = userEvent.setup()
		await user.click(screen.getByRole("tab", { name: "Activity" }))
		expect(screen.getByText("This company hasn’t shared posts yet")).toBeInTheDocument()
	})

	it("shows public company products and milestones as switchable cards", async () => {
		const user = userEvent.setup()
		render(<CompanyProfileSections
			profile={{
				...companyProfile,
				products: [
					{ name: "Service One", type: "Architecture", description: "First scope" },
					{ name: "Service Two", type: "Engineering", description: "Second scope" },
				],
				milestones: [
					{ title: "Milestone One", year: "2025", description: "First milestone" },
					{ title: "Milestone Two", year: "2026", description: "Second milestone" },
				],
			}}
		/>)

		expect(screen.getByText("Service One")).toBeInTheDocument()
		expect(screen.queryByText("Service Two")).not.toBeInTheDocument()
		await user.click(screen.getByRole("button", { name: "Engineering" }))
		expect(screen.getByText("Service Two")).toBeInTheDocument()
		expect(screen.queryByText("Service One")).not.toBeInTheDocument()

		expect(screen.getByText("Milestone Two")).toBeInTheDocument()
		expect(screen.queryByText("Milestone One")).not.toBeInTheDocument()
		await user.click(screen.getByRole("button", { name: "2025" }))
		expect(screen.getByText("Milestone One")).toBeInTheDocument()
		expect(screen.queryByText("Milestone Two")).not.toBeInTheDocument()
	})

	it("limits company products, milestones, and locations to five and renders locations as colored tags", () => {
		const companyWithSixEntries: CompanyProfile = {
			...companyProfile,
			products: Array.from({ length: 6 }, (_, index) => ({
				name: `Service ${index + 1}`,
				type: `Field ${index + 1}`,
				description: `Scope ${index + 1}`,
			})),
			milestones: Array.from({ length: 6 }, (_, index) => ({
				title: `Milestone ${index + 1}`,
				year: String(2020 + index),
			})),
			locations: Array.from({ length: 6 }, (_, index) => `Location ${index + 1}`),
		}

		render(<CompanyProfileSections profile={companyWithSixEntries} canEdit />)

		expect(screen.getAllByText("5/5", { selector: "span" })).toHaveLength(3)
		expect(screen.getByRole("group", { name: "Select product or service" }).querySelectorAll("button")).toHaveLength(5)
		expect(screen.getByRole("group", { name: "Select milestone" }).querySelectorAll("button")).toHaveLength(5)
		expect(screen.queryByText("Location 6")).not.toBeInTheDocument()
		expect(screen.queryByText("Service 6")).not.toBeInTheDocument()
		expect(screen.queryByText("Milestone 6")).not.toBeInTheDocument()
	})

	it("enforces five company products and 200-character product fields", async () => {
		const user = userEvent.setup()
		render(
			<CompanyProfileSections
				profile={{
					...companyProfile,
					products: Array.from({ length: 5 }, (_, index) => ({
						name: `Service ${index + 1}`,
						type: `Field ${index + 1}`,
						description: `Scope ${index + 1}`,
					})),
				}}
				canEdit
			/>,
		)

		await user.click(screen.getByRole("button", { name: "Edit products and services" }))
		expect(screen.getAllByLabelText("Product or service name")).toHaveLength(5)
		expect(screen.getAllByLabelText("Product or service name")[0]).toHaveAttribute("maxLength", "200")
		expect(screen.getAllByLabelText("Sizes or scope")[0]).toHaveAttribute("maxLength", "200")
		expect(screen.queryByLabelText("New product or service")).not.toBeInTheDocument()
	})

	it("supports 200-character milestone descriptions in company edit and public views", async () => {
		const user = userEvent.setup()
		const milestoneDescription = "Completed the first phase of the project and opened the site to the community."
		const profileWithMilestone: CompanyProfile = {
			...companyProfile,
			milestones: [{ title: "Project launch", year: "2026", description: milestoneDescription }],
		}

		const { unmount } = render(<CompanyProfileSections profile={profileWithMilestone} />)
		expect(screen.getByText(milestoneDescription)).toBeInTheDocument()
		unmount()

		render(<CompanyProfileSections profile={profileWithMilestone} canEdit />)
		await user.click(screen.getByRole("button", { name: "Edit milestones and achievements" }))

		expect(screen.getByLabelText("Milestone description Project launch")).toHaveAttribute("maxLength", "200")
		expect(screen.getByLabelText("Milestone description Project launch")).toHaveValue(milestoneDescription)
		expect(screen.getByLabelText("New milestone description")).toHaveAttribute("maxLength", "200")
	})

	it("shows professional public-profile actions and hides empty sections", async () => {
		publicProfileMocks.getPublicProfile.mockResolvedValue({
			data: {
				...professionalProfile,
				organization: "Current Firm",
			},
			error: null,
		})
		publicProfileMocks.getPosts.mockResolvedValue({ data: [] })
		publicProfileMocks.getConnectionStatus.mockResolvedValue({ data: null, error: null })
		publicProfileMocks.recordProfileView.mockResolvedValue(undefined)

		render(
			<MemoryRouter initialEntries={["/profile/professional-1"]}>
				<Routes>
					<Route path="/profile/:profileId" element={<PublicProfileView />} />
				</Routes>
			</MemoryRouter>,
		)

		expect(await screen.findByText("Architect - Current Firm")).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Social Links" })).toBeInTheDocument()
		expect(screen.getByRole("tab", { name: "Bio" })).toBeInTheDocument()
		expect(screen.queryByText("Share your course, your interests, and what you're working towards.")).not.toBeInTheDocument()
		expect(screen.queryByText("No skills listed yet.")).not.toBeInTheDocument()
		expect(screen.queryByText("No education & training listed yet")).not.toBeInTheDocument()
		expect(screen.queryByText("No professional experience listed yet")).not.toBeInTheDocument()
		expect(screen.queryByText("No licences or certifications listed yet")).not.toBeInTheDocument()
		expect(screen.queryByText("Languages")).not.toBeInTheDocument()
		// "Suggested For You" is shown on the home feed only, so public profiles have no recommendations rail
		expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
	})
})

describe("profile activity tab", () => {
	const posts = Array.from({ length: 8 }, (_, i) => ({
		id: `post-${i}`,
		content: `Post number ${i}`,
		created_at: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
		likes_count: 0,
		comments_count: 0,
		reposts_count: 0,
	}))

	it("keeps Bio and Activity in the same space and shows only the latest post at first", async () => {
		const user = userEvent.setup()
		const { container } = render(
			<AboutActivitySection
				profile={emptyStudentProfile}
				userPosts={posts}
				publicProfile
			/>,
		)

		// Both panels share one grid cell so the card height doesn't change between tabs
		const panels = container.querySelectorAll('[role="tabpanel"]')
		expect(panels).toHaveLength(2)
		panels.forEach((panel) => expect(panel.className).toContain("[grid-area:1/1]"))

		await user.click(screen.getByRole("tab", { name: "Activity" }))

		// Newest first, one post only
		expect(screen.getByText("Post number 7")).toBeInTheDocument()
		expect(screen.queryByText("Post number 6")).not.toBeInTheDocument()
		expect(screen.getByText("8 posts")).toBeInTheDocument()

		await user.click(screen.getByRole("button", { name: "Show previous posts (7)" }))
		expect(screen.getByText("Post number 2")).toBeInTheDocument()
		expect(screen.queryByText("Post number 1")).not.toBeInTheDocument()

		await user.click(screen.getByRole("button", { name: "Show more (2)" }))
		expect(screen.getByText("Post number 0")).toBeInTheDocument()

		await user.click(screen.getByRole("button", { name: "Show latest only" }))
		expect(screen.queryByText("Post number 6")).not.toBeInTheDocument()

		// Leaving the tab collapses the list again
		await user.click(screen.getByRole("button", { name: "Show previous posts (7)" }))
		await user.click(screen.getByRole("tab", { name: "Bio" }))
		await user.click(screen.getByRole("tab", { name: "Activity" }))
		expect(screen.queryByText("Post number 6")).not.toBeInTheDocument()
	})

	it("keeps multi-image Activity media within a fixed-height preview", () => {
		const images = ["one.jpg", "two.jpg", "three.jpg", "four.jpg"]
		const { container } = render(
			<ProfileActivity
				noCard
				userPosts={[{
					id: "media-post",
					content: "A post with several images",
					created_at: new Date().toISOString(),
					image_url: JSON.stringify(images),
				}]}
		/>,
		)

		const imageGrid = container.querySelector(".grid.h-48.grid-rows-2")
		expect(imageGrid).not.toBeNull()
		expect(screen.getAllByRole("img", { name: /Post media/ })).toHaveLength(4)
	})

	it("shows the author account type on home feed posts", () => {
		render(
			<MemoryRouter>
				<PostCard
					post={{
						id: "feed-post",
						author_id: "company-1",
						content: "Company update",
						likes_count: 0,
						comments_count: 0,
						reposts_count: 0,
						shares_count: 0,
						created_at: new Date().toISOString(),
						updated_at: new Date().toISOString(),
						profiles: { id: "company-1", full_name: "Buildlink Company", user_type: "company" },
					}}
				/>
			</MemoryRouter>,
		)

		expect(screen.getByText("company")).toBeInTheDocument()
	})
})

describe("readable profile URLs", () => {
	it("replaces the id in the address bar with the person's name slug", async () => {
		publicProfileMocks.getPublicProfile.mockResolvedValue({ data: { ...emptyStudentProfile, id: "student-1" }, error: null })
		publicProfileMocks.getConnectionStatus.mockResolvedValue({ data: null, error: null })
		publicProfileMocks.recordProfileView.mockResolvedValue(undefined)
		profileUrlMocks.getProfileSlug.mockResolvedValueOnce("test-student")

		const ShowPath = () => <span data-testid="path">{useLocation().pathname}</span>
		render(
			<MemoryRouter initialEntries={["/profile/student-1"]}>
				<Routes>
					<Route
						path="/profile/:profileId"
						element={
							<>
								<PublicProfileView />
								<ShowPath />
							</>
						}
					/>
				</Routes>
			</MemoryRouter>,
		)

		await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent("/profile/test-student"))
	})
})
