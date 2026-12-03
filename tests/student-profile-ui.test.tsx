import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import AboutActivitySection from "@/components/profile-sections/details/AboutActivitySection"
import AboutEditDialog from "@/components/profile-sections/AboutEditDialog"
import CertificationsSection from "@/components/profile-sections/details/CertificationsSection"
import EducationSection from "@/components/profile-sections/details/EducationSection"
import ExperienceSection from "@/components/profile-sections/details/ExperienceSection"
import PortfolioSection from "@/components/profile-sections/details/PortfolioSection"
import ProfileSkillsSection from "@/components/profile-sections/details/ProfileSkillsSection"
import PortfolioEditorDialog from "@/components/profile-sections/details/PortfolioEditorDialog"
import ProfileHeader from "@/components/feeds/ProfileHeader"
import PublicProfileView from "@/components/profile/PublicProfileView"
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

vi.mock("@/components/profile/SuggestedConnections", () => ({
	default: () => null,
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
		expect(screen.getByText("Share your course, your interests, and what you're working towards.")).toBeInTheDocument()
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
		expect(actionGrid).toHaveClass("grid-cols-[2.5rem_10rem]")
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
		expect(screen.getByText("Share your course, your interests, and what you're working towards.")).toBeInTheDocument()
		expect(screen.getByText("No skills listed yet.")).toBeInTheDocument()
		expect(screen.getByText("No projects added yet")).toBeInTheDocument()
		expect(screen.getByText("No professional experience listed yet")).toBeInTheDocument()
		expect(screen.getByText("No education & training listed yet")).toBeInTheDocument()
		expect(screen.getByText("No licences or certifications listed yet")).toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Social Links" })).not.toBeInTheDocument()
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

	it("shows saved education level and institution in the company education section", () => {
		render(<EducationSection profile={companyProfile} />)

		expect(screen.getByText("Undergraduate level")).toBeInTheDocument()
		expect(screen.getByText("Buildlink Company")).toBeInTheDocument()
	})

	it("shows the education section on a public company profile", async () => {
		publicProfileMocks.getPublicProfile.mockResolvedValue({
			data: companyProfile,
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

		expect(await screen.findByText("Undergraduate level")).toBeInTheDocument()
		expect(screen.getByText("Buildlink Company", { selector: "p" })).toBeInTheDocument()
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
		const recommendationsRail = screen.getByRole("complementary")
		expect(recommendationsRail.parentElement?.className).toContain("lg:grid-cols-[minmax(0,1fr)_18rem]")
	})
})
