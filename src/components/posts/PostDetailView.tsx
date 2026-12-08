import { useEffect, useRef, useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, FileQuestion } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import PostCard from "@/components/PostCard"
import RepostDialog from "@/components/RepostDialog"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { postsService } from "@/services/postsService"
import { useCommentsStore } from "@/stores/commentsStore"
import { useDataSaver } from "@/contexts/DataSaverContext"
import { PostDetailContentSkeleton } from "@/components/skeletons/PageSkeletons"

const postQueryKey = (postId?: string) => ["post", postId] as const

async function fetchPost(postId: string) {
	const { data, error } = await supabase
		.from("posts")
		.select("*, profiles!posts_author_id_fkey(*)")
		.eq("id", postId)
		.maybeSingle()
	if (error) throw error
	return data
}

/**
 * A single post on its own page, where notifications (likes, comments, shares)
 * take the user. `?comments=open` opens the comments straight away.
 */
const PostDetailView = () => {
	const { postId } = useParams<{ postId: string }>()
	const [searchParams, setSearchParams] = useSearchParams()
	const navigate = useNavigate()
	const { user } = useAuth()
	const { toast } = useToast()
	const queryClient = useQueryClient()
	const { dataSaverMode } = useDataSaver()
	const openComments = useCommentsStore((state) => state.openComments)
	const commentsOpen = useCommentsStore((state) => state.isOpen)
	const [repostOpen, setRepostOpen] = useState(false)

	const { data: post, isLoading, isError, refetch } = useQuery({
		queryKey: postQueryKey(postId),
		enabled: !!postId,
		queryFn: () => fetchPost(postId!),
	})

	const { data: isLiked = false } = useQuery({
		queryKey: ["post-liked", postId, user?.id],
		enabled: !!postId && !!user,
		queryFn: async () => {
			const { data } = await supabase
				.from("post_interactions")
				.select("id")
				.eq("post_id", postId!)
				.eq("user_id", user!.id)
				.eq("type", "like")
				.maybeSingle()
			return !!data
		},
	})

	// Comment notifications land with the comments already open
	const autoOpened = useRef(false)
	useEffect(() => {
		if (post && searchParams.get("comments") === "open" && !autoOpened.current) {
			autoOpened.current = true
			openComments(post.id)
			const next = new URLSearchParams(searchParams)
			next.delete("comments")
			setSearchParams(next, { replace: true })
		}
	}, [post, searchParams, setSearchParams, openComments])

	// Refresh the counts once the comments dialog closes
	const wasCommentsOpen = useRef(false)
	useEffect(() => {
		if (wasCommentsOpen.current && !commentsOpen) void refetch()
		wasCommentsOpen.current = commentsOpen
	}, [commentsOpen, refetch])

	const handleLike = async () => {
		if (!user || !post) return
		const likedKey = ["post-liked", postId, user.id]
		const nextLiked = !isLiked
		// Optimistic
		queryClient.setQueryData(likedKey, nextLiked)
		queryClient.setQueryData(postQueryKey(postId), {
			...post,
			likes_count: Math.max(0, (post.likes_count || 0) + (nextLiked ? 1 : -1)),
		})
		const { error } = await postsService.likePost(post.id, user.id)
		if (error) {
			queryClient.setQueryData(likedKey, isLiked)
			toast({ title: "Error", description: "Failed to update like", variant: "destructive" })
		}
		void refetch()
	}

	if (isLoading) return <PostDetailContentSkeleton />

	const backLink = (
		<Button variant="ghost" size="sm" asChild className="w-fit gap-1.5 px-2 text-muted-foreground hover:text-foreground">
			<Link to="/feed">
				<ArrowLeft className="h-4 w-4" aria-hidden />
				Back to feed
			</Link>
		</Button>
	)

	if (isError || !post) {
		return (
			<div className="core-vertical-grid">
				{backLink}
				<Card>
					<CardContent className="flex flex-col items-center gap-3 p-8 text-center">
						<FileQuestion className="h-10 w-10 text-muted-foreground" aria-hidden />
						<h1 className="text-lg font-semibold">{isError ? "Couldn't load this post" : "This post is no longer available"}</h1>
						<p className="max-w-sm text-sm text-muted-foreground">
							{isError ? "Check your connection and try again." : "It may have been deleted by its author."}
						</p>
						{isError && (
							<Button variant="outline" size="sm" onClick={() => refetch()}>
								Try again
							</Button>
						)}
					</CardContent>
				</Card>
			</div>
		)
	}

	return (
		<div className="core-vertical-grid">
			{backLink}
			<PostCard
				post={post as any}
				isLiked={isLiked}
				onLike={handleLike}
				onComment={() => openComments(post.id)}
				onShare={() => void refetch()}
				onRepost={() => setRepostOpen(true)}
				onPostUpdated={() => void refetch()}
				onPostDeleted={() => navigate("/feed")}
				dataSaver={dataSaverMode}
				priority
			/>
			{repostOpen && (
				<RepostDialog
					isOpen={repostOpen}
					onClose={() => setRepostOpen(false)}
					post={post}
					onRepost={() => void refetch()}
				/>
			)}
		</div>
	)
}

export default PostDetailView
