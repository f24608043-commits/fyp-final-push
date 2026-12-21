import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import PostComposer from "./PostComposer";
import FeedListClient from "./FeedListClient";
import Mascot from "@/components/Mascot";
import Link from "next/link";
import { db } from "@/db";
import { friendships, posts } from "@/db/schema";
import { eq, and, sql, or } from "drizzle-orm";
import { getFeed, getFeedInsights, type FeedResult } from "./actions";
import { sendFriendRequest } from "@/app/friends/actions";
import AddFriendButton from "@/app/friends/AddFriendButton";
import type { FeedMode } from "@/lib/feed-algorithm";

interface FeedPageProps {
  searchParams?: Promise<{ tag?: string; mode?: string }>;
}

export default async function FeedPage({ searchParams }: FeedPageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const currentTag = resolvedParams.tag?.trim();
  const modeParam = resolvedParams.mode;
  const initialMode: FeedMode =
    modeParam === "following" || modeParam === "recent" || modeParam === "saved"
      ? modeParam
      : "for_you";

  let totalFriends = 0;
  let totalPosts = 0;
  let feed: FeedResult = {
    posts: [],
    nextCursor: null,
    hasMore: false,
    mode: initialMode,
  };
  let insights: Awaited<ReturnType<typeof getFeedInsights>> = {
    trendingHashtags: [],
    suggestedConnections: [],
    savedCount: 0,
    topInterests: [],
  };

  try {
    const [friendCountResult, postCountResult, feedResult, insightsResult] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(friendships)
        .where(
          and(
            or(eq(friendships.requesterId, user.id), eq(friendships.addresseeId, user.id)),
            eq(friendships.status, "accepted")
          )
        )
        .catch(() => [{ count: 0 }]),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(posts)
        .where(and(eq(posts.authorId, user.id), eq(posts.isDeleted, false)))
        .catch(() => [{ count: 0 }]),
      getFeed(undefined, 20, currentTag, { mode: initialMode }).catch((err) => {
        console.error("[FEED] Error loading initial feed:", err);
        return { posts: [], nextCursor: null, hasMore: false, mode: initialMode };
      }),
      getFeedInsights().catch(() => ({
        trendingHashtags: [],
        suggestedConnections: [],
        savedCount: 0,
        topInterests: [],
      })),
    ]);

    totalFriends = Number(friendCountResult[0]?.count) || 0;
    totalPosts = Number(postCountResult[0]?.count) || 0;
    feed = feedResult;
    insights = insightsResult;
  } catch (error) {
    console.error("[FEED] Unexpected error initializing feed page:", error);
  }

  return (
    <div className="w-full px-4 py-4 md:px-6 md:py-6 bg-gradient-to-br from-background via-tertiary/10 to-tertiary/10 min-h-screen pb-24 md:pb-8">
      {/* Header with Mascot - Stitch Frame Style */}
      <div className="relative w-full bg-tertiary rounded-3xl p-1 shadow-clay-surface overflow-hidden mb-6">
        <div className="absolute inset-0 rounded-3xl border-4 border-dashed border-surface/40 pointer-events-none"></div>
        <div className="relative bg-surface/95 backdrop-blur-sm rounded-[24px] p-4 md:p-6 lg:p-8">
          <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-2 max-w-full lg:max-w-2xl">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-3 py-1 rounded-full bg-tertiary text-text-primary font-label-sm tracking-wider uppercase font-bold shadow-clay-surface border-2 border-surface/30 text-xs md:text-sm">
                  📱 Social Feed
                </span>
                <span className="text-text-muted font-label-sm text-xs md:text-sm">•</span>
                <span className="px-3 py-1 rounded-full bg-primary text-text-primary font-label-sm font-bold shadow-clay-surface border-2 border-surface/30 text-xs md:text-sm">
                  Smart Ranked
                </span>
                <Link
                  href="/feed/videos"
                  className="px-3 py-1 rounded-full bg-gradient-to-r from-secondary to-error text-text-primary font-label-sm font-bold shadow-clay-surface border-2 border-surface/30 text-xs md:text-sm hover:opacity-90 transition-opacity"
                >
                  🎬 Video Feed
                </Link>
                {currentTag && (
                  <span className="px-2 py-0.5 rounded-full bg-secondary/20 text-secondary font-label-sm font-bold border border-secondary/30 text-xs md:text-sm">
                    #{currentTag}
                  </span>
                )}
              </div>
              <h1 className="font-headline-xl text-text-primary tracking-tight leading-none text-xl md:text-2xl lg:text-3xl">
                {currentTag ? `Posts tagged #${currentTag}` : "Your Social Feed"}
              </h1>
              <p className="font-body-lg text-text-muted leading-relaxed text-sm md:text-base">
                {currentTag
                  ? `Showing community posts with #${currentTag}.`
                  : "Share updates, celebrate achievements, and connect with friends"}
              </p>
              {currentTag && (
                <div className="pt-1">
                  <Link
                    href="/feed"
                    className="inline-flex items-center gap-1 font-label-sm text-primary hover:underline font-bold"
                  >
                    ← Clear filter and show all posts
                  </Link>
                </div>
              )}
            </div>

            <div className="w-full lg:w-auto flex flex-col items-center justify-center gap-3 lg:flex-row lg:items-end lg:justify-end shrink-0">
              <div className="relative w-full max-w-xs bg-tertiary/10 p-3 rounded-[20px] shadow-clay-surface border-4 border-surface/50 text-center lg:text-left">
                <div className="flex items-center justify-center gap-2 mb-1 lg:justify-start">
                  <span
                    className="material-symbols-outlined text-tertiary text-[16px] md:text-[18px]"
                    style={{ fontVariationSettings: "FILL 1" }}
                  >
                    auto_awesome
                  </span>
                  <span className="font-label-sm uppercase tracking-wider text-tertiary font-bold text-xs md:text-sm">
                    LinkedIn + Instagram Logic
                  </span>
                </div>
                <p className="font-headline-md text-text-primary font-bold leading-snug text-sm md:text-base">
                  Ranked by relationship, engagement velocity, freshness &amp; interests
                </p>
              </div>
              <div className="relative w-20 h-20 md:w-28 md:h-28 lg:w-32 lg:h-32 shrink-0">
                <Mascot pose="celebrate" size={128} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Feed Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 md:mb-6">
        <div className="rounded-[20px] md:rounded-[24px] bg-secondary/10 p-4 md:p-5 shadow-clay-surface border-4 border-secondary/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-2xl md:text-3xl">📝</span>
            <span className="font-headline-xl text-secondary font-extrabold text-xl md:text-2xl">
              {totalPosts}
            </span>
          </div>
          <p className="font-label-md text-secondary font-semibold text-sm md:text-base">Your Posts</p>
          <p className="font-body-sm text-secondary mt-1 text-xs md:text-sm">Keep sharing!</p>
        </div>

        <div className="rounded-[20px] md:rounded-[24px] bg-tertiary/10 p-4 md:p-5 shadow-clay-surface border-4 border-tertiary/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-2xl md:text-3xl">👥</span>
            <span className="font-headline-xl text-tertiary font-extrabold text-xl md:text-2xl">
              {totalFriends}
            </span>
          </div>
          <p className="font-label-md text-tertiary font-semibold text-sm md:text-base">Friends</p>
          <Link href="/friends" className="font-body-sm text-primary mt-1 hover:underline text-xs md:text-sm">
            Find more →
          </Link>
        </div>

        <div className="rounded-[20px] md:rounded-[24px] bg-primary/10 p-4 md:p-5 shadow-clay-surface border-4 border-primary/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-2xl md:text-3xl">🔖</span>
            <span className="font-headline-xl text-success font-extrabold text-xl md:text-2xl">
              {insights.savedCount}
            </span>
          </div>
          <p className="font-label-md text-success font-semibold text-sm md:text-base">Saved Posts</p>
          <p className="font-body-sm text-primary mt-1 text-xs md:text-sm">
            {feed.posts.length} posts in feed
          </p>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          {/* Post Composer */}
          <PostComposer />

          {/* Feed */}
          {feed.posts.length === 0 ? (
            <div className="mt-4 md:mt-6 rounded-[20px] md:rounded-[24px] bg-surface p-6 md:p-12 text-center shadow-clay-surface border-4 border-surface/50">
              <div className="relative w-16 h-16 md:w-24 md:h-24 rounded-xl bg-surface-border flex items-center justify-center overflow-hidden shadow-clay-surface mx-auto mb-3 md:mb-4 border-4 border-surface/30">
                <Mascot pose="empty" size={64} />
              </div>
              <h2 className="font-headline-lg text-text-primary font-bold mb-2 text-lg md:text-xl">
                No posts yet
              </h2>
              <p className="font-body-md text-text-muted mb-4 text-sm md:text-base">
                Share something or follow a friend to see updates here!
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  href="/friends/add"
                  className="px-5 py-2.5 md:px-6 md:py-3 rounded-full bg-tertiary text-text-primary font-label-sm font-semibold shadow-clay-surface border-2 border-surface/30 hover:bg-tertiary/80 transition-all text-sm md:text-base"
                >
                  Add Friends
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-4 md:mt-6">
              <FeedListClient
                key={`${currentTag || "all"}-${initialMode}-${feed.posts[0]?.id || "feed-empty"}-${feed.posts.length}`}
                initialPosts={feed.posts}
                nextCursor={feed.nextCursor}
                tag={currentTag}
                initialMode={initialMode}
              />
            </div>
          )}
        </div>

        {/* Right Sidebar: Trending & Suggested Connections */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Trending Hashtags */}
          <div className="rounded-[20px] md:rounded-[24px] bg-surface p-5 shadow-clay-surface border-4 border-surface/50">
            <div className="flex items-center gap-2 mb-3">
              <span className="material-symbols-outlined text-secondary text-[20px]">trending_up</span>
              <h2 className="font-label-lg text-text-primary font-bold">Trending Topics</h2>
            </div>
            {insights.trendingHashtags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {insights.trendingHashtags.map((t) => (
                  <Link
                    key={t.tag}
                    href={`/feed/tag/${t.tag}`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
                      currentTag?.toLowerCase() === t.tag
                        ? "bg-tertiary text-text-primary border-tertiary"
                        : "bg-background text-text-primary border-surface-border hover:border-tertiary/50"
                    }`}
                  >
                    <span className="text-tertiary">#{t.tag}</span>
                    <span className="text-[11px] text-text-muted">{t.postCount}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-muted">Use #hashtags in your posts to start a trend.</p>
            )}
          </div>

          {/* Suggested Connections (LinkedIn "People You May Know") */}
          <div className="rounded-[20px] md:rounded-[24px] bg-surface p-5 shadow-clay-surface border-4 border-surface/50">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-tertiary text-[20px]">person_add</span>
                <h2 className="font-label-lg text-text-primary font-bold">Suggested Network</h2>
              </div>
              <Link href="/friends/add" className="text-xs font-bold text-primary hover:underline">
                See all
              </Link>
            </div>
            {insights.suggestedConnections.length > 0 ? (
              <div className="space-y-3">
                {insights.suggestedConnections.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-background/70 border border-surface-border"
                  >
                    <Link href={`/profile/${person.id}`} className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-tertiary/15 flex items-center justify-center text-tertiary font-bold text-sm shrink-0">
                        {(person.displayName || "U").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-label-sm font-bold text-text-primary text-xs md:text-sm truncate">
                          {person.displayName}
                        </p>
                        <p className="text-[11px] text-text-muted capitalize">
                          {person.role} • {person.xp.toLocaleString()} XP
                        </p>
                      </div>
                    </Link>
                    <form
                      action={async () => {
                        "use server";
                        await sendFriendRequest(person.id);
                      }}
                    >
                      <AddFriendButton suggestedId={person.id} />
                    </form>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-muted">You&apos;re connected with active learners!</p>
            )}
          </div>

          {/* Viewer Interest Profile */}
          {insights.topInterests.length > 0 && (
            <div className="rounded-[20px] md:rounded-[24px] bg-surface p-5 shadow-clay-surface border-4 border-surface/50">
              <div className="flex items-center gap-2 mb-2">
                <span className="material-symbols-outlined text-primary text-[20px]">psychology</span>
                <h2 className="font-label-lg text-text-primary font-bold">Your Interest Graph</h2>
              </div>
              <p className="text-xs text-text-muted mb-3">
                Your feed boosts posts matching topics you like, comment on, and save:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {insights.topInterests.map((item) => (
                  <Link
                    key={item.tag}
                    href={`/feed/tag/${item.tag}`}
                    className="px-2.5 py-1 rounded-full bg-primary/10 text-primary-dark text-xs font-bold border border-primary/25"
                  >
                    #{item.tag}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
