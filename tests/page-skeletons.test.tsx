import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, expect, it } from "vitest"
import { RouteSkeleton, TabContentSkeleton } from "@/components/skeletons/PageSkeletons"

const renderAt = (path: string) =>
	render(
		<MemoryRouter initialEntries={[path]}>
			<RouteSkeleton />
		</MemoryRouter>,
	)

describe("page skeleton loaders", () => {
	it.each([
		["/", "Loading…"],
		["/auth", "Loading sign in…"],
		["/feed", "Loading feed…"],
		["/create-post", "Loading create post…"],
		["/resource-hub", "Loading resource hub…"],
		["/profile", "Loading profile…"],
		["/profile/abc-123", "Loading profile…"],
		["/profile/settings", "Loading settings…"],
		["/search", "Loading search…"],
		["/post/abc-123", "Loading post…"],
		["/admin-analytics", "Loading analytics…"],
	])("%s shows a page-shaped skeleton announced as %s", (path, label) => {
		const { container } = renderAt(path)

		const status = screen.getAllByRole("status")[0]
		expect(status).toHaveAttribute("aria-busy", "true")
		expect(screen.getByText(label)).toBeInTheDocument()
		// Skeleton blocks, not spinners
		expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(3)
		expect(container.querySelector(".animate-spin")).toBeNull()
	})

	it("uses the home feed layout with the suggestions rail for /feed", () => {
		const { container } = renderAt("/feed")
		expect(container.querySelector("main.lg\\:col-span-8")).not.toBeNull()
		expect(container.querySelector("aside")).not.toBeNull()
	})

	it("keeps create post, resource hub and public profiles at the narrow width without a rail", () => {
		for (const path of ["/create-post", "/resource-hub", "/profile/abc-123", "/post/abc-123"]) {
			const { container, unmount } = renderAt(path)
			expect(container.querySelector("main.lg\\:col-span-8")).not.toBeNull()
			expect(container.querySelector("aside")).toBeNull()
			unmount()
		}
	})

	it("renders content-only skeletons for tab switches inside the existing shell", () => {
		const { container } = render(<TabContentSkeleton tab="skillup" />)
		expect(screen.getByText("Loading resource hub…")).toBeInTheDocument()
		// No second top bar or navigation inside the real page shell
		expect(container.querySelector("header")).toBeNull()
	})
})
