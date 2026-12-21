export type FeedPostType = "general" | "achievement" | "resource" | "milestone" | "question";
export type PostVisibility = "public" | "connections" | "group";
export type FeedMode = "for_you" | "following" | "recent" | "saved";

export type RelationshipTier =
  | "self"
  | "friend"
  | "tutor_enrollment"
  | "group_peer"
  | "second_degree"
  | "community";

export interface ViewerContext {
  userId: string;
  role: "learner" | "tutor" | "admin";
  friendIds: Set<string>;
  friendStreaks: Map<string, number>; // friendId -> streakCount
  tutorConnectionIds: Set<string>; // accepted tutor<->learner connections
  groupPeerIds: Set<string>;
  secondDegreeIds: Set<string>;
  blockedUserIds: Set<string>;
  /** Weighted interaction affinity toward specific authors (likes/comments/bookmarks/DMs) */
  authorAffinityCounts: Map<string, number>;
  /** Viewer's topic/hashtag affinity map: lowercase tag -> weight */
  interestHashtags: Map<string, number>;
  /** Viewer's preferred post types: postType -> normalized preference [0..1] */
  preferredPostTypes: Map<FeedPostType, number>;
  /** Subject keywords from enrolled courses or tutor subjects */
  subjectKeywords: Set<string>;
}

export interface CandidatePost {
  id: string;
  authorId: string;
  body: string;
  mediaUrls: string[] | null;
  postType: FeedPostType;
  visibility: PostVisibility;
  repostOfId: string | null;
  referenceBadgeId: string | null;
  createdAt: Date;
  author: {
    id: string;
    displayName: string | null;
    avatarUrl: string | null;
    role: "learner" | "tutor" | "admin";
    xp?: number;
    streakCount?: number;
    tutorRating?: number | null;
    tutorSessions?: number | null;
  };
  likeCount: number;
  commentCount: number;
  uniqueCommenterCount: number;
  bookmarkCount: number;
  repostCount: number;
  viewCount: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  hashtags: string[];
  /** Whether viewer has previously seen this post, and when */
  viewerLastViewedAt: Date | null;
}

export interface ScoreBreakdown {
  totalScore: number; // 0..100+ (with immediate self-post pin possible)
  baseScore: number; // 0..100 before re-rank diversity & recency pin
  relationship: number; // 0..1
  engagement: number; // 0..1
  freshness: number; // 0..1
  relevance: number; // 0..1
  authority: number; // 0..1
  quality: number; // 0..1
  seenMultiplier: number;
  diversityMultiplier: number;
  relationshipTier: RelationshipTier;
  rankReason: string;
}

export interface RankedPost<T extends CandidatePost = CandidatePost> {
  post: T;
  ranking: ScoreBreakdown;
}

export const ALGORITHM_WEIGHTS = {
  relationship: 0.26,
  engagement: 0.24,
  freshness: 0.22,
  relevance: 0.13,
  authority: 0.08,
  quality: 0.07,
} as const;

const HALF_LIFE_HOURS: Record<FeedPostType, number> = {
  resource: 54,
  milestone: 48,
  achievement: 42,
  general: 36,
  question: 30,
};

const TIER_BASE_SCORE: Record<RelationshipTier, number> = {
  self: 1.0,
  friend: 0.85,
  tutor_enrollment: 0.80,
  group_peer: 0.70,
  second_degree: 0.45,
  community: 0.15,
};

function clamp01(v: number): number {
  if (Number.isNaN(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function resolveRelationshipTier(
  viewer: ViewerContext,
  authorId: string
): RelationshipTier {
  if (authorId === viewer.userId) return "self";
  if (viewer.friendIds.has(authorId)) return "friend";
  if (viewer.tutorConnectionIds.has(authorId)) return "tutor_enrollment";
  if (viewer.groupPeerIds.has(authorId)) return "group_peer";
  if (viewer.secondDegreeIds.has(authorId)) return "second_degree";
  return "community";
}

/**
 * 1. Relationship & Graph Closeness Score [0..1]
 * Combines LinkedIn connection degree / tutor-mentor link + Instagram interaction affinity.
 */
export function computeRelationshipScore(
  viewer: ViewerContext,
  authorId: string
): { score: number; tier: RelationshipTier } {
  const tier = resolveRelationshipTier(viewer, authorId);
  let baseTier = TIER_BASE_SCORE[tier];

  if (tier === "friend") {
    const streak = viewer.friendStreaks.get(authorId) || 0;
    baseTier += 0.05 * clamp01(streak / 7);
  }

  const rawAffinity = viewer.authorAffinityCounts.get(authorId) || 0;
  const affinityNorm = clamp01(Math.log1p(rawAffinity) / Math.log1p(25));

  const score = clamp01(0.65 * Math.min(1, baseTier) + 0.35 * affinityNorm);
  return { score, tier };
}

/**
 * 2. Weighted Engagement & Golden-Hour Velocity Score [0..1]
 * Instagram weights saves/shares far higher than passive likes; LinkedIn rewards conversation depth.
 */
export function computeEngagementScore(
  post: CandidatePost,
  ageHours: number
): number {
  const safeViews = Math.max(0, post.viewCount);
  const viewContribution = Math.min(4, safeViews * 0.02);

  const weightedEngagement =
    post.likeCount * 1.0 +
    post.commentCount * 3.0 +
    post.uniqueCommenterCount * 0.5 +
    post.bookmarkCount * 4.0 +
    post.repostCount * 4.5 +
    viewContribution;

  const volumeScore = clamp01(Math.log1p(weightedEngagement) / Math.log1p(60));

  // Early traction velocity (Golden Hour signal)
  const velocity = weightedEngagement / Math.pow(Math.max(0, ageHours) + 2, 0.85);
  const velocityScore = clamp01(1 - Math.exp(-velocity / 2.5));

  // Quality engagement rate when sufficient impressions exist
  let engagementRateScore = volumeScore * 0.6;
  if (safeViews >= 5) {
    const intentActions =
      post.likeCount +
      post.commentCount * 2 +
      (post.bookmarkCount + post.repostCount) * 3;
    const rate = intentActions / Math.max(safeViews, 10);
    engagementRateScore = clamp01(rate / 0.35);
  }

  return clamp01(0.45 * volumeScore + 0.35 * velocityScore + 0.20 * engagementRateScore);
}

/**
 * 3. Freshness / Time Decay Score [0..1]
 * Exponential half-life curve tuned per post type.
 */
export function computeFreshnessScore(
  postType: FeedPostType,
  ageHours: number
): number {
  const safeAge = Math.max(0, ageHours);
  const halfLife = HALF_LIFE_HOURS[postType] ?? 36;
  return clamp01(Math.exp((-Math.LN2 * safeAge) / halfLife));
}

/**
 * 4. Interest, Topic & Hashtag Relevance Score [0..1]
 * Matches post hashtags, subject keywords, and viewer's historical postType affinities.
 */
export function computeRelevanceScore(
  viewer: ViewerContext,
  post: CandidatePost,
  ageHours: number
): { score: number; matchedTag: string | null } {
  let hashtagScore = 0;
  let matchedTag: string | null = null;
  let bestTagWeight = 0;

  if (post.hashtags.length > 0 && viewer.interestHashtags.size > 0) {
    let matchedWeightSum = 0;
    for (const rawTag of post.hashtags) {
      const tag = rawTag.toLowerCase();
      const w = viewer.interestHashtags.get(tag) || 0;
      if (w > 0) {
        matchedWeightSum += w;
        if (w > bestTagWeight) {
          bestTagWeight = w;
          matchedTag = tag;
        }
      }
    }
    hashtagScore = clamp01(matchedWeightSum / (post.hashtags.length * 3 + 2));
  }

  // Course / tutoring subject keyword overlap in body or hashtags
  let subjectScore = 0;
  if (viewer.subjectKeywords.size > 0) {
    const bodyLower = post.body.toLowerCase();
    let hits = 0;
    for (const kw of viewer.subjectKeywords) {
      if (kw.length >= 2 && bodyLower.includes(kw)) {
        hits++;
      }
    }
    subjectScore = clamp01(hits / 2);
  }

  const typePref = viewer.preferredPostTypes.get(post.postType) ?? 0.35;

  // LinkedIn community Q&A boost: unanswered recent questions get surfaced to knowledgeable peers/tutors
  let unansweredQuestionBoost = 0;
  if (post.postType === "question" && post.commentCount === 0 && ageHours <= 48) {
    unansweredQuestionBoost = viewer.role === "tutor" ? 0.22 : 0.14;
  }

  const combined =
    0.48 * hashtagScore +
    0.24 * subjectScore +
    0.28 * clamp01(typePref) +
    unansweredQuestionBoost;

  return { score: clamp01(combined), matchedTag };
}

/**
 * 5. Creator Authority & Credibility Score [0..1]
 * Rewards consistent learners, high XP contributors, and active verified tutors.
 */
export function computeAuthorityScore(post: CandidatePost): number {
  const xp = Math.max(0, post.author.xp ?? 0);
  const streak = Math.max(0, post.author.streakCount ?? 0);

  const xpNorm = clamp01(Math.log1p(xp) / Math.log1p(5000));
  const streakNorm = clamp01(streak / 30);

  let roleCredibility = 0.1;
  if (post.author.role === "tutor") {
    const rating = post.author.tutorRating ?? 4;
    const sessions = post.author.tutorSessions ?? 0;
    roleCredibility = clamp01(0.45 + 0.30 * (rating / 5) + 0.25 * Math.min(1, sessions / 20));
  } else if (post.author.role === "admin") {
    roleCredibility = 0.35;
  }

  return clamp01(0.45 * xpNorm + 0.30 * streakNorm + 0.25 * roleCredibility);
}

/**
 * 6. Content Quality & Format Richness Score [0..1]
 * Proxies LinkedIn dwell-time value & Instagram visual/media richness while penalizing spam.
 */
export function computeQualityScore(post: CandidatePost): number {
  const trimmedLen = post.body.trim().length;

  // Penalize stub/noise posts (< 20 chars), reward thoughtful posts (80..700 chars)
  let lengthScore = 0.25;
  if (trimmedLen < 20) {
    lengthScore = 0.10;
  } else if (trimmedLen < 80) {
    lengthScore = 0.45;
  } else if (trimmedLen <= 700) {
    lengthScore = 0.85;
  } else {
    lengthScore = 0.72;
  }

  const mediaBoost = post.mediaUrls && post.mediaUrls.length > 0 ? 0.22 : 0;
  const badgeBoost = post.referenceBadgeId ? 0.12 : 0;
  const repostCommentaryBoost = post.repostOfId && trimmedLen >= 30 ? 0.08 : 0;

  // Hashtag hygiene (LinkedIn anti-stuffing rule)
  const tagCount = post.hashtags.length;
  let tagQuality = 0;
  if (tagCount >= 1 && tagCount <= 5) {
    tagQuality = 0.15;
  } else if (tagCount > 8) {
    tagQuality = -0.18;
  }

  return clamp01(
    0.65 * lengthScore + mediaBoost + badgeBoost + repostCommentaryBoost + tagQuality
  );
}

function deriveRankReason(
  tier: RelationshipTier,
  post: CandidatePost,
  engagementScore: number,
  freshnessScore: number,
  matchedTag: string | null,
  ageMinutes: number
): string {
  if (tier === "self" && ageMinutes <= 15) {
    return "Your recent post";
  }
  if (tier === "friend") {
    return engagementScore >= 0.55 ? "Popular with your friend" : "From your connection";
  }
  if (tier === "tutor_enrollment") {
    return post.author.role === "tutor" ? "From your tutor" : "From your student";
  }
  if (tier === "group_peer") {
    return "From your study group";
  }
  if (matchedTag) {
    return `Matches #${matchedTag}`;
  }
  if (post.postType === "question" && post.commentCount === 0 && freshnessScore > 0.4) {
    return "Needs community answers";
  }
  if (post.author.role === "tutor" && post.postType === "resource") {
    return "Recommended tutor resource";
  }
  if (engagementScore >= 0.55) {
    return "Trending in community";
  }
  if (tier === "second_degree") {
    return "2nd-degree network";
  }
  return "Recommended for you";
}

/**
 * Full LinkedIn + Instagram Hybrid Ranking Pipeline:
 * 1. Filters out blocked authors and enforces visibility boundaries.
 * 2. Computes 6-signal weighted score + seen-post dampening + immediate self-post freshness pin.
 * 3. Runs greedy diversity re-ranking so no single author or post type dominates consecutive slots.
 */
export function rankFeedPosts<T extends CandidatePost>(
  candidates: T[],
  viewer: ViewerContext,
  options: {
    mode?: FeedMode;
    nowMs?: number;
  } = {}
): RankedPost<T>[] {
  const mode = options.mode ?? "for_you";
  const nowMs = options.nowMs ?? Date.now();

  // Stage 1: Safety & Visibility Gate
  const eligible = candidates.filter((post) => {
    if (viewer.blockedUserIds.has(post.authorId)) return false;

    if (post.authorId === viewer.userId) return true;

    const isNetworkMember =
      viewer.friendIds.has(post.authorId) ||
      viewer.tutorConnectionIds.has(post.authorId) ||
      viewer.groupPeerIds.has(post.authorId);

    if (mode === "following" && !isNetworkMember) {
      return false;
    }

    if (post.visibility === "connections" && !isNetworkMember) {
      return false;
    }
    if (post.visibility === "group" && !viewer.groupPeerIds.has(post.authorId) && !viewer.tutorConnectionIds.has(post.authorId)) {
      return false;
    }

    return true;
  });

  if (mode === "recent") {
    const chrono = [...eligible].sort((a, b) => {
      const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
      if (timeDiff !== 0) return timeDiff;
      return b.id.localeCompare(a.id);
    });

    return chrono.map((post) => {
      const ageHours = Math.max(0, (nowMs - post.createdAt.getTime()) / (1000 * 60 * 60));
      const { score: relScore, tier } = computeRelationshipScore(viewer, post.authorId);
      const engScore = computeEngagementScore(post, ageHours);
      const freshScore = computeFreshnessScore(post.postType, ageHours);
      const { score: relvScore } = computeRelevanceScore(viewer, post, ageHours);
      const authScore = computeAuthorityScore(post);
      const qualScore = computeQualityScore(post);
      return {
        post,
        ranking: {
          totalScore: Number((freshScore * 100).toFixed(2)),
          baseScore: Number((freshScore * 100).toFixed(2)),
          relationship: relScore,
          engagement: engScore,
          freshness: freshScore,
          relevance: relvScore,
          authority: authScore,
          quality: qualScore,
          seenMultiplier: 1,
          diversityMultiplier: 1,
          relationshipTier: tier,
          rankReason: "Latest post",
        },
      };
    });
  }

  // Stage 2: Precision Multi-Factor Scoring
  const scored = eligible.map((post) => {
    const ageMs = Math.max(0, nowMs - post.createdAt.getTime());
    const ageHours = ageMs / (1000 * 60 * 60);
    const ageMinutes = ageMs / (1000 * 60);

    const { score: relationship, tier } = computeRelationshipScore(viewer, post.authorId);
    const engagement = computeEngagementScore(post, ageHours);
    const freshness = computeFreshnessScore(post.postType, ageHours);
    const { score: relevance, matchedTag } = computeRelevanceScore(viewer, post, ageHours);
    const authority = computeAuthorityScore(post);
    const quality = computeQualityScore(post);

    const weightedSum =
      ALGORITHM_WEIGHTS.relationship * relationship +
      ALGORITHM_WEIGHTS.engagement * engagement +
      ALGORITHM_WEIGHTS.freshness * freshness +
      ALGORITHM_WEIGHTS.relevance * relevance +
      ALGORITHM_WEIGHTS.authority * authority +
      ALGORITHM_WEIGHTS.quality * quality;

    const baseScore = weightedSum * 100;

    // Already-seen dampening: if seen > 1h ago and viewer didn't like or bookmark it, gently demote
    let seenMultiplier = 1.0;
    if (
      post.viewerLastViewedAt &&
      !post.likedByMe &&
      !post.bookmarkedByMe &&
      post.authorId !== viewer.userId
    ) {
      const seenAgeHours = (nowMs - post.viewerLastViewedAt.getTime()) / (1000 * 60 * 60);
      if (seenAgeHours >= 1) {
        seenMultiplier = 0.78;
      }
    }

    // Immediate self-post freshness pin (guarantees newly authored posts appear at top immediately)
    const selfPinBonus = post.authorId === viewer.userId && ageMinutes <= 10 ? 35 : 0;

    const preDiversityScore = baseScore * seenMultiplier + selfPinBonus;
    const rankReason = deriveRankReason(tier, post, engagement, freshness, matchedTag, ageMinutes);

    return {
      post,
      preDiversityScore,
      breakdown: {
        totalScore: preDiversityScore,
        baseScore: Number(baseScore.toFixed(2)),
        relationship: Number(relationship.toFixed(3)),
        engagement: Number(engagement.toFixed(3)),
        freshness: Number(freshness.toFixed(3)),
        relevance: Number(relevance.toFixed(3)),
        authority: Number(authority.toFixed(3)),
        quality: Number(quality.toFixed(3)),
        seenMultiplier,
        diversityMultiplier: 1.0,
        relationshipTier: tier,
        rankReason,
      },
      ageMinutes,
    };
  });

  // Stage 3: Greedy Diversity Re-Ranking (Author Fatigue & Format Variety)
  const distinctAuthors = new Set(scored.map((s) => s.post.authorId)).size;
  const applyDiversity = distinctAuthors >= 3;

  const remaining = [...scored];
  const ranked: RankedPost<T>[] = [];
  const authorCounts = new Map<string, number>();

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestEffectiveScore = -Infinity;
    let bestDivMultiplier = 1.0;

    const lastType = ranked.length > 0 ? ranked[ranked.length - 1].post.postType : null;
    const secondLastType = ranked.length > 1 ? ranked[ranked.length - 2].post.postType : null;

    for (let i = 0; i < remaining.length; i++) {
      const item = remaining[i];
      let divMultiplier = 1.0;

      // Never suppress a brand-new (<10m) self-post
      const isFreshSelfPost =
        item.post.authorId === viewer.userId && item.ageMinutes <= 10;

      if (applyDiversity && !isFreshSelfPost) {
        const priorFromAuthor = authorCounts.get(item.post.authorId) || 0;
        if (priorFromAuthor > 0) {
          divMultiplier *= Math.pow(0.65, priorFromAuthor);
        }
        if (lastType === item.post.postType && secondLastType === item.post.postType) {
          divMultiplier *= 0.88;
        }
      }

      const effectiveScore = item.preDiversityScore * divMultiplier;
      if (
        effectiveScore > bestEffectiveScore ||
        (effectiveScore === bestEffectiveScore &&
          item.post.createdAt.getTime() > remaining[bestIdx].post.createdAt.getTime())
      ) {
        bestEffectiveScore = effectiveScore;
        bestIdx = i;
        bestDivMultiplier = divMultiplier;
      }
    }

    const [chosen] = remaining.splice(bestIdx, 1);
    authorCounts.set(
      chosen.post.authorId,
      (authorCounts.get(chosen.post.authorId) || 0) + 1
    );

    ranked.push({
      post: chosen.post,
      ranking: {
        ...chosen.breakdown,
        diversityMultiplier: Number(bestDivMultiplier.toFixed(3)),
        totalScore: Number(bestEffectiveScore.toFixed(2)),
      },
    });
  }

  return ranked;
}
