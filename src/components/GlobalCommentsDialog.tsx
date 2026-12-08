import React, { Suspense, lazy } from "react"
import { useCommentsStore } from "@/stores/commentsStore"

// Mounted on every page but only needed once someone opens comments, so keep
// it (and the emoji picker / comment UI it pulls in) out of the main bundle
const CommentsDialog = lazy(() => import("@/components/CommentsDialog"))

const GlobalCommentsDialog: React.FC = () => {
	const isOpen = useCommentsStore((state) => state.isOpen)
	const postId = useCommentsStore((state) => state.postId)
	const closeComments = useCommentsStore((state) => state.closeComments)

	if (!isOpen || !postId) return null

	return (
		<Suspense fallback={null}>
			<CommentsDialog
				isOpen={isOpen}
				onClose={closeComments}
				postId={postId}
			/>
		</Suspense>
	)
}

export default GlobalCommentsDialog
