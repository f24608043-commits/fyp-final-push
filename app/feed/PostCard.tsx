"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { subscribeToPostEngagement } from "@/lib/realtime";
import type { FeedPostDTO } from "./actions";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRelativeTime(dateInput: Date | string): string {
  const date = new Date(dateInput);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}

interface CommentItem {
  id: string;
  body: string;
  parentCommentId: string | null;
  createdAt: string | Date;
  author: {
    id: string;
    displayName: string | null;
    avatarUrl: string | null;
    role?: string;
  };
}

interface PostCardProps {
  post: FeedPostDTO;
  onDeleted: (postId: string) => void;
  onLikeToggle: (postId: string, newCount: number, liked: boolean) => void;
  onBookmarkToggle: (postId: string, newCount: number, bookmarked: boolean) => void;
  onCommentCountChange: (postId: string, newCount: number) => void;
  onRepostSuccess?: (originalPostId: string, newCount: number) => void;
  onVisibleImpression?: (postId: string) => void;
}

export default function PostCard({
  post,
  onDeleted,
  onLikeToggle,
  onBookmarkToggle,
  onCommentCountChange,
  onRepostSuccess,
  onVisibleImpression,
}: PostCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [showComments, setShowComments] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [currentUser, setCurrentUser] = useState<{ id: string } | null>(null);
  const [isLiked, setIsLiked] = useState(post.likedByMe);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [isBookmarked, setIsBookmarked] = useState(post.bookmarkedByMe);
  const [bookmarkCount, setBookmarkCount] = useState(post.bookmarkCount);
  const [repostCount, setRepostCount] = useState(post.repostCount);
  const [showRepostBox, setShowRepostBox] = useState(false);
  const [repostCommentary, setRepostCommentary] = useState("");
  const [isReposting, setIsReposting] = useState(false);
  const [showScoreDetails, setShowScoreDetails] = useState(false);

  useEffect(() => {
    setIsLiked(post.likedByMe);
    setLikeCount(post.likeCount);
    setIsBookmarked(post.bookmarkedByMe);
    setBookmarkCount(post.bookmarkCount);
    setRepostCount(post.repostCount);
  }, [
    post.likedByMe,
    post.likeCount,
    post.bookmarkedByMe,
    post.bookmarkCount,
    post.repostCount,
  ]);

  const loadComments = useCallback(async () => {
    try {
      const formData = new FormData();
      formData.append("postId", post.id);
      formData.append("action", "getPostComments");
      const response = await fetch("/feed/actions", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      setComments(result.comments || []);
    } catch (error) {
      console.error("Error loading comments:", error);
    }
  }, [post.id]);

  useEffect(() => {
    const getCurrentUser = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setCurrentUser(user);
    };
    getCurrentUser();
  }, []);

  // Track impression when card stays visible for >= 700ms (Instagram/LinkedIn view signal)
  useEffect(() => {
    if (!onVisibleImpression || !cardRef.current) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          timer = setTimeout(() => {
            onVisibleImpression(post.id);
          }, 700);
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(cardRef.current);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [post.id, onVisibleImpression]);

  // Subscribe to real-time likes and comments
  useEffect(() => {
    const unsubscribe = subscribeToPostEngagement(
      post.id,
      async (like) => {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const isLikedByMe = like.user_id === user.id;
        setLikeCount((prevCount) => {
          const nextCount =
            like.eventType === "INSERT" ? prevCount + 1 : Math.max(0, prevCount - 1);
          onLikeToggle(post.id, nextCount, isLikedByMe);
          return nextCount;
        });
        if (isLikedByMe) {
          setIsLiked(like.eventType === "INSERT");
        }
      },
      async (comment) => {
        if (comment) {
          if (showComments) {
            await loadComments();
          }
          if (comment.eventType === "INSERT") {
            onCommentCountChange(post.id, post.commentCount + 1);
          }
        }
      }
    );

    return () => {
      unsubscribe();
    };
  }, [post.id, post.commentCount, showComments, loadComments, onLikeToggle, onCommentCountChange]);

  const handleLike = async () => {
    const nextLiked = !isLiked;
    const nextCount = nextLiked ? likeCount + 1 : Math.max(0, likeCount - 1);
    setIsLiked(nextLiked);
    setLikeCount(nextCount);
    onLikeToggle(post.id, nextCount, nextLiked);

    try {
      const formData = new FormData();
      formData.append("postId", post.id);
      formData.append("action", "toggleLike");
      const response = await fetch("/feed/actions", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      if (result && typeof result.count === "number") {
        setIsLiked(result.liked);
        setLikeCount(result.count);
        onLikeToggle(post.id, result.count, result.liked);
      }
    } catch (error) {
      console.error("Error toggling like:", error);
      setIsLiked(!nextLiked);
      setLikeCount(likeCount);
      onLikeToggle(post.id, likeCount, !nextLiked);
    }
  };

  const handleBookmark = async () => {
    const nextSaved = !isBookmarked;
    const nextCount = nextSaved ? bookmarkCount + 1 : Math.max(0, bookmarkCount - 1);
    setIsBookmarked(nextSaved);
    setBookmarkCount(nextCount);
    onBookmarkToggle(post.id, nextCount, nextSaved);

    try {
      const formData = new FormData();
      formData.append("postId", post.id);
      formData.append("action", "toggleBookmark");
      const response = await fetch("/feed/actions", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      if (result && typeof result.count === "number") {
        setIsBookmarked(result.bookmarked);
        setBookmarkCount(result.count);
        onBookmarkToggle(post.id, result.count, result.bookmarked);
      }
    } catch (error) {
      console.error("Error toggling bookmark:", error);
      setIsBookmarked(!nextSaved);
      setBookmarkCount(bookmarkCount);
      onBookmarkToggle(post.id, bookmarkCount, !nextSaved);
    }
  };

  const handleRepost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReposting) return;
    setIsReposting(true);
    try {
      const formData = new FormData();
      formData.append("postId", post.id);
      formData.append("commentary", repostCommentary);
      formData.append("action", "repostPost");
      const response = await fetch("/feed/actions", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to repost");
      const updatedCount = typeof result.repostCount === "number" ? result.repostCount : repostCount + 1;
      setRepostCount(updatedCount);
      setRepostCommentary("");
      setShowRepostBox(false);
      onRepostSuccess?.(post.id, updatedCount);
    } catch (error: any) {
      alert(error.message || "Failed to repost");
    } finally {
      setIsReposting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this post?")) return;

    setIsDeleting(true);
    try {
      const formData = new FormData();
      formData.append("postId", post.id);
      formData.append("action", "deletePost");
      await fetch("/feed/actions", {
        method: "POST",
        body: formData,
      });
      onDeleted(post.id);
    } catch (error: any) {
      console.error("Error deleting post:", error);
      alert(error.message || "Failed to delete post");
      setIsDeleting(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent, parentId?: string) => {
    e.preventDefault();
    const text = parentId ? replyBody : commentBody;
    if (!text.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      const formData = new FormData();
      formData.append("postId", post.id);
      formData.append("body", text);
      if (parentId) formData.append("parentCommentId", parentId);
      formData.append("action", "addComment");
      await fetch("/feed/actions", {
        method: "POST",
        body: formData,
      });
      if (parentId) {
        setReplyBody("");
        setReplyingToId(null);
      } else {
        setCommentBody("");
      }
      onCommentCountChange(post.id, post.commentCount + 1);
      await loadComments();
    } catch (error: any) {
      console.error("Error adding comment:", error);
      alert(error.message || "Failed to add comment");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const formData = new FormData();
      formData.append("commentId", commentId);
      formData.append("action", "deleteComment");
      const res = await fetch("/feed/actions", { method: "POST", body: formData });
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        onCommentCountChange(post.id, Math.max(0, post.commentCount - 1));
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
    }
  };

  const toggleComments = async () => {
    const nextState = !showComments;
    setShowComments(nextState);
    if (nextState && comments.length === 0) {
      await loadComments();
    }
  };

  const formatBody = (body: string) => {
    const safeBody = escapeHtml(body);
    const hashtagRegex = /#(\w+)/g;
    return safeBody.replace(
      hashtagRegex,
      '<a href="/feed/tag/$1" class="text-tertiary hover:underline font-semibold">#$1</a>'
    );
  };

  const getPostTypeIcon = () => {
    switch (post.postType) {
      case "achievement":
        return "emoji_events";
      case "resource":
        return "library_books";
      case "milestone":
        return "flag";
      case "question":
        return "help";
      default:
        return "edit_note";
    }
  };

  const getPostTypeColor = () => {
    switch (post.postType) {
      case "achievement":
        return "bg-tertiary/10 text-tertiary border-tertiary/30";
      case "resource":
        return "bg-primary/10 text-primary border-primary/30";
      case "milestone":
        return "bg-success/10 text-success border-success/30";
      case "question":
        return "bg-secondary/10 text-secondary border-secondary/30";
      default:
        return "bg-surface-border text-text-muted border-surface-border";
    }
  };

  const getRoleBadgeStyle = (role: string) => {
    if (role === "tutor") return "bg-secondary/15 text-secondary border-secondary/30";
    if (role === "admin") return "bg-tertiary/15 text-tertiary border-tertiary/30";
    return "bg-primary/10 text-primary-dark border-primary/25";
  };

  const isOwnPost = currentUser?.id === post.authorId;
  const topLevelComments = comments.filter((c) => !c.parentCommentId);
  const repliesByParent = new Map<string, CommentItem[]>();
  for (const c of comments) {
    if (c.parentCommentId) {
      if (!repliesByParent.has(c.parentCommentId)) repliesByParent.set(c.parentCommentId, []);
      repliesByParent.get(c.parentCommentId)!.push(c);
    }
  }

  return (
    <div
      ref={cardRef}
      data-testid="post-card"
      className="relative rounded-[20px] md:rounded-[24px] bg-surface p-4 md:p-6 shadow-clay-surface border-4 border-surface/50 mb-4 md:mb-6 overflow-hidden"
    >
      {/* Algorithmic Reason Banner */}
      {post.ranking?.rankReason && (
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-surface-border">
          <div className="flex items-center gap-1.5 text-xs text-text-muted font-semibold">
            <span className="material-symbols-outlined text-[15px] text-tertiary">auto_awesome</span>
            <span>{post.ranking.rankReason}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowScoreDetails((s) => !s)}
            className="text-[11px] font-semibold text-tertiary hover:underline inline-flex items-center gap-1"
            title="View LinkedIn + Instagram ranking score breakdown"
          >
            <span>Score {post.ranking.totalScore}</span>
            <span className="material-symbols-outlined text-[14px]">
              {showScoreDetails ? "expand_less" : "info"}
            </span>
          </button>
        </div>
      )}

      {/* Expandable Algorithm Breakdown */}
      {showScoreDetails && post.ranking && (
        <div className="mb-3 rounded-xl bg-background/80 border border-surface-border p-3 text-xs text-text-muted">
          <p className="font-bold text-text-primary mb-1.5">
            Ranking Breakdown (LinkedIn + Instagram Hybrid)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div>Relationship (26%): {(post.ranking.relationship * 100).toFixed(0)}%</div>
            <div>Engagement (24%): {(post.ranking.engagement * 100).toFixed(0)}%</div>
            <div>Freshness (22%): {(post.ranking.freshness * 100).toFixed(0)}%</div>
            <div>Relevance (13%): {(post.ranking.relevance * 100).toFixed(0)}%</div>
            <div>Authority (8%): {(post.ranking.authority * 100).toFixed(0)}%</div>
            <div>Quality (7%): {(post.ranking.quality * 100).toFixed(0)}%</div>
          </div>
          <p className="mt-1.5 text-[11px]">
            Tier: <span className="font-semibold text-text-primary">{post.ranking.relationshipTier}</span> •
            Seen factor: {post.ranking.seenMultiplier}x • Diversity factor: {post.ranking.diversityMultiplier}x
          </p>
        </div>
      )}

      {/* Post Header */}
      <div className="flex items-start justify-between mb-3 md:mb-4">
        <div className="flex items-center gap-2 md:gap-3">
          <Link href={`/profile/${post.author.id || post.authorId}`} className="shrink-0">
            {post.author.avatarUrl ? (
              <div className="relative">
                <div className="absolute inset-0 rounded-full border-2 border-surface/30"></div>
                <Image
                  src={post.author.avatarUrl}
                  alt={post.author.displayName || "User"}
                  width={48}
                  height={48}
                  className="rounded-full object-cover relative w-10 h-10 md:w-12 md:h-12"
                />
              </div>
            ) : (
              <div className="relative w-10 h-10 md:w-12 md:h-12 rounded-full bg-tertiary/15 flex items-center justify-center border-2 border-tertiary/30 font-bold text-tertiary text-base md:text-lg">
                {(post.author.displayName || "L").charAt(0).toUpperCase()}
              </div>
            )}
          </Link>
          <div>
            <div className="flex items-center gap-1.5 md:gap-2 flex-wrap">
              <Link
                href={`/profile/${post.author.id || post.authorId}`}
                className="font-label-md font-bold text-text-primary hover:text-tertiary transition-colors text-sm md:text-base"
              >
                {post.author.displayName || "Anonymous"}
              </Link>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] md:text-xs font-bold border capitalize ${getRoleBadgeStyle(
                  post.author.role
                )}`}
              >
                {post.author.role}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full font-label-xs font-semibold border-2 shadow-clay-surface ${getPostTypeColor()} text-[10px] md:text-xs`}
              >
                <span className="material-symbols-outlined text-[12px] md:text-[14px] align-middle mr-1">
                  {getPostTypeIcon()}
                </span>
                {post.postType}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap font-body-sm text-text-muted text-xs md:text-sm">
              <span title={new Date(post.createdAt).toLocaleString()}>
                {formatRelativeTime(post.createdAt)}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-0.5">
                <span className="material-symbols-outlined text-[13px]">
                  {post.visibility === "connections"
                    ? "group"
                    : post.visibility === "group"
                    ? "school"
                    : "public"}
                </span>
                {post.visibility === "connections"
                  ? "Friends"
                  : post.visibility === "group"
                  ? "Group"
                  : "Public"}
              </span>
              {post.author.xp > 0 && (
                <>
                  <span>•</span>
                  <span className="text-xs font-semibold text-primary-dark">
                    ⚡ {post.author.xp.toLocaleString()} XP
                  </span>
                </>
              )}
              {post.author.streakCount > 0 && (
                <span className="text-xs font-semibold text-secondary">
                  🔥 {post.author.streakCount}d
                </span>
              )}
            </div>
          </div>
        </div>
        {isOwnPost && (
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="p-1.5 md:p-2 rounded-full bg-error/10 text-error hover:bg-error/20 transition-all disabled:opacity-50 border-2 border-error/20"
            title="Delete post"
          >
            {isDeleting ? (
              <span className="material-symbols-outlined text-[18px] md:text-[20px] animate-spin">
                refresh
              </span>
            ) : (
              <span className="material-symbols-outlined text-[18px] md:text-[20px]">delete</span>
            )}
          </button>
        )}
      </div>

      {/* Post Body */}
      <div
        className="font-body-md text-text-primary mb-3 md:mb-4 whitespace-pre-wrap leading-relaxed text-sm md:text-base"
        dangerouslySetInnerHTML={{ __html: formatBody(post.body) }}
      />

      {/* Embedded Reposted Post */}
      {post.repostOf && (
        <div className="mb-3 md:mb-4 rounded-2xl border-2 border-surface-border bg-background/60 p-3 md:p-4">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="material-symbols-outlined text-[16px] text-tertiary">repeat</span>
            <span className="text-xs font-bold text-text-primary">
              {post.repostOf.author.displayName || "Learner"}
            </span>
            <span className="text-[11px] text-text-muted capitalize">
              • {post.repostOf.postType} • {formatRelativeTime(post.repostOf.createdAt)}
            </span>
          </div>
          <p className="text-xs md:text-sm text-text-primary whitespace-pre-wrap leading-relaxed">
            {post.repostOf.body}
          </p>
        </div>
      )}

      {/* Media */}
      {post.mediaUrls && post.mediaUrls.length > 0 && (
        <div className="mb-3 md:mb-4 space-y-2">
          {post.mediaUrls.map((url, idx) => (
            <div
              key={idx}
              className="rounded-xl overflow-hidden border-2 border-surface/30 shadow-clay-surface"
            >
              {url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                <Image
                  src={url}
                  alt={`Post media ${idx + 1}`}
                  width={800}
                  height={400}
                  className="w-full object-cover"
                />
              ) : (
                <video controls className="w-full">
                  <source src={url} />
                  Your browser does not support video.
                </video>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Engagement Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 md:pt-4 border-t-2 border-surface/50">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleLike}
            data-testid="like-button"
            className={`inline-flex items-center gap-1.5 md:gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full font-label-sm font-semibold transition-all shadow-clay-surface text-xs md:text-sm ${
              isLiked
                ? "bg-tertiary text-text-primary border-2 border-surface/30"
                : "bg-surface-border text-text-muted border-2 border-surface-border hover:border-tertiary/50 hover:bg-tertiary/10"
            }`}
          >
            <span
              className="material-symbols-outlined text-[16px] md:text-[18px]"
              style={{ fontVariationSettings: isLiked ? "FILL 1" : "FILL 0" }}
            >
              {isLiked ? "favorite" : "favorite_border"}
            </span>
            {likeCount}
          </button>

          <button
            onClick={toggleComments}
            className="inline-flex items-center gap-1.5 md:gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-surface-border text-text-muted font-label-sm font-semibold border-2 border-surface-border hover:border-tertiary/50 hover:bg-tertiary/10 transition-all shadow-clay-surface text-xs md:text-sm"
          >
            <span className="material-symbols-outlined text-[16px] md:text-[18px]">chat_bubble</span>
            {post.commentCount}
          </button>

          <button
            onClick={() => setShowRepostBox((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-surface-border text-text-muted font-label-sm font-semibold border-2 border-surface-border hover:border-primary/50 hover:bg-primary/10 transition-all shadow-clay-surface text-xs md:text-sm"
            title="Repost to your feed"
          >
            <span className="material-symbols-outlined text-[16px] md:text-[18px]">repeat</span>
            {repostCount}
          </button>

          <button
            onClick={handleBookmark}
            data-testid="bookmark-button"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 md:px-4 md:py-2 rounded-full font-label-sm font-semibold transition-all shadow-clay-surface text-xs md:text-sm ${
              isBookmarked
                ? "bg-secondary/20 text-secondary border-2 border-secondary/40"
                : "bg-surface-border text-text-muted border-2 border-surface-border hover:border-secondary/50 hover:bg-secondary/10"
            }`}
            title={isBookmarked ? "Remove from saved" : "Save post"}
          >
            <span
              className="material-symbols-outlined text-[16px] md:text-[18px]"
              style={{ fontVariationSettings: isBookmarked ? "FILL 1" : "FILL 0" }}
            >
              {isBookmarked ? "bookmark" : "bookmark_border"}
            </span>
            {bookmarkCount}
          </button>
        </div>

        <span className="text-xs text-text-muted inline-flex items-center gap-1">
          <span className="material-symbols-outlined text-[15px]">visibility</span>
          {post.viewCount}
        </span>
      </div>

      {/* Inline Repost Box */}
      {showRepostBox && (
        <form
          onSubmit={handleRepost}
          className="mt-3 p-3 rounded-xl bg-background/80 border border-surface-border space-y-2"
        >
          <input
            type="text"
            value={repostCommentary}
            onChange={(e) => setRepostCommentary(e.target.value)}
            placeholder="Add your thoughts before reposting (optional)..."
            maxLength={500}
            className="w-full rounded-xl border-2 border-surface/50 px-3 py-2 text-xs md:text-sm bg-surface text-text-primary focus:border-primary focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRepostBox(false)}
              className="px-3 py-1 rounded-full text-xs font-semibold text-text-muted hover:text-text-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isReposting}
              className="px-4 py-1.5 rounded-full bg-primary text-text-primary text-xs font-bold shadow-clay-surface disabled:opacity-50"
            >
              {isReposting ? "Sharing..." : "Share Repost"}
            </button>
          </div>
        </form>
      )}

      {/* Comments Section */}
      {showComments && (
        <div className="mt-4 pt-4 border-t-2 border-surface/50">
          {/* Comment Form */}
          <form onSubmit={(e) => handleSubmitComment(e)} className="mb-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Write a comment..."
                maxLength={1000}
                className="flex-1 rounded-xl border-2 border-surface/50 px-3 py-2 md:px-4 md:py-2 font-body-md text-text-primary focus:border-tertiary focus:outline-none focus:ring-2 focus:ring-tertiary/20 transition-all bg-surface text-sm md:text-base"
              />
              <button
                type="submit"
                disabled={!commentBody.trim() || isSubmittingComment}
                className="px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-tertiary text-text-primary font-label-sm font-bold shadow-clay-surface border-2 border-surface/30 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-tertiary/90 transition-all text-sm md:text-base"
              >
                {isSubmittingComment ? "..." : "Post"}
              </button>
            </div>
          </form>

          {/* Threaded Comments List */}
          {topLevelComments.length > 0 ? (
            <div className="space-y-3">
              {topLevelComments.map((comment) => {
                const replies = repliesByParent.get(comment.id) || [];
                return (
                  <div key={comment.id} className="space-y-2">
                    <div className="flex gap-2 md:gap-3">
                      {comment.author?.avatarUrl ? (
                        <Image
                          src={comment.author.avatarUrl}
                          alt={comment.author.displayName || "User"}
                          width={32}
                          height={32}
                          className="rounded-full object-cover w-8 h-8 shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-tertiary/15 flex items-center justify-center shrink-0 text-xs font-bold text-tertiary border border-tertiary/25">
                          {(comment.author?.displayName || "U").charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 bg-background/70 rounded-xl px-3 py-2 border border-surface-border">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-label-sm font-bold text-text-primary text-xs md:text-sm">
                              {comment.author?.displayName || "User"}
                            </span>
                            <span className="text-[11px] text-text-muted">
                              {formatRelativeTime(comment.createdAt)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setReplyingToId(replyingToId === comment.id ? null : comment.id)
                              }
                              className="text-[11px] font-semibold text-tertiary hover:underline"
                            >
                              Reply
                            </button>
                            {currentUser?.id === comment.author?.id && (
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(comment.id)}
                                className="text-[11px] font-semibold text-error hover:underline"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs md:text-sm text-text-primary">{comment.body}</p>
                      </div>
                    </div>

                    {/* Replies */}
                    {replies.length > 0 && (
                      <div className="ml-8 md:ml-10 space-y-2 pl-3 border-l-2 border-tertiary/20">
                        {replies.map((reply) => (
                          <div key={reply.id} className="flex gap-2">
                            <div className="w-6 h-6 rounded-full bg-primary/15 flex items-center justify-center shrink-0 text-[11px] font-bold text-primary-dark">
                              {(reply.author?.displayName || "U").charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 bg-background/50 rounded-xl px-3 py-1.5 border border-surface-border">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-text-primary text-xs">
                                  {reply.author?.displayName || "User"}
                                </span>
                                <span className="text-[10px] text-text-muted">
                                  {formatRelativeTime(reply.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-text-primary">{reply.body}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Reply Form */}
                    {replyingToId === comment.id && (
                      <form
                        onSubmit={(e) => handleSubmitComment(e, comment.id)}
                        className="ml-8 md:ml-10 flex gap-2"
                      >
                        <input
                          type="text"
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          placeholder={`Reply to ${comment.author?.displayName || "User"}...`}
                          maxLength={1000}
                          className="flex-1 rounded-xl border border-surface-border px-3 py-1.5 text-xs bg-surface text-text-primary focus:border-tertiary focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!replyBody.trim() || isSubmittingComment}
                          className="px-3 py-1.5 rounded-full bg-tertiary text-text-primary text-xs font-bold disabled:opacity-50"
                        >
                          Reply
                        </button>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs md:text-sm text-text-muted text-center py-2">
              No comments yet. Start the conversation!
            </p>
          )}
        </div>
      )}
    </div>
  );
}
