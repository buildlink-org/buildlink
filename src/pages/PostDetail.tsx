import Index from "./Index"
import PostDetailView from "@/components/posts/PostDetailView"

/** A single post, opened from a notification or a shared link */
const PostDetail: React.FC = () => (
	<Index
		customContent={<PostDetailView />}
		showNavigation={true}
		showFilters={false}
		initialTab="postDetail"
		isPublicProfile={true}
	/>
)

export default PostDetail
