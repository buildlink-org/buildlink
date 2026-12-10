
import { useId } from "react";
import { Card, CardContent } from "../ui/card";
import ReadMoreText from "@/components/ReadMore";
import { MessageSquare, Edit, Heart, Share2, FileText } from "lucide-react";
import { parsePostImages } from "@/lib/uploadUtils";
import { getFilenameFromUrl } from "@/lib/utils";

interface ProfileActivityProps {
  userPosts: any[];
  noCard?: boolean;
  userType?: string;
  publicProfile?: boolean;
  /**
   * How many posts to show, newest first. When set, the list starts with the
   * latest post and a button reveals earlier ones, keeping the section about the
   * size of the Bio tab it switches with.
   */
  visibleCount?: number;
  onVisibleCountChange?: (count: number) => void;
}

/** Earlier posts revealed per "Show previous posts" click */
export const ACTIVITY_PAGE_SIZE = 5;

const ProfileActivity = ({ userPosts, noCard = false, userType, publicProfile = true, visibleCount, onVisibleCountChange }: ProfileActivityProps) => {
  const listId = useId();
  const isPaged = visibleCount !== undefined;
  const sortedPosts = [...userPosts].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const shownPosts = isPaged ? sortedPosts.slice(0, visibleCount) : sortedPosts.slice(0, 5);
  const remaining = sortedPosts.length - shownPosts.length;

  const renderActivityItem = (post: any) => {
    const postImages = parsePostImages(post.image_url);

    return (
      <div key={post.id} className="border-b border-border pb-4 mb-4 last:border-b-0">
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-primary shrink-0 mt-0.5">
            <Edit className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-foreground mb-2 whitespace-pre-wrap break-words">
              <ReadMoreText text={post.content} maxLength={220} />
            </p>

            {/* Render Post Images */}
            {postImages.length > 0 && (
              <div className="mb-3 max-h-48 overflow-hidden rounded-lg border bg-muted/30">
                {postImages.length === 1 ? (
                  <div className="h-48">
                    <img
                      src={postImages[0]}
                      alt="Post media"
                      className="h-full w-full rounded-lg object-cover"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className={`grid h-48 grid-cols-2 gap-1.5 p-1 ${postImages.length > 2 ? "grid-rows-2" : "items-center"}`}>
                    {postImages.slice(0, 4).map((imgUrl: string, idx: number) => (
                      <div key={idx} className={`relative overflow-hidden rounded-md border ${postImages.length > 2 ? "min-h-0" : "aspect-video"}`}>
                        <img src={imgUrl} alt={`Post media ${idx + 1}`} className="h-full w-full object-cover" loading="lazy" />
                        {idx === 3 && postImages.length > 4 && (
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-sm font-bold">
                            +{postImages.length - 4} more
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Render PDF Document Attachment */}
            {post.document_url && (
              <div className="mb-3 flex items-center space-x-3 rounded-lg border bg-slate-50 dark:bg-slate-900/50 p-3 text-xs">
                <div className="flex h-9 w-9 items-center justify-center rounded bg-red-500/10 text-red-500 shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground truncate">
                    {post.document_name || getFilenameFromUrl(post.document_url) || "Attached PDF Document"}
                  </p>
                  <span className="text-[10px] text-muted-foreground uppercase">PDF Document</span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-muted-foreground">
                {new Date(post.created_at).toLocaleDateString()}
              </span>
              <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                <div className="flex items-center space-x-1">
                  <Heart className="h-3.5 w-3.5" />
                  <span>{post.likes_count || 0}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>{post.comments_count || 0}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{post.reposts_count || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const activityContent = (
    <div className="flex-1 flex flex-col">
      {publicProfile && (
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
          <span className="text-sm text-muted-foreground">
            {userPosts.length} {userPosts.length === 1 ? "post" : "posts"}
          </span>
        </div>
      )}
      <div className="flex-1">
        {userPosts.length > 0 ? (
          <div>
            <div id={listId} className="[&>div:last-child]:mb-0 [&>div:last-child]:pb-0">
              {shownPosts.map(renderActivityItem)}
            </div>

            {isPaged && (remaining > 0 || shownPosts.length > 1) && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-border pt-3">
                {remaining > 0 && (
                  <button
                    type="button"
                    aria-controls={listId}
                    onClick={() => onVisibleCountChange?.(shownPosts.length + ACTIVITY_PAGE_SIZE)}
                    className="rounded-sm text-sm font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {shownPosts.length === 1 ? "Show previous posts" : "Show more"} ({remaining})
                  </button>
                )}
                {shownPosts.length > 1 && (
                  <button
                    type="button"
                    aria-controls={listId}
                    onClick={() => onVisibleCountChange?.(1)}
                    className="rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    Show latest only
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">{userType === "company" ? "This company hasn’t shared posts yet" : "No posts yet"}</h3>
            {userType !== "company" && !(publicProfile && userType === "student") && <p className="text-muted-foreground">Start sharing your thoughts and experiences with the community</p>}
          </div>
        )}
      </div>
    </div>
  );

  if (noCard) {
    return activityContent;
  }

  return (
    <div className="w-full h-full flex flex-col">
      <Card className="border-0 shadow-sm h-full flex flex-col">
        <CardContent className="p-6 flex-1 flex flex-col">
          {activityContent}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileActivity;
