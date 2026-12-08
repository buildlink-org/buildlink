import { Search, BarChart3, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Link, useLocation } from "react-router-dom"
import UserProfileButton from "@/components/UserProfileButton"
import SearchDialog from "@/components/SearchDialog"
import EnhancedNotificationsDropdown from "@/components/EnhancedNotificationsDropdown"
import ThemeToggle from "@/components/ThemeToggle"
import SearchDropdown from "./SearchDropdown"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { cn } from "@/lib/utils"
import logo from "@/assets/buildlink-logo.png?w=240&quality=90&format=webp"

interface TopBarProps {
	onLogoClick: () => void
	onMenuClick?: () => void
	loading?: boolean
}

const TopBar = ({ onLogoClick, onMenuClick, loading }: TopBarProps) => {
	const { isAdmin } = useIsAdmin()
	const location = useLocation()

	return (
		<header className="fixed top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
			{/*
			  Mirrors CorePageGrid (nav = 3 of 12 columns) and FeedLayout (main = 8 of 12
			  sub-columns on lg) so the search bar lines up with the main content column.
			*/}
			<div className="mx-auto flex h-12 w-full max-w-screen-2xl items-center gap-x-4 px-2 sm:px-4 md:grid md:grid-cols-12">
				<div className="flex min-w-0 shrink-0 items-center gap-2 md:col-span-3">
					<button
						type="button"
						onClick={onLogoClick}
						aria-label="BuildLink — return to home"
						className="flex items-center rounded-md p-1 -m-1 text-foreground hover:bg-accent hover:text-accent-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
						<img
							src={logo}
							alt=""
							className="mr-2 h-6 w-6"
						/>
						<span className="hidden text-lg font-semibold min-[360px]:inline">BuildLink</span>
					</button>
					{loading && <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-primary" aria-label="Loading" role="status"></div>}
				</div>

				<div className="flex min-w-0 flex-1 items-center justify-end gap-4 md:col-span-9 lg:grid lg:grid-cols-12">
				<div className="hidden min-w-0 flex-1 sm:flex lg:col-span-8">
					<SearchDropdown />
				</div>

				<div className="flex shrink-0 items-center justify-end gap-0.5 sm:gap-2 lg:col-span-4">
					<SearchDialog>
						<Button
							variant="ghost"
							size="icon"
							className="sm:hidden"
							aria-label="Open search">
							<Search className="h-5 w-5" />
						</Button>
					</SearchDialog>

					{isAdmin && (
						<>
							<Link to="/admin-analytics" aria-label="Admin analytics">
								<Button
									variant="ghost"
									size="icon"
									title="Analytics"
									aria-label="Admin analytics"
									className={cn(location.pathname === "/admin-analytics" && "bg-accent text-accent-foreground")}>
									<BarChart3 className="h-5 w-5" />
								</Button>
							</Link>
							<Link to="/admin-resources" aria-label="Admin resources and settings">
								<Button
									variant="ghost"
									size="icon"
									title="Admin Panel"
									aria-label="Admin resources and settings"
									className={cn(location.pathname === "/admin-resources" && "bg-accent text-accent-foreground")}>
									<Settings className="h-5 w-5" />
								</Button>
							</Link>
						</>
					)}
					<ThemeToggle />
					<EnhancedNotificationsDropdown />
					<UserProfileButton />
				</div>
				</div>
			</div>
		</header>
	)
}

export default TopBar