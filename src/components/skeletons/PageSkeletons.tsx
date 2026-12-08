import { ReactNode } from "react"
import { useLocation } from "react-router-dom"
import { Skeleton } from "@/components/ui/skeleton"
import { SkeletonFeed } from "@/components/ui/enhanced-skeleton"
import CorePageGrid from "@/components/CorePageGrid"
import FeedLayout from "@/components/FeedLayout"
import { cn } from "@/lib/utils"

/*
 * Page-level skeleton loaders. Each one mirrors the layout of the page it stands in for
 * (same grid, column spans and section order) so content drops into place without a jump.
 * Pulse animations are disabled under prefers-reduced-motion (see index.css).
 */

const Bone = Skeleton

/** Wraps a skeleton so assistive tech announces a single "Loading" status instead of empty boxes. */
const LoadingRegion = ({ label = "Loading", className, children }: { label?: string; className?: string; children: ReactNode }) => (
	<div role="status" aria-busy="true" aria-live="polite" className={className}>
		<span className="sr-only">{label}…</span>
		<div aria-hidden="true">{children}</div>
	</div>
)

const CardShell = ({ className, children }: { className?: string; children: ReactNode }) => (
	<div className={cn("rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6", className)}>{children}</div>
)

// ---------------------------------------------------------------------------
// App chrome
// ---------------------------------------------------------------------------

/** Mirrors TopBar: logo + name, search field (sm+), action icons and avatar. */
export const TopBarSkeleton = () => (
	<header className="fixed top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
		{/* Same grid as TopBar so nothing shifts when the real header appears */}
		<div className="mx-auto flex h-12 w-full max-w-screen-2xl items-center gap-x-4 px-2 sm:px-4 md:grid md:grid-cols-12">
			<div className="flex shrink-0 items-center gap-2 md:col-span-3">
				<Bone className="h-6 w-6 rounded-md" />
				<Bone className="hidden h-5 w-24 min-[360px]:block" />
			</div>
			<div className="flex min-w-0 flex-1 items-center justify-end gap-4 md:col-span-9 lg:grid lg:grid-cols-12">
				<div className="hidden min-w-0 flex-1 sm:block lg:col-span-8">
					<Bone className="h-9 w-full rounded-full" />
				</div>
				<div className="flex shrink-0 items-center justify-end gap-2 lg:col-span-4">
					<Bone className="h-8 w-8 rounded-md" />
					<Bone className="h-8 w-8 rounded-md" />
					<Bone className="h-8 w-8 rounded-full" />
				</div>
			</div>
		</div>
	</header>
)

/** Mirrors ResponsiveNavigation: desktop sidebar links and the mobile bottom bar. */
export const NavigationSkeleton = () => (
	<>
		<div className="hidden space-y-2 md:block md:pt-1">
			{[0, 1, 2, 3].map((i) => (
				<div key={i} className="flex items-center gap-3 p-3">
					<Bone className="h-5 w-5 rounded" />
					<Bone className="h-4 w-28" />
				</div>
			))}
		</div>
		<div
			className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background md:hidden"
			style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
			<div className="mx-auto grid min-h-14 max-w-6xl grid-cols-4 items-center px-1 py-2">
				{[0, 1, 2, 3].map((i) => (
					<div key={i} className="flex flex-col items-center gap-1.5">
						<Bone className="h-6 w-6 rounded" />
						<Bone className="h-2.5 w-12" />
					</div>
				))}
			</div>
		</div>
	</>
)

/** Top bar + side navigation + page grid, matching Index / CorePageGrid. */
export const AppShellSkeleton = ({ children, label }: { children: ReactNode; label?: string }) => (
	<LoadingRegion label={label} className="min-h-screen bg-background">
		<TopBarSkeleton />
		<CorePageGrid navigation={<NavigationSkeleton />}>{children}</CorePageGrid>
	</LoadingRegion>
)

// ---------------------------------------------------------------------------
// Page content (used inside the real shell for tab switches, and inside AppShellSkeleton on first load)
// ---------------------------------------------------------------------------

/** Mirrors SuggestedConnections in its "list" layout (home feed rail). */
export const SuggestionsRailSkeleton = () => (
	<CardShell className="sm:p-5">
		<Bone className="h-5 w-40" />
		<Bone className="mt-2 h-3 w-56 max-w-full" />
		<div className="mt-4 space-y-4">
			{[0, 1, 2, 3].map((i) => (
				<div key={i} className="flex items-center gap-3">
					<Bone className="h-11 w-11 shrink-0 rounded-full" />
					<div className="min-w-0 flex-1 space-y-1.5">
						<Bone className="h-3.5 w-24" />
						<Bone className="h-3 w-16" />
					</div>
					<Bone className="h-8 w-20 shrink-0" />
				</div>
			))}
		</div>
	</CardShell>
)

/** Mirrors HomeFeed: filter chips, stats banner, create-post box, then post cards. */
export const FeedContentSkeleton = ({ showFilters = true }: { showFilters?: boolean }) => (
	<>
		{showFilters && (
			<div className="flex gap-1.5 overflow-hidden">
				{[16, 20, 20, 24].map((w, i) => (
					<Bone key={i} className="h-8 shrink-0 rounded-full" style={{ width: `${w * 4}px` }} />
				))}
			</div>
		)}
		<div className="rounded-lg bg-muted p-4 sm:p-6">
			<Bone className="h-6 w-2/3 bg-muted-foreground/15" />
			<Bone className="mt-3 h-4 w-full bg-muted-foreground/15" />
			<div className="mt-5 grid grid-cols-3 gap-2 sm:gap-4">
				{[0, 1, 2].map((i) => (
					<div key={i} className="flex flex-col items-center gap-2">
						<Bone className="h-7 w-14 bg-muted-foreground/15" />
						<Bone className="h-3 w-16 bg-muted-foreground/15" />
					</div>
				))}
			</div>
		</div>
		<CardShell className="sm:p-4">
			<div className="flex items-center gap-3">
				<Bone className="h-10 w-10 shrink-0 rounded-full" />
				<Bone className="h-10 flex-1 rounded-full" />
			</div>
		</CardShell>
		<SkeletonFeed count={3} />
	</>
)

/** Mirrors PostDetailView: a "back to feed" link above a single post card. */
const PostDetailBones = () => (
	<>
		<Bone className="h-8 w-32" />
		<SkeletonFeed count={1} />
	</>
)

/** Announced on its own when loading inside the existing page shell */
export const PostDetailContentSkeleton = () => (
	<LoadingRegion label="Loading post" className="core-vertical-grid">
		<PostDetailBones />
	</LoadingRegion>
)

/** Mirrors PostCreate: titled card, post-type selector, text area and actions. */
export const CreatePostContentSkeleton = () => (
	<CardShell>
		<Bone className="h-6 w-40" />
		<Bone className="mt-2 h-3.5 w-64 max-w-full" />
		<div className="mt-5 grid grid-cols-3 gap-2">
			{[0, 1, 2].map((i) => (
				<Bone key={i} className="h-16" />
			))}
		</div>
		<Bone className="mt-5 h-4 w-24" />
		<Bone className="mt-2 h-40 w-full" />
		<div className="mt-4 flex items-center justify-between">
			<div className="flex gap-2">
				<Bone className="h-9 w-9" />
				<Bone className="h-9 w-9" />
			</div>
			<div className="flex gap-2">
				<Bone className="h-10 w-28" />
				<Bone className="h-10 w-24" />
			</div>
		</div>
	</CardShell>
)

/** Mirrors SkillUpFeed: header banner with category tiles, heading, professional bodies card. */
export const ResourceHubContentSkeleton = () => (
	<>
		<div className="rounded-lg bg-muted p-4 sm:p-6">
			<Bone className="h-6 w-1/2 bg-muted-foreground/15" />
			<Bone className="mt-3 h-4 w-5/6 bg-muted-foreground/15" />
			<div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
				{[0, 1, 2, 3, 4].map((i) => (
					<Bone key={i} className="h-16 bg-muted-foreground/15" />
				))}
			</div>
		</div>
		<Bone className="mx-auto h-8 w-48" />
		<CardShell>
			<Bone className="h-5 w-52" />
			<Bone className="mt-3 h-3 w-3/4" />
			<div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
				{[0, 1, 2, 3].map((i) => (
					<div key={i} className="flex items-center gap-3 rounded-lg border border-border p-3">
						<Bone className="h-10 w-10 shrink-0 rounded-md" />
						<div className="flex-1 space-y-2">
							<Bone className="h-3.5 w-3/4" />
							<Bone className="h-3 w-1/2" />
						</div>
					</div>
				))}
			</div>
		</CardShell>
	</>
)

const ProfileSectionSkeleton = ({ rows = 2 }: { rows?: number }) => (
	<CardShell>
		<Bone className="h-5 w-36" />
		<Bone className="mt-2 h-3 w-52 max-w-full" />
		<div className="mt-5 space-y-5">
			{Array.from({ length: rows }).map((_, i) => (
				<div key={i} className="flex gap-3">
					<Bone className="h-10 w-10 shrink-0 rounded-lg" />
					<div className="flex-1 space-y-2">
						<Bone className="h-4 w-1/2" />
						<Bone className="h-3 w-1/3" />
						<Bone className="h-3 w-5/6" />
					</div>
				</div>
			))}
		</div>
	</CardShell>
)

/** Header block shared by the private profile board and public profiles: banner, avatar, name, actions. */
const ProfileHeaderSkeleton = () => (
	<div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
		<Bone className="h-28 w-full rounded-none sm:h-36" />
		<div className="px-4 pb-5 sm:px-6">
			<div className="-mt-10 flex items-end justify-between gap-4">
				<Bone className="h-20 w-20 shrink-0 rounded-full border-4 border-card sm:h-24 sm:w-24" />
				<div className="flex gap-2 pb-1">
					<Bone className="h-9 w-24" />
					<Bone className="h-9 w-9" />
				</div>
			</div>
			<Bone className="mt-4 h-7 w-48" />
			<Bone className="mt-2 h-4 w-64 max-w-full" />
			<div className="mt-3 flex gap-2">
				<Bone className="h-5 w-20 rounded-full" />
				<Bone className="h-5 w-16 rounded-full" />
			</div>
		</div>
	</div>
)

/** Mirrors the Connections card in the profile board rail. */
const ConnectionsRailSkeleton = () => (
	<CardShell className="sm:p-5">
		<Bone className="h-5 w-32" />
		<Bone className="mt-2 h-3 w-48 max-w-full" />
		<div className="mt-4 grid grid-cols-4 gap-3">
			{Array.from({ length: 8 }).map((_, i) => (
				<div key={i} className="flex flex-col items-center gap-1.5">
					<Bone className="h-11 w-11 rounded-full" />
					<Bone className="h-2.5 w-10" />
				</div>
			))}
		</div>
	</CardShell>
)

/** Mirrors ProfileBoard: header, three stat cards, sections in the main column, connections in the rail. */
export const ProfileBoardContentSkeleton = () => (
	<FeedLayout showAsideOnMobile aside={<ConnectionsRailSkeleton />}>
		<ProfileHeaderSkeleton />
		<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
			{[0, 1, 2].map((i) => (
				<CardShell key={i} className="p-3 sm:p-4">
					<div className="flex items-center justify-between">
						<div className="space-y-2">
							<Bone className="h-3 w-20" />
							<Bone className="h-8 w-12" />
						</div>
						<Bone className="h-9 w-9 rounded-lg" />
					</div>
				</CardShell>
			))}
		</div>
		<div className="space-y-4 sm:space-y-6">
			<ProfileSectionSkeleton rows={1} />
			<ProfileSectionSkeleton />
			<ProfileSectionSkeleton />
		</div>
	</FeedLayout>
)

/** Mirrors PublicProfileView: header followed by a single column of sections. */
export const PublicProfileContentSkeleton = () => (
	<div className="core-vertical-grid">
		<ProfileHeaderSkeleton />
		<div className="space-y-4">
			<ProfileSectionSkeleton rows={1} />
			<ProfileSectionSkeleton />
			<ProfileSectionSkeleton />
		</div>
	</div>
)

/** Rows of people results (avatar, name, profession, action). Used by search. */
export const SearchResultsSkeleton = ({ rows = 5 }: { rows?: number }) => (
	<LoadingRegion label="Searching" className="space-y-3">
		{Array.from({ length: rows }).map((_, i) => (
			<CardShell key={i} className="sm:p-4">
				<div className="flex items-center gap-3">
					<Bone className="h-12 w-12 shrink-0 rounded-full" />
					<div className="min-w-0 flex-1 space-y-2">
						<Bone className="h-4 w-40 max-w-full" />
						<Bone className="h-3 w-28" />
					</div>
					<Bone className="h-9 w-24 shrink-0" />
				</div>
			</CardShell>
		))}
	</LoadingRegion>
)

/** Mirrors AdminAnalytics: title, six stat cards, then a chart/table card. */
export const AdminAnalyticsContentSkeleton = () => (
	<LoadingRegion label="Loading analytics" className="space-y-6">
		<Bone className="h-8 w-56" />
		<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
			{Array.from({ length: 6 }).map((_, i) => (
				<CardShell key={i} className="sm:p-4">
					<div className="flex items-center justify-between">
						<Bone className="h-3.5 w-16" />
						<Bone className="h-4 w-4 rounded" />
					</div>
					<Bone className="mt-3 h-7 w-12" />
				</CardShell>
			))}
		</div>
		<CardShell>
			<Bone className="h-5 w-40" />
			<Bone className="mt-4 h-64 w-full" />
		</CardShell>
	</LoadingRegion>
)

/** Content-only skeleton for a tab inside the already-rendered Index shell. */
export const TabContentSkeleton = ({ tab }: { tab: string }) => {
	switch (tab) {
		case "post":
			return (
				<LoadingRegion label="Loading create post" className="core-vertical-grid">
					<CreatePostContentSkeleton />
				</LoadingRegion>
			)
		case "skillup":
			return (
				<LoadingRegion label="Loading resource hub" className="core-vertical-grid">
					<ResourceHubContentSkeleton />
				</LoadingRegion>
			)
		case "profile":
			return (
				<LoadingRegion label="Loading profile">
					<ProfileBoardContentSkeleton />
				</LoadingRegion>
			)
		case "publicProfile":
			return (
				<LoadingRegion label="Loading profile">
					<PublicProfileContentSkeleton />
				</LoadingRegion>
			)
		case "postDetail":
			return <PostDetailContentSkeleton />
		default:
			return (
				<LoadingRegion label="Loading feed" className="core-vertical-grid">
					<FeedContentSkeleton showFilters={false} />
				</LoadingRegion>
			)
	}
}

// ---------------------------------------------------------------------------
// Standalone pages
// ---------------------------------------------------------------------------

/** Mirrors AuthPage: theme toggle, logo + tagline, tabbed card with a form. */
export const AuthPageSkeleton = () => (
	<LoadingRegion label="Loading sign in" className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
		<Bone className="absolute right-4 top-4 h-10 w-10" />
		<div className="mb-8 flex flex-col items-center gap-3">
			<Bone className="h-12 w-12 rounded-lg" />
			<Bone className="h-7 w-32" />
			<Bone className="h-4 w-72 max-w-full" />
		</div>
		<div className="w-full max-w-md">
			<Bone className="mb-4 h-10 w-full" />
			<CardShell>
				<Bone className="h-6 w-40" />
				<Bone className="mt-2 h-4 w-60 max-w-full" />
				<div className="mt-6 space-y-4">
					{[0, 1].map((i) => (
						<div key={i} className="space-y-2">
							<Bone className="h-4 w-20" />
							<Bone className="h-10 w-full" />
						</div>
					))}
					<Bone className="h-10 w-full" />
				</div>
			</CardShell>
		</div>
	</LoadingRegion>
)

/** Mirrors the landing page header and hero. Always light, like the landing page itself. */
export const LandingPageSkeleton = () => (
	<LoadingRegion label="Loading" className="light min-h-screen bg-background [color-scheme:light]">
		<div className="flex h-16 items-center justify-between border-b border-border px-4 md:px-8">
			<div className="flex items-center gap-2">
				<Bone className="h-8 w-8 rounded-md" />
				<Bone className="h-5 w-24" />
			</div>
			<div className="hidden gap-6 md:flex">
				{[0, 1, 2].map((i) => (
					<Bone key={i} className="h-4 w-20" />
				))}
			</div>
			<Bone className="h-9 w-24" />
		</div>
		<div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:px-8">
			<div className="space-y-4">
				<Bone className="h-12 w-full" />
				<Bone className="h-12 w-4/5" />
				<Bone className="h-5 w-full" />
				<Bone className="h-5 w-3/4" />
				<div className="flex gap-3 pt-4">
					<Bone className="h-12 w-36" />
					<Bone className="h-12 w-36" />
				</div>
			</div>
			<Bone className="aspect-[4/3] w-full rounded-xl" />
		</div>
	</LoadingRegion>
)

/** Mirrors ProfileSettings: top bar, title and settings panels. */
const SettingsPageSkeleton = () => (
	<LoadingRegion label="Loading settings" className="min-h-screen bg-background">
		<TopBarSkeleton />
		<div className="mx-auto max-w-4xl space-y-6 p-6 pt-20">
			<Bone className="h-8 w-1/3" />
			{[0, 1, 2].map((i) => (
				<CardShell key={i}>
					<Bone className="h-5 w-40" />
					<div className="mt-4 space-y-4">
						{[0, 1].map((j) => (
							<div key={j} className="flex items-center justify-between gap-4">
								<div className="flex-1 space-y-2">
									<Bone className="h-4 w-48 max-w-full" />
									<Bone className="h-3 w-64 max-w-full" />
								</div>
								<Bone className="h-6 w-11 rounded-full" />
							</div>
						))}
					</div>
				</CardShell>
			))}
		</div>
	</LoadingRegion>
)

/** Mirrors the admin pages: top bar and a centred content column. */
const AdminPageSkeleton = () => (
	<div className="min-h-screen bg-background">
		<TopBarSkeleton />
		<div className="mx-auto mt-10 max-w-5xl p-4 md:p-8">
			<AdminAnalyticsContentSkeleton />
		</div>
	</div>
)

/**
 * Full-page skeleton chosen from the current URL. Used while a route's code is downloading
 * and while the route guards wait for the auth check.
 */
export const RouteSkeleton = () => {
	const { pathname } = useLocation()

	if (pathname === "/") return <LandingPageSkeleton />
	if (pathname.startsWith("/auth")) return <AuthPageSkeleton />
	if (pathname === "/profile/settings") return <SettingsPageSkeleton />
	if (pathname.startsWith("/admin")) return <AdminPageSkeleton />

	if (pathname === "/profile") {
		return (
			<AppShellSkeleton label="Loading profile">
				<ProfileBoardContentSkeleton />
			</AppShellSkeleton>
		)
	}
	if (pathname.startsWith("/profile/")) {
		return (
			<AppShellSkeleton label="Loading profile">
				<FeedLayout reserveAsideSpace>
					<PublicProfileContentSkeleton />
				</FeedLayout>
			</AppShellSkeleton>
		)
	}
	if (pathname.startsWith("/post/")) {
		return (
			<AppShellSkeleton label="Loading post">
				<FeedLayout reserveAsideSpace>
					<PostDetailBones />
				</FeedLayout>
			</AppShellSkeleton>
		)
	}
	if (pathname === "/create-post") {
		return (
			<AppShellSkeleton label="Loading create post">
				<FeedLayout reserveAsideSpace>
					<CreatePostContentSkeleton />
				</FeedLayout>
			</AppShellSkeleton>
		)
	}
	if (pathname === "/resource-hub") {
		return (
			<AppShellSkeleton label="Loading resource hub">
				<FeedLayout reserveAsideSpace>
					<ResourceHubContentSkeleton />
				</FeedLayout>
			</AppShellSkeleton>
		)
	}
	if (pathname === "/search") {
		return (
			<AppShellSkeleton label="Loading search">
				<div className="core-vertical-grid pt-4">
					<div className="flex gap-2">
						<Bone className="h-10 flex-1" />
						<Bone className="h-10 w-20" />
					</div>
					<SearchResultsSkeleton />
				</div>
			</AppShellSkeleton>
		)
	}

	// /feed and anything else: the home feed layout
	return (
		<AppShellSkeleton label="Loading feed">
			<FeedLayout aside={<SuggestionsRailSkeleton />}>
				<FeedContentSkeleton />
			</FeedLayout>
		</AppShellSkeleton>
	)
}
