"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import PostCard from "./PostCard";
import { getFeed, trackPostViews } from "./actions";
import type { FeedPostDTO } from "./actions";
import type { FeedMode, FeedPostType } from "@/lib/feed-algorithm";

interface FeedListClientProps {
  initialPosts: FeedPostDTO[];
  nextCursor: string | null;
  tag?: string;
  initialMode?: FeedMode;
}

const MODE_TABS: { value: FeedMode; label: string; icon: string; desc: string }[] = [
  { value: "for_you", label: "For You", icon: "auto_awesome", desc: "LinkedIn & Instagram smart ranking" },
  { value: "following", label: "Network", icon: "group", desc: "Friends, tutors & study groups" },
  { value: "recent", label: "Recent", icon: "schedule", desc: "Latest posts first" },
  { value: "saved", label: "Saved", icon: "bookmark", desc: "Your bookmarked posts" },
];

const TYPE_CHIPS: { value: FeedPostType | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "achievement", label: "Achievements" },
  { value: "resource", label: "Resources" },
  { value: "question", label: "Questions" },
  { value: "milestone", label: "Milestones" },
  { value: "general", label: "Updates" },
];

export default function FeedListClient({
  initialPosts,
  nextCursor,
  tag,
  initialMode = "for_you",
}: FeedListClientProps) {
  const [posts, setPosts] = useState<FeedPostDTO[]>(initialPosts);
  const [cursor, setCursor] = useState<string | null>(nextCursor);
  const [mode, setMode] = useState<FeedMode>(initialMode);
  const [postType, setPostType] = useState<FeedPostType | "all">("all");
  const [isLoading, setIsLoading] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [hasMore, setHasMore] = useState(Boolean(nextCursor));
  const observerRef = useRef<HTMLDivElement>(null);
  const viewedQueueRef = useRef<Set<string>>(new Set());
  const alreadyTrackedRef = useRef<Set<string>>(new Set());

  // Sync when server refreshes (e.g. after creating a post)
  useEffect(() => {
    if (mode === initialMode && postType === "all") {
      setPosts(initialPosts);
      setCursor(nextCursor);
      setHasMore(Boolean(nextCursor));
    }
  }, [initialPosts, nextCursor, initialMode, mode, postType]);

  const fetchFeedPage = useCallback(
    async (
      targetMode: FeedMode,
      targetType: FeedPostType | "all",
      targetCursor?: string | null
    ) => {
      try {
        const result = await getFeed(
          targetCursor || undefined,
          20,
          tag,
          { mode: targetMode, postType: targetType === "all" ? undefined : targetType }
        );
        return result;
      } catch (error) {
        console.error("Error fetching feed:", error);
        throw error;
      }
    },
    [tag]
  );

  const handleModeOrTypeChange = async (
    nextMode: FeedMode,
    nextType: FeedPostType | "all"
  ) => {
    setMode(nextMode);
    setPostType(nextType);
    setIsSwitching(true);
    try {
      const result = await fetchFeedPage(nextMode, nextType, null);
      setPosts(result.posts || []);
      setCursor(result.nextCursor || null);
      setHasMore(Boolean(result.hasMore));
    } catch (error) {
      console.error("Error switching feed view:", error);
    } finally {
      setIsSwitching(false);
    }
  };

  // Batch flush viewed impressions every 3 seconds
  useEffect(() => {
    const flushViews = async () => {
      if (viewedQueueRef.current.size === 0) return;
      const batch = Array.from(viewedQueueRef.current);
      viewedQueueRef.current.clear();
      try {
        await trackPostViews(batch);
      } catch {
        // non-fatal
      }
    };

    const interval = setInterval(flushViews, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleVisibleImpression = useCallback((postId: string) => {
    if (alreadyTrackedRef.current.has(postId)) return;
    alreadyTrackedRef.current.add(postId);
    viewedQueueRef.current.add(postId);
  }, []);

  const loadMore = useCallback(async () => {
    if (isLoading || !cursor || !hasMore) return;

    setIsLoading(true);
    try {
      const result = await fetchFeedPage(mode, postType, cursor);
      if (result.posts && Array.isArray(result.posts)) {
        setPosts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          const uniqueNew = result.posts.filter((p: FeedPostDTO) => !seen.has(p.id));
          return [...prev, ...uniqueNew];
        });
      }
      setCursor(result.nextCursor || null);
      setHasMore(Boolean(result.hasMore));
    } catch (error) {
      console.error("Error loading more posts:", error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, cursor, hasMore, fetchFeedPage, mode, postType]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const el = observerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  const handlePostDeleted = (postId: string) => {
    setPosts((prev) => prev.filter((post) => post.id !== postId));
  };

  const handleLikeToggle = (postId: string, newCount: number, liked: boolean) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, likeCount: newCount, likedByMe: liked } : post
      )
    );
  };

  const handleBookmarkToggle = (postId: string, newCount: number, bookmarked: boolean) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, bookmarkCount: newCount, bookmarkedByMe: bookmarked }
          : post
      )
    );
  };

  const handleCommentCountChange = (postId: string, newCount: number) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, commentCount: newCount } : post
      )
    );
  };

  const handleRepostSuccess = (originalPostId: string, newCount: number) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === originalPostId ? { ...post, repostCount: newCount } : post
      )
    );
    // Refresh top of feed to show the user's new repost
    handleModeOrTypeChange(mode, postType);
  };

  return (
    <div className="space-y-4">
      {/* Feed Mode Tabs (LinkedIn + Instagram) */}
      <div className="rounded-[20px] bg-surface p-3 shadow-clay-surface border-4 border-surface/50 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MODE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => handleModeOrTypeChange(tab.value, postType)}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-label-sm font-bold text-xs md:text-sm transition-all ${
                mode === tab.value
                  ? "bg-tertiary text-text-primary shadow-clay-surface"
                  : "bg-surface-border text-text-muted hover:text-text-primary hover:bg-tertiary/10"
              }`}
              title={tab.desc}
            >
              <span className="material-symbols-outlined text-[16px]">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Post Type Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-surface-border">
          <span className="text-xs font-semibold text-text-muted mr-1">Filter:</span>
          {TYPE_CHIPS.map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => handleModeOrTypeChange(mode, chip.value)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                postType === chip.value
                  ? "bg-primary text-text-primary shadow-sm"
                  : "bg-background text-text-muted hover:text-text-primary"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State on Tab Switch */}
      {isSwitching ? (
        <div className="rounded-[20px] bg-surface p-10 text-center shadow-clay-surface border-4 border-surface/50">
          <span className="material-symbols-outlined text-tertiary text-[32px] animate-spin">
            refresh
          </span>
          <p className="font-body-md text-text-muted mt-2">Personalizing your feed...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-[20px] bg-surface p-8 text-center shadow-clay-surface border-4 border-surface/50">
          <p className="font-headline-md text-text-primary font-bold mb-1">
            {mode === "saved"
              ? "No saved posts yet"
              : mode === "following"
              ? "No posts from your network yet"
              : "No matching posts found"}
          </p>
          <p className="font-body-sm text-text-muted">
            {mode === "saved"
              ? "Tap the bookmark icon on any post to save it for later."
              : "Try switching to For You or clearing your filter."}
          </p>
        </div>
      ) : (
        <div>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onDeleted={handlePostDeleted}
              onLikeToggle={handleLikeToggle}
              onBookmarkToggle={handleBookmarkToggle}
              onCommentCountChange={handleCommentCountChange}
              onRepostSuccess={handleRepostSuccess}
              onVisibleImpression={handleVisibleImpression}
            />
          ))}
        </div>
      )}

      {isLoading && (
        <div className="text-center py-6">
          <span className="material-symbols-outlined text-tertiary text-[32px] animate-spin">
            refresh
          </span>
          <p className="font-body-md text-text-muted mt-2">Loading more posts...</p>
        </div>
      )}

      {hasMore && <div ref={observerRef} className="h-4" />}

      {!hasMore && posts.length > 0 && !isSwitching && (
        <div className="text-center py-6">
          <p className="font-body-md text-text-muted">You&apos;re all caught up!</p>
        </div>
      )}
    </div>
  );
}
