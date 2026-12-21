import assert from "node:assert/strict";
import {
  rankFeedPosts,
  computeEngagementScore,
  computeFreshnessScore,
  computeRelationshipScore,
  type CandidatePost,
  type ViewerContext,
} from "../lib/feed-algorithm";

const NOW = new Date("2026-12-14T12:00:00.000Z").getTime();

function makeViewer(overrides: Partial<ViewerContext> = {}): ViewerContext {
  return {
    userId: "viewer-1",
    role: "learner",
    friendIds: new Set(["friend-1"]),
    friendStreaks: new Map([["friend-1", 14]]),
    tutorConnectionIds: new Set(["tutor-1"]),
    groupPeerIds: new Set(["peer-1"]),
    secondDegreeIds: new Set(["second-1"]),
    blockedUserIds: new Set(["blocked-1"]),
    authorAffinityCounts: new Map(),
    interestHashtags: new Map([
      ["javascript", 4],
      ["react", 3],
    ]),
    preferredPostTypes: new Map([
      ["resource", 0.8],
      ["achievement", 0.6],
    ]),
    subjectKeywords: new Set(["typescript", "database"]),
    ...overrides,
  };
}

function makePost(overrides: Partial<CandidatePost> = {}): CandidatePost {
  return {
    id: overrides.id ?? "post-1",
    authorId: overrides.authorId ?? "stranger-1",
    body:
      overrides.body ??
      "Sharing a practical walkthrough of React Server Components and TypeScript patterns for full-stack apps. #react #javascript",
    mediaUrls: null,
    postType: "general",
    visibility: "public",
    repostOfId: null,
    referenceBadgeId: null,
    createdAt: new Date(NOW - 2 * 60 * 60 * 1000),
    author: {
      id: overrides.authorId ?? "stranger-1",
      displayName: "Author",
      avatarUrl: null,
      role: "learner",
      xp: 500,
      streakCount: 5,
    },
    likeCount: 0,
    commentCount: 0,
    uniqueCommenterCount: 0,
    bookmarkCount: 0,
    repostCount: 0,
    viewCount: 0,
    likedByMe: false,
    bookmarkedByMe: false,
    hashtags: ["react", "javascript"],
    viewerLastViewedAt: null,
    ...overrides,
  };
}

// 1. Relationship tier hierarchy
{
  const viewer = makeViewer();
  const friendRel = computeRelationshipScore(viewer, "friend-1");
  const tutorRel = computeRelationshipScore(viewer, "tutor-1");
  const groupRel = computeRelationshipScore(viewer, "peer-1");
  const secondRel = computeRelationshipScore(viewer, "second-1");
  const commRel = computeRelationshipScore(viewer, "stranger-99");

  assert.equal(friendRel.tier, "friend");
  assert.equal(tutorRel.tier, "tutor_enrollment");
  assert.equal(groupRel.tier, "group_peer");
  assert.equal(secondRel.tier, "second_degree");
  assert.equal(commRel.tier, "community");
  assert.ok(friendRel.score > tutorRel.score);
  assert.ok(tutorRel.score > groupRel.score);
  assert.ok(groupRel.score > secondRel.score);
  assert.ok(secondRel.score > commRel.score);
}

// 2. High-intent Instagram signals (saves/reposts/comments) outweigh passive likes
{
  const likesOnly = makePost({ likeCount: 6, commentCount: 0, bookmarkCount: 0, repostCount: 0 });
  const savedAndDiscussed = makePost({
    likeCount: 2,
    commentCount: 3,
    uniqueCommenterCount: 3,
    bookmarkCount: 2,
    repostCount: 1,
  });

  const s1 = computeEngagementScore(likesOnly, 3);
  const s2 = computeEngagementScore(savedAndDiscussed, 3);
  assert.ok(s2 > s1, `Expected saves/comments (${s2}) > likes only (${s1})`);
}

// 3. Freshness half-life decay (evergreen resource decays slower than general)
{
  const resource48h = computeFreshnessScore("resource", 48);
  const general48h = computeFreshnessScore("general", 48);
  const fresh2h = computeFreshnessScore("general", 2);
  assert.ok(fresh2h > general48h);
  assert.ok(resource48h > general48h);
}

// 4. Blocked users & connections-only visibility are strictly enforced
{
  const viewer = makeViewer();
  const blockedPost = makePost({ id: "p-blocked", authorId: "blocked-1" });
  const privateStrangerPost = makePost({
    id: "p-conn",
    authorId: "stranger-2",
    visibility: "connections",
  });
  const privateFriendPost = makePost({
    id: "p-friend-conn",
    authorId: "friend-1",
    visibility: "connections",
  });

  const ranked = rankFeedPosts(
    [blockedPost, privateStrangerPost, privateFriendPost],
    viewer,
    { mode: "for_you", nowMs: NOW }
  );

  assert.deepEqual(
    ranked.map((r) => r.post.id),
    ["p-friend-conn"]
  );
}

// 5. Immediate self-post freshness pin + diversity guardrails
{
  const viewer = makeViewer();
  const justCreated = makePost({
    id: "self-new",
    authorId: "viewer-1",
    body: "Just posted a brand new update!",
    createdAt: new Date(NOW - 30 * 1000),
    hashtags: [],
  });
  const viralFriendPost1 = makePost({
    id: "f1",
    authorId: "friend-1",
    likeCount: 20,
    commentCount: 5,
    uniqueCommenterCount: 5,
    createdAt: new Date(NOW - 60 * 60 * 1000),
  });
  const viralFriendPost2 = makePost({
    id: "f2",
    authorId: "friend-1",
    likeCount: 18,
    commentCount: 4,
    uniqueCommenterCount: 4,
    createdAt: new Date(NOW - 65 * 60 * 1000),
  });
  const tutorPost = makePost({
    id: "t1",
    authorId: "tutor-1",
    postType: "resource",
    likeCount: 15,
    commentCount: 4,
    uniqueCommenterCount: 4,
    bookmarkCount: 3,
    createdAt: new Date(NOW - 70 * 60 * 1000),
    author: {
      id: "tutor-1",
      displayName: "Dr. Tutor",
      avatarUrl: null,
      role: "tutor",
      xp: 4500,
      streakCount: 30,
      tutorRating: 5,
      tutorSessions: 25,
    },
  });

  const ranked = rankFeedPosts(
    [viralFriendPost1, viralFriendPost2, tutorPost, justCreated],
    viewer,
    { mode: "for_you", nowMs: NOW }
  );

  assert.equal(ranked[0].post.id, "self-new", "Brand new self-post should be pinned #1");
  // Diversity decay should prevent f1 and f2 from taking slots 1 & 2 back-to-back over tutorPost
  assert.equal(ranked[1].post.id, "t1");
  assert.ok(ranked.find((r) => r.post.id === "f2")!.ranking.diversityMultiplier < 1);
}

// 6. Already-seen demotion softens stale un-interacted posts
{
  const viewer = makeViewer();
  const unseen = makePost({
    id: "unseen",
    authorId: "stranger-2",
    createdAt: new Date(NOW - 3 * 60 * 60 * 1000),
  });
  const seenYesterday = makePost({
    id: "seen",
    authorId: "stranger-3",
    createdAt: new Date(NOW - 3 * 60 * 60 * 1000),
    viewerLastViewedAt: new Date(NOW - 4 * 60 * 60 * 1000),
  });

  const ranked = rankFeedPosts([seenYesterday, unseen], viewer, {
    mode: "for_you",
    nowMs: NOW,
  });
  assert.equal(ranked[0].post.id, "unseen");
  assert.equal(ranked[1].ranking.seenMultiplier, 0.78);
}

console.log("✅ All LinkedIn + Instagram feed algorithm unit assertions passed!");
