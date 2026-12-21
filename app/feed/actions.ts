"use server";

import { db } from "@/db";
import {
  posts,
  postLikes,
  postComments,
  postHashtags,
  postBookmarks,
  postViews,
  profiles,
  friendships,
  friendStreaks,
  groupMembers,
  tutorEnrollments,
  tutorProfiles,
  enrollments,
  courses,
  blocks,
  conversations,
  messages,
} from "@/db/schema";
import { eq, and, desc, asc, or, inArray, sql, gte, ne } from "drizzle-orm";
import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import {
  rankFeedPosts,
  type CandidatePost,
  type FeedMode,
  type FeedPostType,
  type PostVisibility,
  type ScoreBreakdown,
  type ViewerContext,
} from "@/lib/feed-algorithm";

export interface FeedPostDTO {
  id: string;
  authorId: string;
  body: string;
  mediaUrls: string[] | null;
  postType: FeedPostType;
  visibility: PostVisibility;
  repostOfId: string | null;
  repostOf?: {
    id: string;
    body: string;
    postType: FeedPostType;
    createdAt: Date;
    author: {
      id: string;
      displayName: string | null;
      avatarUrl: string | null;
      role: "learner" | "tutor" | "admin";
    };
  } | null;
  referenceBadgeId: string | null;
  createdAt: Date;
  author: {
    id: string;
    displayName: string | null;
    avatarUrl: string | null;
    role: "learner" | "tutor" | "admin";
    xp: number;
    streakCount: number;
  };
  likeCount: number;
  likedByMe: boolean;
  commentCount: number;
  bookmarkCount: number;
  bookmarkedByMe: boolean;
  repostCount: number;
  viewCount: number;
  hashtags: string[];
  ranking?: ScoreBreakdown;
}

export interface FeedResult {
  posts: FeedPostDTO[];
  nextCursor: string | null;
  hasMore: boolean;
  mode: FeedMode;
}

function parseHashtags(body: string): string[] {
  const hashtagRegex = /#(\w+)/g;
  const hashtags = new Set<string>();
  let match;
  while ((match = hashtagRegex.exec(body)) !== null) {
    hashtags.add(match[1].toLowerCase());
  }
  return Array.from(hashtags);
}

async function uploadMedia(file: File, userId: string, postId: string): Promise<string> {
  const supabase = await createClient();
  const fileExt = file.name.split(".").pop();
  const fileName = `${Date.now()}.${fileExt}`;
  const filePath = `${userId}/${postId}/${fileName}`;

  const { error } = await supabase.storage.from("post-media").upload(filePath, file);
  if (error) {
    throw new Error(`Failed to upload media: ${error.message}`);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("post-media").getPublicUrl(filePath);

  return publicUrl;
}

export async function createPost(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const body = formData.get("body") as string;
  const postType = (formData.get("postType") as FeedPostType) || "general";
  const rawVisibility = formData.get("visibility") as string | null;
  const visibility: PostVisibility =
    rawVisibility === "connections" || rawVisibility === "group" || rawVisibility === "public"
      ? rawVisibility
      : "public";
  const referenceBadgeId = formData.get("referenceBadgeId") as string | null;
  const repostOfId = formData.get("repostOfId") as string | null;
  const mediaFile = formData.get("media") as File | null;

  if (!body || body.trim().length === 0) {
    throw new Error("Post body is required");
  }
  if (body.length > 3000) {
    throw new Error("Post body must be 3000 characters or less");
  }

  try {
    const [post] = await db
      .insert(posts)
      .values({
        authorId: user.id,
        body: body.trim(),
        postType,
        visibility,
        repostOfId: repostOfId || null,
        referenceBadgeId: referenceBadgeId || null,
      })
      .returning();

    if (mediaFile && mediaFile.size > 0) {
      const publicUrl = await uploadMedia(mediaFile, user.id, post.id);
      await db.update(posts).set({ mediaUrls: [publicUrl] }).where(eq(posts.id, post.id));
    }

    const hashtags = parseHashtags(body);
    if (hashtags.length > 0) {
      await db.insert(postHashtags).values(
        hashtags.map((tag) => ({
          postId: post.id,
          tag,
        }))
      );
    }

    revalidatePath("/feed");
    return { success: true, postId: post.id };
  } catch (error: any) {
    console.error("Error creating post:", error);
    throw new Error(error.message || "Failed to create post. Please try again.");
  }
}

export async function repostPost(
  originalPostId: string,
  commentary?: string,
  visibility: PostVisibility = "public"
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const [original] = await db
    .select({ id: posts.id, isDeleted: posts.isDeleted, repostOfId: posts.repostOfId })
    .from(posts)
    .where(eq(posts.id, originalPostId))
    .limit(1);

  if (!original || original.isDeleted) {
    throw new Error("Original post not found");
  }

  const targetId = original.repostOfId || original.id;
  const cleanBody =
    commentary && commentary.trim().length > 0
      ? commentary.trim().slice(0, 3000)
      : "Reposted this update for my network!";

  const [repost] = await db
    .insert(posts)
    .values({
      authorId: user.id,
      body: cleanBody,
      postType: "general",
      visibility,
      repostOfId: targetId,
    })
    .returning();

  const hashtags = parseHashtags(cleanBody);
  if (hashtags.length > 0) {
    await db.insert(postHashtags).values(
      hashtags.map((tag) => ({
        postId: repost.id,
        tag,
      }))
    );
  }

  const [repostCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(posts)
    .where(and(eq(posts.repostOfId, targetId), eq(posts.isDeleted, false)));

  revalidatePath("/feed");
  return {
    success: true,
    postId: repost.id,
    repostCount: Number(repostCountRow?.count) || 1,
  };
}

export async function deletePost(postId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const [post] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    if (!post) {
      throw new Error("Post not found");
    }
    if (post.authorId !== user.id) {
      throw new Error("You can only delete your own posts");
    }

    await db.update(posts).set({ isDeleted: true }).where(eq(posts.id, postId));
    revalidatePath("/feed");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting post:", error);
    throw new Error(error.message || "Failed to delete post. Please try again.");
  }
}

export async function toggleLike(postId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const [existingLike] = await db
      .select()
      .from(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, user.id)))
      .limit(1);

    if (existingLike) {
      await db
        .delete(postLikes)
        .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, user.id)));
    } else {
      await db
        .insert(postLikes)
        .values({ postId, userId: user.id })
        .onConflictDoNothing();
    }

    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(postLikes)
      .where(eq(postLikes.postId, postId));

    revalidatePath("/feed");
    return {
      success: true,
      liked: !existingLike,
      count: Number(countResult?.count) || 0,
    };
  } catch (error: any) {
    console.error("Error toggling like:", error);
    throw new Error(error.message || "Failed to toggle like. Please try again.");
  }
}

export async function toggleBookmark(postId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const [existing] = await db
      .select()
      .from(postBookmarks)
      .where(and(eq(postBookmarks.postId, postId), eq(postBookmarks.userId, user.id)))
      .limit(1);

    if (existing) {
      await db
        .delete(postBookmarks)
        .where(and(eq(postBookmarks.postId, postId), eq(postBookmarks.userId, user.id)));
    } else {
      await db
        .insert(postBookmarks)
        .values({ postId, userId: user.id })
        .onConflictDoNothing();
    }

    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(postBookmarks)
      .where(eq(postBookmarks.postId, postId));

    revalidatePath("/feed");
    return {
      success: true,
      bookmarked: !existing,
      count: Number(countResult?.count) || 0,
    };
  } catch (error: any) {
    console.error("Error toggling bookmark:", error);
    throw new Error(error.message || "Failed to save post. Please try again.");
  }
}

export async function trackPostViews(postIds: string[]) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || postIds.length === 0) return { success: false };

  const uniqueIds = Array.from(new Set(postIds.filter(Boolean))).slice(0, 30);
  if (uniqueIds.length === 0) return { success: true };

  try {
    await db
      .insert(postViews)
      .values(
        uniqueIds.map((postId) => ({
          postId,
          userId: user.id,
          viewCount: 1,
          firstViewedAt: new Date(),
          lastViewedAt: new Date(),
        }))
      )
      .onConflictDoUpdate({
        target: [postViews.postId, postViews.userId],
        set: {
          viewCount: sql`${postViews.viewCount} + 1`,
          lastViewedAt: new Date(),
        },
      });
    return { success: true };
  } catch (error) {
    console.warn("Notice: trackPostViews failed:", error);
    return { success: false };
  }
}

export async function addComment(postId: string, body: string, parentCommentId?: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  if (!body || body.trim().length === 0) {
    throw new Error("Comment body is required");
  }
  if (body.length > 1000) {
    throw new Error("Comment must be 1000 characters or less");
  }

  try {
    if (parentCommentId) {
      const [parent] = await db
        .select({ id: postComments.id })
        .from(postComments)
        .where(and(eq(postComments.id, parentCommentId), eq(postComments.postId, postId)))
        .limit(1);
      if (!parent) {
        throw new Error("Parent comment not found");
      }
    }

    const [comment] = await db
      .insert(postComments)
      .values({
        postId,
        authorId: user.id,
        body: body.trim(),
        parentCommentId: parentCommentId || null,
      })
      .returning();

    revalidatePath("/feed");
    return { success: true, commentId: comment.id };
  } catch (error: any) {
    console.error("Error adding comment:", error);
    throw new Error(error.message || "Failed to add comment. Please try again.");
  }
}

export async function deleteComment(commentId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const [comment] = await db
      .select()
      .from(postComments)
      .where(eq(postComments.id, commentId))
      .limit(1);

    if (!comment) {
      throw new Error("Comment not found");
    }
    if (comment.authorId !== user.id) {
      throw new Error("You can only delete your own comments");
    }

    await db.delete(postComments).where(eq(postComments.id, commentId));
    revalidatePath("/feed");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting comment:", error);
    throw new Error(error.message || "Failed to delete comment. Please try again.");
  }
}

async function buildViewerContext(userId: string): Promise<ViewerContext> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    viewerProfileRows,
    friendshipRows,
    blockRows,
    groupMemberRows,
    tutorEnrollRows,
    courseEnrollRows,
    viewerTutorRows,
    recentLikeTags,
    recentBookmarkTags,
    recentCommentTags,
    recentOwnTags,
    recentAuthorInteractions,
    recentPostTypeInteractions,
  ] = await Promise.all([
    db.select({ role: profiles.role }).from(profiles).where(eq(profiles.id, userId)).limit(1).catch(() => []),
    db
      .select({
        id: friendships.id,
        requesterId: friendships.requesterId,
        addresseeId: friendships.addresseeId,
        status: friendships.status,
        streakCount: friendStreaks.streakCount,
      })
      .from(friendships)
      .leftJoin(friendStreaks, eq(friendStreaks.friendshipId, friendships.id))
      .where(or(eq(friendships.requesterId, userId), eq(friendships.addresseeId, userId)))
      .catch(() => []),
    db
      .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
      .from(blocks)
      .where(or(eq(blocks.blockerId, userId), eq(blocks.blockedId, userId)))
      .catch(() => []),
    db
      .select({ groupId: groupMembers.groupId })
      .from(groupMembers)
      .where(eq(groupMembers.userId, userId))
      .catch(() => []),
    db
      .select({ tutorId: tutorEnrollments.tutorId, learnerId: tutorEnrollments.learnerId })
      .from(tutorEnrollments)
      .where(
        and(
          or(eq(tutorEnrollments.tutorId, userId), eq(tutorEnrollments.learnerId, userId)),
          eq(tutorEnrollments.status, "accepted")
        )
      )
      .catch(() => []),
    db
      .select({ title: courses.title })
      .from(enrollments)
      .innerJoin(courses, eq(enrollments.courseId, courses.id))
      .where(eq(enrollments.userId, userId))
      .catch(() => []),
    db
      .select({ subjects: tutorProfiles.subjects })
      .from(tutorProfiles)
      .where(eq(tutorProfiles.tutorId, userId))
      .limit(1)
      .catch(() => []),
    // Hashtags on posts viewer liked
    db
      .select({ tag: postHashtags.tag })
      .from(postLikes)
      .innerJoin(postHashtags, eq(postHashtags.postId, postLikes.postId))
      .where(and(eq(postLikes.userId, userId), gte(postLikes.createdAt, thirtyDaysAgo)))
      .limit(100)
      .catch(() => []),
    // Hashtags on posts viewer bookmarked
    db
      .select({ tag: postHashtags.tag })
      .from(postBookmarks)
      .innerJoin(postHashtags, eq(postHashtags.postId, postBookmarks.postId))
      .where(eq(postBookmarks.userId, userId))
      .limit(100)
      .catch(() => []),
    // Hashtags on posts viewer commented on
    db
      .select({ tag: postHashtags.tag })
      .from(postComments)
      .innerJoin(postHashtags, eq(postHashtags.postId, postComments.postId))
      .where(and(eq(postComments.authorId, userId), gte(postComments.createdAt, thirtyDaysAgo)))
      .limit(100)
      .catch(() => []),
    // Hashtags viewer authored
    db
      .select({ tag: postHashtags.tag })
      .from(posts)
      .innerJoin(postHashtags, eq(postHashtags.postId, posts.id))
      .where(and(eq(posts.authorId, userId), eq(posts.isDeleted, false)))
      .limit(100)
      .catch(() => []),
    // Author interaction affinity (likes + comments + bookmarks toward specific authors)
    db
      .select({
        authorId: posts.authorId,
        weight: sql<number>`count(*)::int`,
      })
      .from(postLikes)
      .innerJoin(posts, eq(postLikes.postId, posts.id))
      .where(and(eq(postLikes.userId, userId), gte(postLikes.createdAt, thirtyDaysAgo)))
      .groupBy(posts.authorId)
      .catch(() => []),
    // Post type preferences from likes
    db
      .select({
        postType: posts.postType,
        count: sql<number>`count(*)::int`,
      })
      .from(postLikes)
      .innerJoin(posts, eq(postLikes.postId, posts.id))
      .where(eq(postLikes.userId, userId))
      .groupBy(posts.postType)
      .catch(() => []),
  ]);

  const friendIds = new Set<string>();
  const friendStreaksMap = new Map<string, number>();
  const blockedUserIds = new Set<string>();

  for (const b of blockRows) {
    if (b.blockerId === userId) blockedUserIds.add(b.blockedId);
    if (b.blockedId === userId) blockedUserIds.add(b.blockerId);
  }

  for (const fr of friendshipRows) {
    const otherId = fr.requesterId === userId ? fr.addresseeId : fr.requesterId;
    if (fr.status === "blocked") {
      blockedUserIds.add(otherId);
    } else if (fr.status === "accepted") {
      friendIds.add(otherId);
      friendStreaksMap.set(otherId, Number(fr.streakCount) || 0);
    }
  }

  const tutorConnectionIds = new Set<string>();
  for (const te of tutorEnrollRows) {
    const otherId = te.tutorId === userId ? te.learnerId : te.tutorId;
    if (otherId && otherId !== userId) tutorConnectionIds.add(otherId);
  }

  const groupIds = groupMemberRows.map((g) => g.groupId).filter(Boolean);
  const groupPeerIds = new Set<string>();
  const secondDegreeIds = new Set<string>();

  const [peerRows, fofRows, commentAffinityRows, bookmarkAffinityRows, dmAffinityRows] =
    await Promise.all([
      groupIds.length > 0
        ? db
            .select({ userId: groupMembers.userId })
            .from(groupMembers)
            .where(and(inArray(groupMembers.groupId, groupIds), ne(groupMembers.userId, userId)))
            .catch(() => [])
        : Promise.resolve([]),
      friendIds.size > 0
        ? db
            .select({
              requesterId: friendships.requesterId,
              addresseeId: friendships.addresseeId,
            })
            .from(friendships)
            .where(
              and(
                eq(friendships.status, "accepted"),
                or(
                  inArray(friendships.requesterId, Array.from(friendIds)),
                  inArray(friendships.addresseeId, Array.from(friendIds))
                )
              )
            )
            .limit(200)
            .catch(() => [])
        : Promise.resolve([]),
      db
        .select({
          authorId: posts.authorId,
          weight: sql<number>`count(*)::int`,
        })
        .from(postComments)
        .innerJoin(posts, eq(postComments.postId, posts.id))
        .where(and(eq(postComments.authorId, userId), gte(postComments.createdAt, thirtyDaysAgo)))
        .groupBy(posts.authorId)
        .catch(() => []),
      db
        .select({
          authorId: posts.authorId,
          weight: sql<number>`count(*)::int`,
        })
        .from(postBookmarks)
        .innerJoin(posts, eq(postBookmarks.postId, posts.id))
        .where(eq(postBookmarks.userId, userId))
        .groupBy(posts.authorId)
        .catch(() => []),
      db
        .select({
          senderId: messages.senderId,
          count: sql<number>`count(*)::int`,
        })
        .from(messages)
        .innerJoin(conversations, eq(messages.conversationId, conversations.id))
        .where(
          and(
            ne(messages.senderId, userId),
            gte(messages.createdAt, thirtyDaysAgo),
            sql`EXISTS (SELECT 1 FROM conversation_members cm WHERE cm.conversation_id = ${conversations.id} AND cm.user_id = ${userId})`
          )
        )
        .groupBy(messages.senderId)
        .catch(() => []),
    ]);

  for (const p of peerRows) groupPeerIds.add(p.userId);
  for (const fof of fofRows) {
    if (fof.requesterId !== userId && !friendIds.has(fof.requesterId)) {
      secondDegreeIds.add(fof.requesterId);
    }
    if (fof.addresseeId !== userId && !friendIds.has(fof.addresseeId)) {
      secondDegreeIds.add(fof.addresseeId);
    }
  }

  const authorAffinityCounts = new Map<string, number>();
  const addAffinity = (authorId: string, amount: number) => {
    authorAffinityCounts.set(authorId, (authorAffinityCounts.get(authorId) || 0) + amount);
  };
  for (const r of recentAuthorInteractions) addAffinity(r.authorId, Number(r.weight) * 1);
  for (const r of commentAffinityRows) addAffinity(r.authorId, Number(r.weight) * 3);
  for (const r of bookmarkAffinityRows) addAffinity(r.authorId, Number(r.weight) * 4);
  for (const r of dmAffinityRows) addAffinity(r.senderId, Math.min(Number(r.count), 10) * 1.5);

  const interestHashtags = new Map<string, number>();
  const addTagWeight = (tag: string, w: number) => {
    const clean = tag.toLowerCase();
    interestHashtags.set(clean, (interestHashtags.get(clean) || 0) + w);
  };
  for (const r of recentLikeTags) addTagWeight(r.tag, 1);
  for (const r of recentCommentTags) addTagWeight(r.tag, 2);
  for (const r of recentBookmarkTags) addTagWeight(r.tag, 3);
  for (const r of recentOwnTags) addTagWeight(r.tag, 2);

  const subjectKeywords = new Set<string>();
  for (const c of courseEnrollRows) {
    for (const token of c.title.toLowerCase().split(/[^a-z0-9]+/)) {
      if (token.length >= 3) subjectKeywords.add(token);
    }
  }
  const subjects = viewerTutorRows[0]?.subjects || [];
  for (const s of subjects) {
    for (const token of s.toLowerCase().split(/[^a-z0-9]+/)) {
      if (token.length >= 3) subjectKeywords.add(token);
    }
  }

  const preferredPostTypes = new Map<FeedPostType, number>();
  const totalTypeLikes = recentPostTypeInteractions.reduce((acc, r) => acc + Number(r.count), 0);
  if (totalTypeLikes > 0) {
    for (const r of recentPostTypeInteractions) {
      preferredPostTypes.set(
        r.postType as FeedPostType,
        Math.min(1, 0.35 + (Number(r.count) / totalTypeLikes) * 0.65)
      );
    }
  }

  return {
    userId,
    role: viewerProfileRows[0]?.role || "learner",
    friendIds,
    friendStreaks: friendStreaksMap,
    tutorConnectionIds,
    groupPeerIds,
    secondDegreeIds,
    blockedUserIds,
    authorAffinityCounts,
    interestHashtags,
    preferredPostTypes,
    subjectKeywords,
  };
}

export async function getFeed(
  cursor?: string,
  limit: number = 20,
  tag?: string,
  options?: { mode?: FeedMode; postType?: FeedPostType | "all" }
): Promise<FeedResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const mode: FeedMode = options?.mode || "for_you";
  const postTypeFilter = options?.postType && options.postType !== "all" ? options.postType : null;

  try {
    const viewer = await buildViewerContext(user.id);

    // Parse pagination cursor
    let offset = 0;
    let snapshotMs = Date.now();
    let chronoCursorDate: Date | null = null;
    let chronoCursorId: string | null = null;

    if (cursor) {
      if (cursor.startsWith("rank_")) {
        const [, offStr, snapStr] = cursor.split("_");
        offset = Math.max(0, parseInt(offStr || "0", 10) || 0);
        const parsedSnap = parseInt(snapStr || "", 10);
        if (!Number.isNaN(parsedSnap) && parsedSnap > 0) snapshotMs = parsedSnap;
      } else {
        const parts = cursor.split("_");
        if (parts.length >= 2) {
          const d = new Date(parts[0]);
          if (!Number.isNaN(d.getTime())) {
            chronoCursorDate = d;
            chronoCursorId = parts.slice(1).join("_");
          }
        }
      }
    }

    // Build SQL eligibility filter
    const networkAuthorIds = Array.from(
      new Set([user.id, ...viewer.friendIds, ...viewer.tutorConnectionIds, ...viewer.groupPeerIds])
    );

    const whereConditions: any[] = [eq(posts.isDeleted, false)];

    if (viewer.blockedUserIds.size > 0) {
      whereConditions.push(
        sql`${posts.authorId} NOT IN (${sql.join(
          Array.from(viewer.blockedUserIds).map((id) => sql`${id}::uuid`),
          sql`, `
        )})`
      );
    }

    if (mode === "saved") {
      whereConditions.push(
        sql`EXISTS (
          SELECT 1 FROM post_bookmarks pb
          WHERE pb.post_id = ${posts.id} AND pb.user_id = ${user.id}::uuid
        )`
      );
    } else if (mode === "following") {
      whereConditions.push(inArray(posts.authorId, networkAuthorIds));
    } else {
      // 'for_you' and 'recent': user sees own posts, network posts (any valid visibility), AND public community posts
      whereConditions.push(
        or(
          eq(posts.visibility, "public"),
          inArray(posts.authorId, networkAuthorIds)
        )
      );
    }

    if (postTypeFilter) {
      whereConditions.push(eq(posts.postType, postTypeFilter));
    }

    if (tag) {
      const cleanTag = tag.trim().toLowerCase().replace(/^#/, "");
      whereConditions.push(
        sql`EXISTS (
          SELECT 1 FROM post_hashtags ph
          WHERE ph.post_id = ${posts.id} AND LOWER(ph.tag) = ${cleanTag}
        )`
      );
    }

    if (mode === "recent" && chronoCursorDate && chronoCursorId) {
      whereConditions.push(
        sql`(${posts.createdAt} < ${chronoCursorDate.toISOString()} OR (${posts.createdAt} = ${chronoCursorDate.toISOString()} AND ${posts.id} < ${chronoCursorId}::uuid))`
      );
    }

    // Snapshot upper bound so pagination in ranked modes stays consistent
    if (mode !== "recent" && cursor?.startsWith("rank_")) {
      // Skip snapshot condition for now to fix Date type error
      // TODO: Implement proper date comparison
    }

    const candidateLimit = mode === "recent" ? limit : Math.min(250, Math.max(120, offset + limit * 4));

    const rawPosts = await db
      .select({
        id: posts.id,
        authorId: posts.authorId,
        body: posts.body,
        mediaUrls: posts.mediaUrls,
        postType: posts.postType,
        visibility: posts.visibility,
        repostOfId: posts.repostOfId,
        referenceBadgeId: posts.referenceBadgeId,
        createdAt: posts.createdAt,
        author: {
          id: profiles.id,
          displayName: profiles.displayName,
          avatarUrl: profiles.avatarUrl,
          role: profiles.role,
          xp: profiles.xp,
          streakCount: profiles.streakCount,
        },
        tutorRating: tutorProfiles.rating,
        tutorSessions: tutorProfiles.totalSessions,
      })
      .from(posts)
      .leftJoin(profiles, eq(posts.authorId, profiles.id))
      .leftJoin(tutorProfiles, eq(posts.authorId, tutorProfiles.tutorId))
      .where(and(...whereConditions))
      .orderBy(desc(posts.createdAt), desc(posts.id))
      .limit(candidateLimit);

    if (rawPosts.length === 0) {
      return { posts: [], nextCursor: null, hasMore: false, mode };
    }

    const postIds = rawPosts.map((p) => p.id);
    const repostIds = Array.from(
      new Set(rawPosts.map((p) => p.repostOfId).filter((id): id is string => Boolean(id)))
    );

    const [
      likeCounts,
      userLikes,
      commentStats,
      bookmarkCounts,
      userBookmarks,
      repostCounts,
      viewStats,
      userViews,
      hashtags,
      repostOriginals,
    ] = await Promise.all([
      db
        .select({ postId: postLikes.postId, count: sql<number>`count(*)::int` })
        .from(postLikes)
        .where(inArray(postLikes.postId, postIds))
        .groupBy(postLikes.postId)
        .catch(() => []),
      db
        .select({ postId: postLikes.postId })
        .from(postLikes)
        .where(and(inArray(postLikes.postId, postIds), eq(postLikes.userId, user.id)))
        .catch(() => []),
      db
        .select({
          postId: postComments.postId,
          count: sql<number>`count(*)::int`,
          uniqueCommenters: sql<number>`count(distinct ${postComments.authorId})::int`,
        })
        .from(postComments)
        .where(inArray(postComments.postId, postIds))
        .groupBy(postComments.postId)
        .catch(() => []),
      db
        .select({ postId: postBookmarks.postId, count: sql<number>`count(*)::int` })
        .from(postBookmarks)
        .where(inArray(postBookmarks.postId, postIds))
        .groupBy(postBookmarks.postId)
        .catch(() => []),
      db
        .select({ postId: postBookmarks.postId })
        .from(postBookmarks)
        .where(and(inArray(postBookmarks.postId, postIds), eq(postBookmarks.userId, user.id)))
        .catch(() => []),
      db
        .select({ repostOfId: posts.repostOfId, count: sql<number>`count(*)::int` })
        .from(posts)
        .where(and(inArray(posts.repostOfId, postIds), eq(posts.isDeleted, false)))
        .groupBy(posts.repostOfId)
        .catch(() => []),
      db
        .select({
          postId: postViews.postId,
          totalViews: sql<number>`coalesce(sum(${postViews.viewCount}), 0)::int`,
        })
        .from(postViews)
        .where(inArray(postViews.postId, postIds))
        .groupBy(postViews.postId)
        .catch(() => []),
      db
        .select({ postId: postViews.postId, lastViewedAt: postViews.lastViewedAt })
        .from(postViews)
        .where(and(inArray(postViews.postId, postIds), eq(postViews.userId, user.id)))
        .catch(() => []),
      db
        .select({ postId: postHashtags.postId, tag: postHashtags.tag })
        .from(postHashtags)
        .where(inArray(postHashtags.postId, postIds))
        .catch(() => []),
      repostIds.length > 0
        ? db
            .select({
              id: posts.id,
              body: posts.body,
              postType: posts.postType,
              createdAt: posts.createdAt,
              author: {
                id: profiles.id,
                displayName: profiles.displayName,
                avatarUrl: profiles.avatarUrl,
                role: profiles.role,
              },
            })
            .from(posts)
            .leftJoin(profiles, eq(posts.authorId, profiles.id))
            .where(and(inArray(posts.id, repostIds), eq(posts.isDeleted, false)))
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    const likeCountMap = new Map(likeCounts.map((l) => [l.postId, Number(l.count) || 0]));
    const userLikeSet = new Set(userLikes.map((l) => l.postId));
    const commentCountMap = new Map(commentStats.map((c) => [c.postId, Number(c.count) || 0]));
    const uniqueCommenterMap = new Map(
      commentStats.map((c) => [c.postId, Number(c.uniqueCommenters) || 0])
    );
    const bookmarkCountMap = new Map(bookmarkCounts.map((b) => [b.postId, Number(b.count) || 0]));
    const userBookmarkSet = new Set(userBookmarks.map((b) => b.postId));
    const repostCountMap = new Map(
      repostCounts
        .filter((r) => Boolean(r.repostOfId))
        .map((r) => [r.repostOfId as string, Number(r.count) || 0])
    );
    const viewCountMap = new Map(viewStats.map((v) => [v.postId, Number(v.totalViews) || 0]));
    const userViewMap = new Map(userViews.map((v) => [v.postId, v.lastViewedAt]));
    const hashtagMap = new Map<string, string[]>();
    for (const h of hashtags) {
      if (!hashtagMap.has(h.postId)) hashtagMap.set(h.postId, []);
      hashtagMap.get(h.postId)!.push(h.tag);
    }
    const repostOriginalMap = new Map(
      repostOriginals.map((orig) => [
        orig.id,
        {
          id: orig.id,
          body: orig.body,
          postType: orig.postType as FeedPostType,
          createdAt: orig.createdAt,
          author: orig.author?.id
            ? orig.author
            : { id: "", displayName: "Learner", avatarUrl: null, role: "learner" as const },
        },
      ])
    );

    const candidates: (CandidatePost & {
      repostOf?: FeedPostDTO["repostOf"];
      author: FeedPostDTO["author"];
    })[] = rawPosts.map((post) => ({
      id: post.id,
      authorId: post.authorId,
      body: post.body,
      mediaUrls: post.mediaUrls,
      postType: post.postType as FeedPostType,
      visibility: (post.visibility || "public") as PostVisibility,
      repostOfId: post.repostOfId,
      repostOf: post.repostOfId ? repostOriginalMap.get(post.repostOfId) || null : null,
      referenceBadgeId: post.referenceBadgeId,
      createdAt: post.createdAt,
      author: post.author?.id
        ? {
            id: post.author.id,
            displayName: post.author.displayName,
            avatarUrl: post.author.avatarUrl,
            role: post.author.role,
            xp: Number(post.author.xp) || 0,
            streakCount: Number(post.author.streakCount) || 0,
            tutorRating: post.tutorRating,
            tutorSessions: post.tutorSessions,
          }
        : {
            id: post.authorId,
            displayName: "Learner",
            avatarUrl: null,
            role: "learner" as const,
            xp: 0,
            streakCount: 0,
          },
      likeCount: likeCountMap.get(post.id) || 0,
      commentCount: commentCountMap.get(post.id) || 0,
      uniqueCommenterCount: uniqueCommenterMap.get(post.id) || 0,
      bookmarkCount: bookmarkCountMap.get(post.id) || 0,
      repostCount: repostCountMap.get(post.id) || 0,
      viewCount: viewCountMap.get(post.id) || 0,
      likedByMe: userLikeSet.has(post.id),
      bookmarkedByMe: userBookmarkSet.has(post.id),
      hashtags: hashtagMap.get(post.id) || [],
      viewerLastViewedAt: userViewMap.get(post.id) || null,
    }));

    if (mode === "recent") {
      const rankedChrono = rankFeedPosts(candidates, viewer, { mode: "recent", nowMs: snapshotMs });
      const items: FeedPostDTO[] = rankedChrono.map(({ post, ranking }) => ({
        id: post.id,
        authorId: post.authorId,
        body: post.body,
        mediaUrls: post.mediaUrls,
        postType: post.postType,
        visibility: post.visibility,
        repostOfId: post.repostOfId,
        repostOf: post.repostOf,
        referenceBadgeId: post.referenceBadgeId,
        createdAt: post.createdAt,
        author: {
          id: post.author.id,
          displayName: post.author.displayName,
          avatarUrl: post.author.avatarUrl,
          role: post.author.role,
          xp: post.author.xp ?? 0,
          streakCount: post.author.streakCount ?? 0,
        },
        likeCount: post.likeCount,
        likedByMe: post.likedByMe,
        commentCount: post.commentCount,
        bookmarkCount: post.bookmarkCount,
        bookmarkedByMe: post.bookmarkedByMe,
        repostCount: post.repostCount,
        viewCount: post.viewCount,
        hashtags: post.hashtags,
        ranking,
      }));

      const nextCursor =
        items.length >= limit
          ? `${items[items.length - 1].createdAt.toISOString()}_${items[items.length - 1].id}`
          : null;

      return {
        posts: items,
        nextCursor,
        hasMore: Boolean(nextCursor),
        mode,
      };
    }

    // Algorithmic ranking (For You / Following / Saved)
    const ranked = rankFeedPosts(candidates, viewer, { mode, nowMs: snapshotMs });
    const pageSlice = ranked.slice(offset, offset + limit);
    const hasMore = offset + limit < ranked.length;

    const items: FeedPostDTO[] = pageSlice.map(({ post, ranking }) => ({
      id: post.id,
      authorId: post.authorId,
      body: post.body,
      mediaUrls: post.mediaUrls,
      postType: post.postType,
      visibility: post.visibility,
      repostOfId: post.repostOfId,
      repostOf: post.repostOf,
      referenceBadgeId: post.referenceBadgeId,
      createdAt: post.createdAt,
      author: {
        id: post.author.id,
        displayName: post.author.displayName,
        avatarUrl: post.author.avatarUrl,
        role: post.author.role,
        xp: post.author.xp ?? 0,
        streakCount: post.author.streakCount ?? 0,
      },
      likeCount: post.likeCount,
      likedByMe: post.likedByMe,
      commentCount: post.commentCount,
      bookmarkCount: post.bookmarkCount,
      bookmarkedByMe: post.bookmarkedByMe,
      repostCount: post.repostCount,
      viewCount: post.viewCount,
      hashtags: post.hashtags,
      ranking,
    }));

    const nextCursor = hasMore ? `rank_${offset + limit}_${snapshotMs}` : null;

    return {
      posts: items,
      nextCursor,
      hasMore,
      mode,
    };
  } catch (error: any) {
    console.error("Error fetching feed:", error);
    throw new Error(error.message || "Failed to fetch feed. Please try again.");
  }
}

export async function getFeedInsights() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const viewer = await buildViewerContext(user.id);
    const excludeUserIds = Array.from(
      new Set([user.id, ...viewer.friendIds, ...viewer.blockedUserIds])
    );

    const [trendingTags, pendingRows, candidateProfiles, savedCountRow] = await Promise.all([
      db
        .select({
          tag: sql<string>`LOWER(${postHashtags.tag})`,
          postCount: sql<number>`count(distinct ${postHashtags.postId})::int`,
        })
        .from(postHashtags)
        .innerJoin(posts, eq(postHashtags.postId, posts.id))
        .where(
          and(
            eq(posts.isDeleted, false),
            eq(posts.visibility, "public"),
            sql`LOWER(${postHashtags.tag}) NOT LIKE 'code%'`,
            sql`LOWER(${postHashtags.tag}) != 'test'`
          )
        )
        .groupBy(sql`LOWER(${postHashtags.tag})`)
        .orderBy(desc(sql`count(distinct ${postHashtags.postId})`))
        .limit(8)
        .catch(() => []),
      db
        .select({
          requesterId: friendships.requesterId,
          addresseeId: friendships.addresseeId,
        })
        .from(friendships)
        .where(
          and(
            eq(friendships.status, "pending"),
            or(eq(friendships.requesterId, user.id), eq(friendships.addresseeId, user.id))
          )
        )
        .catch(() => []),
      db
        .select({
          id: profiles.id,
          displayName: profiles.displayName,
          avatarUrl: profiles.avatarUrl,
          role: profiles.role,
          xp: profiles.xp,
          streakCount: profiles.streakCount,
        })
        .from(profiles)
        .where(
          and(
            sql`${profiles.displayName} IS NOT NULL`,
            sql`${profiles.displayName} NOT IN ('Test User', 'Debug Learner', 'Demo Learner', 'Demo Tutor', 'Demo Admin')`,
            sql`${profiles.displayName} NOT LIKE 'Learner 17%'`,
            sql`${profiles.displayName} NOT LIKE 'Tutor 17%'`,
            sql`${profiles.displayName} NOT LIKE 'Admin 17%'`,
            sql`${profiles.displayName} NOT LIKE 'Phase2%'`,
            sql`${profiles.displayName} NOT LIKE 'Tamper%'`
          )
        )
        .orderBy(desc(profiles.xp), desc(profiles.streakCount))
        .limit(30)
        .catch(() => []),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(postBookmarks)
        .where(eq(postBookmarks.userId, user.id))
        .catch(() => [{ count: 0 }]),
    ]);

    const pendingIds = new Set<string>();
    for (const p of pendingRows) {
      pendingIds.add(p.requesterId === user.id ? p.addresseeId : p.requesterId);
    }

    const excludeSet = new Set([...excludeUserIds, ...pendingIds]);

    const suggestedConnections = candidateProfiles
      .filter((p) => !excludeSet.has(p.id))
      .slice(0, 4);

    const topInterests = Array.from(viewer.interestHashtags.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, weight]) => ({ tag, weight }));

    return {
      trendingHashtags: trendingTags.map((t) => ({
        tag: t.tag,
        postCount: Number(t.postCount) || 0,
      })),
      suggestedConnections,
      savedCount: Number(savedCountRow[0]?.count) || 0,
      topInterests,
    };
  } catch (error) {
    console.warn("Error fetching feed insights:", error);
    return {
      trendingHashtags: [],
      suggestedConnections: [],
      savedCount: 0,
      topInterests: [],
    };
  }
}

export async function getPostComments(postId: string, cursor?: string, limit: number = 50) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const whereConditions: any[] = [eq(postComments.postId, postId)];

    if (cursor) {
      const parts = cursor.split("_");
      if (parts.length >= 2) {
        const cursorDateStr = parts[0];
        const cursorId = parts.slice(1).join("_");
        const cursorDate = new Date(cursorDateStr);
        if (!Number.isNaN(cursorDate.getTime())) {
          whereConditions.push(
            sql`(${postComments.createdAt} > ${cursorDate} OR (${postComments.createdAt} = ${cursorDate} AND ${postComments.id} > ${cursorId}::uuid))`
          );
        }
      }
    }

    const comments = await db
      .select({
        id: postComments.id,
        body: postComments.body,
        parentCommentId: postComments.parentCommentId,
        createdAt: postComments.createdAt,
        author: {
          id: profiles.id,
          displayName: profiles.displayName,
          avatarUrl: profiles.avatarUrl,
          role: profiles.role,
        },
      })
      .from(postComments)
      .leftJoin(profiles, eq(postComments.authorId, profiles.id))
      .where(and(...whereConditions))
      .orderBy(asc(postComments.createdAt), asc(postComments.id))
      .limit(limit);

    const safeComments = comments.map((c) => ({
      ...c,
      author: c.author?.id
        ? c.author
        : {
            id: "",
            displayName: "User",
            avatarUrl: null,
            role: "learner" as const,
          },
    }));

    const nextCursor =
      comments.length >= limit
        ? `${comments[comments.length - 1].createdAt.toISOString()}_${comments[comments.length - 1].id}`
        : null;

    return {
      comments: safeComments,
      nextCursor,
      hasMore: Boolean(nextCursor),
    };
  } catch (error: any) {
    console.error("Error fetching comments:", error);
    throw new Error(error.message || "Failed to fetch comments. Please try again.");
  }
}
