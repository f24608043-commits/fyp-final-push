import { db } from "@/db";
import {
  profiles,
  tutorProfiles,
  posts,
  postHashtags,
  postLikes,
  postComments,
  postBookmarks,
  postViews,
  friendships,
  friendStreaks,
} from "@/db/schema";
import { and, eq, inArray, or, sql } from "drizzle-orm";

export const DEMO_PROFILES = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    email: "sarah.chen.demo@lego.app",
    displayName: "Sarah Chen",
    role: "learner" as const,
    xp: 1250,
    streakCount: 15,
    onboardingDone: true,
    dailyGoalMinutes: 30,
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    email: "alex.rivera.demo@lego.app",
    displayName: "Alex Rivera",
    role: "learner" as const,
    xp: 890,
    streakCount: 7,
    onboardingDone: true,
    dailyGoalMinutes: 20,
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    email: "james.wilson.demo@lego.app",
    displayName: "Dr. James Wilson",
    role: "tutor" as const,
    xp: 5000,
    streakCount: 45,
    onboardingDone: true,
    dailyGoalMinutes: 60,
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
    email: "emily.zhang.demo@lego.app",
    displayName: "Emily Zhang",
    role: "learner" as const,
    xp: 2100,
    streakCount: 22,
    onboardingDone: true,
    dailyGoalMinutes: 45,
  },
  {
    id: "00000000-0000-0000-0000-000000000005",
    email: "michael.brown.demo@lego.app",
    displayName: "Michael Brown",
    role: "learner" as const,
    xp: 650,
    streakCount: 5,
    onboardingDone: true,
    dailyGoalMinutes: 15,
  },
];

// Known real user profile IDs in the workspace DB (if present, they also author realistic posts)
const REAL_USER_POST_TEMPLATES = [
  {
    authorId: "5243362d-3b65-47d3-9e0c-a71253905dff", // Abubuakar
    body: "Just rolled out our LinkedIn + Instagram style hybrid feed ranking! Combining relationship affinity, engagement velocity, freshness decay, and topic matching makes discovering relevant study resources effortless. #nextjs #postgres #systemdesign",
    postType: "milestone" as const,
    visibility: "public" as const,
    hoursAgo: 0.5,
  },
  {
    authorId: "6d4310e5-548a-4b27-bcc2-280a6f9f1729", // hassam (Tutor)
    body: "Hosting an open Q&A office hour tonight on PostgreSQL indexing, Drizzle ORM relations, and avoiding N+1 queries in server actions. Drop your toughest schema questions below! #postgres #drizzle #tutoring #backend",
    postType: "resource" as const,
    visibility: "public" as const,
    hoursAgo: 1.5,
  },
  {
    authorId: "4ed4557b-750f-46de-a53c-6ffedb9ec662", // Test Admin
    body: "Platform community update: We've added post bookmarking, threaded comment replies, reposts, and personalized feed insights! Check out Trending Topics in the sidebar to explore active discussions. #community #learning #productupdate",
    postType: "achievement" as const,
    visibility: "public" as const,
    hoursAgo: 3,
  },
  {
    authorId: "df2718aa-53dc-4524-97af-e3278c7ae813", // Test Learner
    body: "Quick question for the community: when building interactive React forms with Server Actions, do you prefer optimistic UI updates or waiting for revalidation? Trying to nail snappy UX! #react #nextjs #help",
    postType: "question" as const,
    visibility: "public" as const,
    hoursAgo: 5,
  },
  {
    authorId: "53145554-68c2-43e7-84cb-70857a2e121a", // Test Tutor
    body: "Tip for learners preparing for technical interviews: practice explaining your time and space complexity out loud before writing a single line of code. Clarity beats speed every time. #tutoring #algorithms #career",
    postType: "resource" as const,
    visibility: "public" as const,
    hoursAgo: 8,
  },
];

export const DEMO_POSTS = [
  {
    authorId: "00000000-0000-0000-0000-000000000001", // Sarah Chen
    body: "Just completed my first Python lesson! 🐍 The interactive quizzes really helped me understand list comprehensions and loops. #learning #python #beginner",
    postType: "achievement" as const,
    visibility: "public" as const,
    hoursAgo: 2,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"],
  },
  {
    authorId: "00000000-0000-0000-0000-000000000002", // Alex Rivera
    body: "Anyone else struggling with recursion and tree traversal? I've been sketching call stacks on paper and it's finally starting to click. Looking for study buddies! #help #programming #recursion",
    postType: "question" as const,
    visibility: "public" as const,
    hoursAgo: 6,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4"],
  },
  {
    authorId: "00000000-0000-0000-0000-000000000003", // Dr. James Wilson
    body: "New tutoring slots available this weekend! I'm covering JavaScript fundamentals, async/await patterns, and React hooks. Book your session now! #tutoring #javascript #react",
    postType: "resource" as const,
    visibility: "public" as const,
    hoursAgo: 12,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"],
  },
  {
    authorId: "00000000-0000-0000-0000-000000000004", // Emily Zhang
    body: "🎉 Just earned my 'First Steps' badge! 5 lessons completed and counting. The streak milestones really keep me motivated every morning. #achievement #milestone #learning",
    postType: "milestone" as const,
    visibility: "public" as const,
    hoursAgo: 18,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4"],
  },
  {
    authorId: "00000000-0000-0000-0000-000000000005", // Michael Brown
    body: "Found this amazing visual guide for learning data structures (stacks, queues, and hash maps). Highly recommend bookmarking it for revision! #resource #learning #datastructures",
    postType: "resource" as const,
    visibility: "public" as const,
    hoursAgo: 24,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4"],
  },
  {
    authorId: "00000000-0000-0000-0000-000000000001", // Sarah Chen
    body: "Day 15 of my learning streak! 📈 Consistency is key — even 20 minutes a day compounds fast. Anyone want to join a weekend study group? #streak #consistency #studygroup",
    postType: "general" as const,
    visibility: "connections" as const,
    hoursAgo: 30,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4"],
  },
  {
    authorId: "00000000-0000-0000-0000-000000000003", // Dr. James Wilson
    body: "Great session with my students today! We covered modern CSS layout systems (Grid + Flexbox) and responsive design. Remember: mobile-first approach saves hours of debugging! #tutoring #css #webdev",
    postType: "general" as const,
    visibility: "public" as const,
    hoursAgo: 36,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4"],
  },
  {
    authorId: "00000000-0000-0000-0000-000000000002", // Alex Rivera
    body: "Finally understood async/await and Promise.all in JavaScript! The visual execution-order walkthrough made all the difference. #javascript #async #breakthrough",
    postType: "achievement" as const,
    visibility: "public" as const,
    hoursAgo: 42,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4"],
  },
  {
    authorId: "00000000-0000-0000-0000-000000000004", // Emily Zhang
    body: "Looking for recommendations on best practices for PostgreSQL database design and composite indexes. Building my first full-stack project and want to get it right. #help #database #fullstack",
    postType: "question" as const,
    visibility: "public" as const,
    hoursAgo: 48,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4"],
  },
  {
    authorId: "00000000-0000-0000-0000-000000000005", // Michael Brown
    body: "Just joined the platform and already loving it! The community here is so supportive. Shoutout to everyone who answered my first question! #community #newbie #grateful",
    postType: "general" as const,
    visibility: "public" as const,
    hoursAgo: 54,
    mediaUrls: ["https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4"],
  },
];

function extractHashtags(body: string): string[] {
  const regex = /#(\w+)/g;
  const tags = new Set<string>();
  let m;
  while ((m = regex.exec(body)) !== null) {
    tags.add(m[1].toLowerCase());
  }
  return Array.from(tags);
}

export async function runSeedDemoProfiles() {
  let createdCount = 0;
  let updatedCount = 0;

  for (const profile of DEMO_PROFILES) {
    // Ensure corresponding auth.users row exists so profiles_id_fkey is satisfied
    const userMeta = JSON.stringify({
      display_name: profile.displayName,
      role: profile.role,
    });
    const appMeta = JSON.stringify({ provider: "email", providers: ["email"] });

    await db.execute(sql`
      INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at
      )
      VALUES (
        '00000000-0000-0000-0000-000000000000'::uuid,
        ${profile.id}::uuid,
        'authenticated',
        'authenticated',
        ${profile.email},
        NOW(),
        ${appMeta}::jsonb,
        ${userMeta}::jsonb,
        NOW(),
        NOW()
      )
      ON CONFLICT (id) DO NOTHING
    `);

    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.id, profile.id))
      .limit(1);

    if (existing) {
      await db
        .update(profiles)
        .set({
          displayName: profile.displayName,
          role: profile.role,
          xp: profile.xp,
          streakCount: profile.streakCount,
          onboardingDone: profile.onboardingDone,
          dailyGoalMinutes: profile.dailyGoalMinutes,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, profile.id));
      updatedCount++;
    } else {
      await db.insert(profiles).values({
        id: profile.id,
        displayName: profile.displayName,
        role: profile.role,
        xp: profile.xp,
        streakCount: profile.streakCount,
        onboardingDone: profile.onboardingDone,
        dailyGoalMinutes: profile.dailyGoalMinutes,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      createdCount++;
    }
  }

  // Ensure Dr. James Wilson has a tutor_profiles row for creator authority signals
  const drWilsonId = "00000000-0000-0000-0000-000000000003";
  const [existingTutor] = await db
    .select({ id: tutorProfiles.id })
    .from(tutorProfiles)
    .where(eq(tutorProfiles.tutorId, drWilsonId))
    .limit(1);

  if (!existingTutor) {
    await db.insert(tutorProfiles).values({
      tutorId: drWilsonId,
      bio: "Computer Science mentor specializing in JavaScript, React, Python, and scalable system design.",
      subjects: ["JavaScript", "React", "Python", "System Design", "Databases"],
      rating: 5,
      totalSessions: 42,
      experienceYears: 8,
      isActive: true,
    });
  }

  return {
    success: true,
    createdCount,
    updatedCount,
    message: `Created ${createdCount} new profiles, updated ${updatedCount} existing profiles`,
  };
}

export async function runSeedDemoPosts() {
  await runSeedDemoProfiles();

  const candidateIds = Array.from(
    new Set([
      ...DEMO_PROFILES.map((p) => p.id),
      ...REAL_USER_POST_TEMPLATES.map((p) => p.authorId),
    ])
  );

  const existingProfiles = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(inArray(profiles.id, candidateIds));
  const validProfileSet = new Set(existingProfiles.map((p) => p.id));

  const allSeedSpecs = [
    ...REAL_USER_POST_TEMPLATES.filter((p) => validProfileSet.has(p.authorId)),
    ...DEMO_POSTS.filter((p) => validProfileSet.has(p.authorId)),
  ];

  let createdCount = 0;
  const seededPostIds: string[] = [];

  for (const spec of allSeedSpecs) {
    const [existingPost] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(
        and(
          eq(posts.authorId, spec.authorId),
          eq(posts.body, spec.body),
          eq(posts.isDeleted, false)
        )
      )
      .limit(1);

    if (existingPost) {
      seededPostIds.push(existingPost.id);
      continue;
    }

    const createdAt = new Date(Date.now() - spec.hoursAgo * 60 * 60 * 1000);
    const [newPost] = await db
      .insert(posts)
      .values({
        authorId: spec.authorId,
        body: spec.body,
        postType: spec.postType,
        visibility: spec.visibility,
        mediaUrls: (spec as any).mediaUrls || null,
        isDeleted: false,
        createdAt,
        updatedAt: createdAt,
      })
      .returning();

    seededPostIds.push(newPost.id);
    createdCount++;

    const tags = extractHashtags(spec.body);
    if (tags.length > 0) {
      await db.insert(postHashtags).values(
        tags.map((tag) => ({
          postId: newPost.id,
          tag,
          createdAt,
        }))
      );
    }
  }

  // Seed friendships between real active users and demo users so Network & For You feeds both thrive
  const realIds = REAL_USER_POST_TEMPLATES.map((p) => p.authorId).filter((id) =>
    validProfileSet.has(id)
  );
  const demoIds = DEMO_PROFILES.map((p) => p.id).filter((id) => validProfileSet.has(id));

  let friendshipsCreated = 0;
  const friendshipPairs: [string, string, number][] = [];

  // Connect each real user to 3 demo users (Sarah Chen, Dr. James Wilson, Emily Zhang)
  for (const realId of realIds) {
    for (const [idx, demoId] of demoIds.slice(0, 3).entries()) {
      friendshipPairs.push([realId, demoId, (idx + 1) * 4]);
    }
  }
  // Connect demo users among themselves
  if (demoIds.length >= 4) {
    friendshipPairs.push([demoIds[0], demoIds[1], 7]);
    friendshipPairs.push([demoIds[0], demoIds[2], 12]);
    friendshipPairs.push([demoIds[2], demoIds[3], 9]);
  }

  for (const [u1, u2, streakDays] of friendshipPairs) {
    if (u1 === u2) continue;
    const [existing] = await db
      .select({ id: friendships.id })
      .from(friendships)
      .where(
        or(
          and(eq(friendships.requesterId, u1), eq(friendships.addresseeId, u2)),
          and(eq(friendships.requesterId, u2), eq(friendships.addresseeId, u1))
        )
      )
      .limit(1);

    if (!existing) {
      const [inserted] = await db
        .insert(friendships)
        .values({
          requesterId: u1,
          addresseeId: u2,
          status: "accepted",
        })
        .returning();
      await db
        .insert(friendStreaks)
        .values({
          friendshipId: inserted.id,
          streakCount: streakDays,
        })
        .onConflictDoNothing();
      friendshipsCreated++;
    }
  }

  // Seed realistic engagement (likes, comments + replies, bookmarks, views) on seeded posts
  const engagers = [...demoIds, ...realIds];
  let likesAdded = 0;
  let commentsAdded = 0;
  let bookmarksAdded = 0;

  const sampleComments = [
    "Love this! Keeping consistent every day makes a huge difference.",
    "Great tip — bookmarking this for my weekend study session!",
    "I had the exact same question last week. Happy to pair up and review!",
    "Congrats on the milestone! Keep the streak alive 🔥",
  ];

  for (let idx = 0; idx < seededPostIds.length; idx++) {
    const postId = seededPostIds[idx];

    // Likes: vary between 2 and 5 likes so engagement velocity differs naturally
    const likeTarget = Math.min(engagers.length, 2 + (idx % 4));
    for (let j = 0; j < likeTarget; j++) {
      const likerId = engagers[(idx + j) % engagers.length];
      const res = await db
        .insert(postLikes)
        .values({ postId, userId: likerId })
        .onConflictDoNothing()
        .returning({ postId: postLikes.postId });
      if (res.length > 0) likesAdded++;
    }

    // Bookmarks on resource & milestone posts
    if (idx % 2 === 0 && engagers.length >= 2) {
      const saverId = engagers[(idx + 1) % engagers.length];
      const res = await db
        .insert(postBookmarks)
        .values({ postId, userId: saverId })
        .onConflictDoNothing()
        .returning({ postId: postBookmarks.postId });
      if (res.length > 0) bookmarksAdded++;
    }

    // Views (impressions)
    for (let v = 0; v < Math.min(engagers.length, 4 + (idx % 3)); v++) {
      const viewerId = engagers[(idx + v) % engagers.length];
      await db
        .insert(postViews)
        .values({
          postId,
          userId: viewerId,
          viewCount: 1 + (v % 3),
        })
        .onConflictDoNothing();
    }

    // Comments (leave some question posts with 0 comments so unanswered question boost triggers too!)
    const existingComments = await db
      .select({ id: postComments.id })
      .from(postComments)
      .where(eq(postComments.postId, postId))
      .limit(1);

    if (existingComments.length === 0 && idx % 3 !== 1 && engagers.length >= 2) {
      const commenterId = engagers[(idx + 2) % engagers.length];
      const [parent] = await db
        .insert(postComments)
        .values({
          postId,
          authorId: commenterId,
          body: sampleComments[idx % sampleComments.length],
        })
        .returning();
      commentsAdded++;

      // Add a threaded reply on high-engagement posts
      if (idx < 4 && engagers.length >= 3) {
        const replierId = engagers[(idx + 3) % engagers.length];
        await db.insert(postComments).values({
          postId,
          authorId: replierId,
          parentCommentId: parent.id,
          body: "Totally agree — this helped me level up this week too!",
        });
        commentsAdded++;
      }
    }
  }

  return {
    success: true,
    createdCount,
    friendshipsCreated,
    likesAdded,
    commentsAdded,
    bookmarksAdded,
    message: `Seeded ${createdCount} new posts, ${friendshipsCreated} friendships, ${likesAdded} likes, ${commentsAdded} comments, ${bookmarksAdded} bookmarks.`,
  };
}
