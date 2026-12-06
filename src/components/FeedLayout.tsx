import { ReactNode } from "react"

interface FeedLayoutProps {
	children: ReactNode
	/** Right-hand discovery rail. Omit for a full-width page. */
	aside?: ReactNode
	/**
	 * Below the `lg` breakpoint the rail is hidden by default (home feed behaviour).
	 * Set to true to stack it under the main content instead.
	 */
	showAsideOnMobile?: boolean
	/**
	 * Keep the main column at the narrower 8-column width on large screens even when
	 * there is no rail, so the page lines up with the home feed.
	 */
	reserveAsideSpace?: boolean
}

/**
 * Shared two-column layout used by the core pages (feed, create post, resource hub, profile):
 * an 8-column main area and a sticky 4-column rail on large screens.
 */
const FeedLayout = ({ children, aside, showAsideOnMobile = false, reserveAsideSpace = false }: FeedLayoutProps) => (
	<div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-4">
		<main className={`core-vertical-grid min-w-0 ${aside || reserveAsideSpace ? "lg:col-span-8" : "lg:col-span-12"}`}>{children}</main>

		{aside && (
			<aside className={`min-w-0 lg:col-span-4 ${showAsideOnMobile ? "mt-6 lg:mt-0" : "hidden lg:block"}`}>
				<div className="core-vertical-grid lg:sticky lg:top-16">{aside}</div>
			</aside>
		)}
	</div>
)

export default FeedLayout
