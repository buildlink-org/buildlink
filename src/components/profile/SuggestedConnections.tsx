import React, { useCallback, useEffect, useRef, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { AlertCircle, ChevronRight, Loader2 } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { connectionsService } from "@/services/connectionsService"
import { Button } from "@/components/ui/button"
import SectionHeader from "@/components/profile/SectionHeader"
import AccountTypeBadge from "@/components/AccountTypeBadge"
import ConnectButton from "@/components/ConnectButton"
import { useAuth } from "@/contexts/AuthContext"
import { Link } from "react-router-dom"
import { profilePath } from "@/lib/profileUrl"

interface ProfileRow {
	id: string
	slug?: string | null
	full_name: string | null
	avatar: string | null
	title: string | null
	profession: string | string[] | null
	user_type: string | null
}

interface SuggestionRow {
	profile: ProfileRow
	subtitle: string
}

interface SuggestedConnectionsProps {
	profileId: string
	showEmpty?: boolean
	prioritizeUserType?: string
	/** "carousel" scrolls horizontally (wide profile pages); "list" stacks rows (narrow sidebars) */
	layout?: "carousel" | "list"
}

const shuffle = <T,>(items: T[]) => {
	const shuffled = [...items]
	for (let index = shuffled.length - 1; index > 0; index--) {
		const swapIndex = Math.floor(Math.random() * (index + 1))
		;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
	}
	return shuffled
}

const SuggestedConnections: React.FC<SuggestedConnectionsProps> = ({ profileId, showEmpty = false, prioritizeUserType, layout = "carousel" }) => {
	const { user } = useAuth()
	const [suggestions, setSuggestions] = useState<SuggestionRow[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const scrollRef = useRef<HTMLDivElement>(null)

	const load = useCallback(async () => {
		if (!profileId) return
		setLoading(true)
		setError(null)
		try {
			// Exclude self + everyone already connected (either direction)
			const { data: conns, error: connectionsError } = await connectionsService.getConnections(profileId)
			if (connectionsError) throw connectionsError
			const excluded = new Set<string>([profileId])
			;(conns || []).forEach((c) => {
				if (c.user_id === profileId && c.connected_user_id) excluded.add(c.connected_user_id)
				else if (c.user_id) excluded.add(c.user_id)
			})

			const { data, error: queryError } = await supabase
				.from("profiles")
				.select("id, slug, full_name, avatar, title, profession, user_type")
				.in("user_type", ["student", "graduate", "professional", "company"])
				.or("profile_visibility.eq.public,profile_visibility.is.null")
				.not("full_name", "is", null)
				.neq("id", profileId)
				.neq("full_name", "")
				.neq("full_name", "New User")
				.limit(100)

			if (queryError) throw queryError

			const eligibleProfiles = shuffle(((data || []) as ProfileRow[]).filter((profile) => !excluded.has(profile.id)))
			const randomizedSuggestions = (prioritizeUserType
				? [
					...eligibleProfiles.filter((profile) => profile.user_type === prioritizeUserType),
					...eligibleProfiles.filter((profile) => profile.user_type !== prioritizeUserType),
				]
				: eligibleProfiles)
				.slice(0, 4)
				.map((profile) => {
				const profession = Array.isArray(profile.profession) ? profile.profession.join(", ") : profile.profession
				return {
					profile,
					subtitle: profile.title || profession || profile.user_type || "Construction professional",
				}
			})

			setSuggestions(randomizedSuggestions)
		} catch (e) {
			setError(e instanceof Error ? e.message : "Could not load suggestions")
		} finally {
			setLoading(false)
		}
	}, [profileId, prioritizeUserType])

	useEffect(() => {
		load()
	}, [load])

	if (loading) {
		return (
			<Card>
				<CardContent className="py-5">
					<SectionHeader title="Suggested For You" />
					<div className="space-y-3">
						{[0, 1, 2].map((i) => (
							<div key={i} className="flex items-center gap-3">
								<div className="h-10 w-10 animate-pulse rounded-full bg-muted" />
								<div className="min-w-0 flex-1 space-y-1.5">
									<div className="h-3 w-24 animate-pulse rounded bg-muted" />
									<div className="h-2.5 w-16 animate-pulse rounded bg-muted" />
								</div>
								<div className="h-7 w-20 animate-pulse rounded-md bg-muted" />
							</div>
						))}
					</div>
				</CardContent>
			</Card>
		)
	}

	if (error) {
		return (
			<Card>
				<CardContent className="py-5">
					<SectionHeader title="Suggested For You" />
					<div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
						<AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
						<span className="min-w-0 flex-1">{error}</span>
					</div>
					<Button variant="outline" size="sm" className="mt-2 w-full" onClick={load}>
						<Loader2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
						Retry
					</Button>
				</CardContent>
			</Card>
		)
	}

	// No suggestions — hide the module entirely (report: no decorative empty modules)
	if (suggestions.length === 0) {
		return showEmpty ? (
			<Card>
				<CardContent className="py-5">
					<SectionHeader title="Suggested For You" description="Profiles connected by skills, profession, or organization" />
					<p className="mt-3 text-sm text-muted-foreground">No related profiles to recommend yet.</p>
				</CardContent>
			</Card>
		) : null
	}

	const renderAvatar = (profile: ProfileRow) =>
		profile.avatar ? (
			<img
				src={profile.avatar}
				alt={profile.full_name || "Member"}
				loading="lazy"
				className="h-11 w-11 shrink-0 rounded-full object-cover"
			/>
		) : (
			<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
				{(profile.full_name || "?").charAt(0).toUpperCase()}
			</div>
		)

	const renderDetails = (s: SuggestionRow) => (
		<div className="min-w-0 flex-1">
			<Link to={profilePath(s.profile)} className="block truncate text-sm font-medium text-foreground hover:text-primary">
				{s.profile.full_name}
			</Link>
			<AccountTypeBadge userType={s.profile.user_type || "student"} className="mt-1 max-w-full text-[10px]" />
			<p className="mt-0.5 truncate text-xs text-muted-foreground">{s.subtitle}</p>
		</div>
	)

	const renderConnect = (profile: ProfileRow) =>
		user ? (
			<ConnectButton targetUserId={profile.id} size="sm" className="shrink-0 px-3" />
		) : (
			<Button asChild variant="outline" size="sm" className="shrink-0 px-3">
				<Link to="/auth">Connect</Link>
			</Button>
		)

	if (layout === "list") {
		return (
			<Card>
				<CardContent className="py-5">
					<SectionHeader title="Suggested For You" description="Profiles connected by skills, profession, or organization" />
					<ul className="divide-y divide-border">
						{suggestions.map((s) => (
							<li key={s.profile.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
								{renderAvatar(s.profile)}
								{renderDetails(s)}
								{renderConnect(s.profile)}
							</li>
						))}
					</ul>
				</CardContent>
			</Card>
		)
	}

	return (
		<Card>
			<CardContent className="py-5">
				<SectionHeader
					title="Suggested For You"
					description="Profiles connected by skills, profession, or organization"
					action={
						<Button variant="ghost" size="sm" onClick={() => scrollRef.current?.scrollBy({ left: 300, behavior: "smooth" })}>
							More <ChevronRight className="ml-1 h-4 w-4" />
						</Button>
					}
				/>
				<div ref={scrollRef} className="flex snap-x gap-3 overflow-x-auto pb-2">
					{suggestions.map((s) => (
						<div key={s.profile.id} className="flex min-w-[240px] max-w-[280px] snap-start items-center gap-3 rounded-lg border border-border bg-card p-3">
							{renderAvatar(s.profile)}
							{renderDetails(s)}
							{renderConnect(s.profile)}
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	)
}

export default SuggestedConnections