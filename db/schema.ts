import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  boolean,
  date,
  timestamp,
  smallint,
  jsonb,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ── 1. ENUMS ──────────────────────────────────────────────
export const userRoleEnum = pgEnum("user_role", ["learner", "tutor", "admin"]);
export const lessonStatusEnum = pgEnum("lesson_status", ["locked", "in_progress", "completed"]);
export const badgeCriteriaEnum = pgEnum("badge_criteria_type", [
  "first_lesson",
  "lessons_completed",
  "course_complete",
  "streak_days",
  "xp_earned",
]);
export const friendshipStatusEnum = pgEnum("friendship_status", [
  "pending",
  "accepted",
  "rejected",
  "blocked",
]);
export const sessionStatusEnum = pgEnum("session_status", [
  "requested",
  "confirmed",
  "declined",
  "cancelled",
  "completed",
  "no_show",
]);

// ── 2. PROFILES (Extends Supabase auth.users) ─────────────
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  role: userRoleEnum("role").notNull().default("learner"),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  xp: integer("xp").notNull().default(0),
  streakCount: integer("streak_count").notNull().default(0),
  lastActiveDate: date("last_active_date"),
  onboardingDone: boolean("onboarding_done").notNull().default(false),
  dailyGoalMinutes: integer("daily_goal_minutes").notNull().default(15),
  // Extended fields for ranking system
  rankLevel: integer("rank_level").default(1),
  rankPoints: integer("rank_points").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 3. COURSES ────────────────────────────────────────────
export const courses = pgTable("courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  description: text("description"),
  coverUrl: text("cover_url"),
  isPublished: boolean("is_published").notNull().default(false),
  createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 4. UNITS ──────────────────────────────────────────────
export const units = pgTable(
  "units",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    orderIndex: integer("order_index").notNull().default(0),
    badgeId: uuid("badge_id").references(() => badges.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 5. LESSONS ────────────────────────────────────────────
export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    youtubeVideoId: text("youtube_video_id").notNull(),
    orderIndex: integer("order_index").notNull().default(0),
    xpReward: integer("xp_reward").notNull().default(10),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 6. CHALLENGES ─────────────────────────────────────────
export const challenges = pgTable("challenges", {
  id: uuid("id").primaryKey().defaultRandom(),
  lessonId: uuid("lesson_id")
    .notNull()
    .references(() => lessons.id, { onDelete: "cascade" }),
  questionText: text("question_text").notNull(),
  points: integer("points").notNull().default(1),
  orderIndex: integer("order_index").notNull().default(0),
  isPublished: boolean("is_published").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 7. CHALLENGE_OPTIONS ──────────────────────────────────
export const challengeOptions = pgTable("challenge_options", {
  id: uuid("id").primaryKey().defaultRandom(),
  challengeId: uuid("challenge_id")
    .notNull()
    .references(() => challenges.id, { onDelete: "cascade" }),
  optionText: text("option_text").notNull(),
  isCorrect: boolean("is_correct").notNull().default(false),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 8. ENROLLMENTS ────────────────────────────────────────
export const enrollments = pgTable(
  "enrollments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    isActive: boolean("is_active").notNull().default(true),
    placementAnswer: text("placement_answer"),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 9. USER_PROGRESS ──────────────────────────────────────
export const userProgress = pgTable(
  "user_progress",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    status: lessonStatusEnum("status").notNull().default("locked"),
    score: integer("score"),
    attempts: integer("attempts").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 10. BADGES ────────────────────────────────────────────
export const badges = pgTable("badges", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  iconUrl: text("icon_url"),
  category: text("category"), // academic, behavior, participation, etc.
  criteriaType: badgeCriteriaEnum("criteria_type").notNull(),
  criteriaValue: integer("criteria_value").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 11. USER_BADGES ───────────────────────────────────────
export const userBadges = pgTable(
  "user_badges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    badgeId: uuid("badge_id")
      .notNull()
      .references(() => badges.id, { onDelete: "cascade" }),
    awardedByTutorId: uuid("awarded_by_tutor_id").references(() => profiles.id, { onDelete: "set null" }),
    context: text("context"), // Optional context for why badge was awarded
    awardedAt: timestamp("awarded_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 12. DAILY_ACTIVITY_LOG ────────────────────────────────
export const dailyActivityLog = pgTable(
  "daily_activity_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    activityDate: date("activity_date").notNull().default(sql`CURRENT_DATE`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 13. FRIENDSHIPS ───────────────────────────────────────
export const friendships = pgTable(
  "friendships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requesterId: uuid("requester_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    addresseeId: uuid("addressee_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    status: friendshipStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 14. FRIEND_STREAKS ────────────────────────────────────
export const friendStreaks = pgTable("friend_streaks", {
  id: uuid("id").primaryKey().defaultRandom(),
  friendshipId: uuid("friendship_id")
    .notNull()
    .references(() => friendships.id, { onDelete: "cascade" }),
  streakCount: integer("streak_count").notNull().default(0),
  lastSharedDate: date("last_shared_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 15. TUTOR_PROFILES ────────────────────────────────────
export const tutorProfiles = pgTable("tutor_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  tutorId: uuid("tutor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  bio: text("bio"),
  subjects: text("subjects").array(), // Array of subjects/units they teach
  hourlyRate: integer("hourly_rate"), // Nullable if free
  timezone: text("timezone").notNull().default("UTC"),
  isActive: boolean("is_active").notNull().default(true),
  rating: integer("rating").default(0), // 0-5 scale
  totalSessions: integer("total_sessions").default(0),
  // Extended fields for ranking system
  experienceYears: integer("experience_years").default(0),
  rankLevel: integer("rank_level").default(1),
  rankPoints: integer("rank_points").default(0),
  totalLearners: integer("total_learners").default(0),
  activeLearners: integer("active_learners").default(0),
  badgesAwardedCount: integer("badges_awarded_count").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 16. TUTOR_AVAILABILITY ────────────────────────────────
export const tutorAvailability = pgTable("tutor_availability", {
  id: uuid("id").primaryKey().defaultRandom(),
  tutorId: uuid("tutor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  dayOfWeek: smallint("day_of_week").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 17. TUTOR_SESSIONS ────────────────────────────────────
export const tutorSessions = pgTable("tutor_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  learnerId: uuid("learner_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  tutorId: uuid("tutor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  courseId: uuid("course_id").references(() => courses.id, { onDelete: "set null" }),
  type: text("type").notNull().default("one_to_one"), // "one_to_one" or "group"
  title: text("title"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  durationMins: integer("duration_mins").notNull().default(60),
  status: sessionStatusEnum("status").notNull().default("requested"),
  jitsiRoomId: text("jitsi_room_id"),
  meetingUrl: text("meeting_url"),
  notes: text("notes"),
  recordingUrl: text("recording_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 18. SESSION_NOTES ──────────────────────────────────────
export const sessionNotesEnum = pgEnum("session_notes_visibility", ["private_tutor", "shared"]);

export const sessionNotes = pgTable("session_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => tutorSessions.id, { onDelete: "cascade" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  noteText: text("note_text").notNull(),
  visibility: sessionNotesEnum("visibility").notNull().default("shared"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 19. SESSION_REQUESTS ───────────────────────────────────
export const sessionRequestStatusEnum = pgEnum("session_request_status", ["pending", "accepted", "declined"]);

export const sessionRequests = pgTable("session_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  learnerId: uuid("learner_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  tutorId: uuid("tutor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  requestedSlots: jsonb("requested_slots").notNull(), // Array of requested time slots
  status: sessionRequestStatusEnum("status").notNull().default("pending"),
  message: text("message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 20. TUTOR_ENROLLMENTS (Tutor-Student Relationships) ─────
export const tutorEnrollmentStatusEnum = pgEnum("tutor_enrollment_status", ["pending", "accepted", "rejected", "removed"]);

export const tutorEnrollments = pgTable(
  "tutor_enrollments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tutorId: uuid("tutor_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    learnerId: uuid("learner_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    status: tutorEnrollmentStatusEnum("status").notNull().default("pending"),
    message: text("message"), // Optional message from learner
    startedAt: timestamp("started_at", { withTimezone: true }), // When enrollment was accepted
    endedAt: timestamp("ended_at", { withTimezone: true }), // When enrollment ended
    metadata: jsonb("metadata"), // Additional notes, goals, etc.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 21. TUTOR_GROUPS ──────────────────────────────────────────
export const tutorGroups = pgTable("tutor_groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  tutorId: uuid("tutor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  subject: text("subject"),
  level: text("level"), // beginner, intermediate, advanced
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 22. TUTOR_GROUP_MEMBERS ───────────────────────────────────
export const groupMemberStatusEnum = pgEnum("group_member_status", ["active", "removed", "inactive"]);

export const tutorGroupMembers = pgTable(
  "tutor_group_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => tutorGroups.id, { onDelete: "cascade" }),
    learnerId: uuid("learner_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    status: groupMemberStatusEnum("status").notNull().default("active"),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 23. TUTOR_GROUP_SESSIONS ───────────────────────────────────
export const groupSessionStatusEnum = pgEnum("group_session_status", [
  "scheduled",
  "ongoing",
  "completed",
  "cancelled",
]);

export const tutorGroupSessions = pgTable("tutor_group_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id")
    .notNull()
    .references(() => tutorGroups.id, { onDelete: "cascade" }),
  meetingUrl: text("meeting_url").notNull(),
  startTime: timestamp("start_time", { withTimezone: true }).notNull(),
  endTime: timestamp("end_time", { withTimezone: true }),
  status: groupSessionStatusEnum("status").notNull().default("scheduled"),
  jitsiRoomId: text("jitsi_room_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 17. LIBRARY_VIEWS ─────────────────────────────────────
export const libraryViews = pgTable("library_views", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  lessonId: uuid("lesson_id")
    .notNull()
    .references(() => lessons.id, { onDelete: "cascade" }),
  viewedAt: timestamp("viewed_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 18. AI_INTERACTIONS ───────────────────────────────────
export const aiInteractions = pgTable("ai_interactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
  triggeredBy: uuid("triggered_by").references(() => profiles.id, { onDelete: "set null" }),
  provider: text("provider").notNull(),
  prompt: text("prompt").notNull(),
  response: jsonb("response"),
  latencyMs: integer("latency_ms"),
  success: boolean("success").notNull().default(false),
  errorMsg: text("error_msg"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 19. NOTIFICATIONS ───────────────────────────────────────
export const notificationTypeEnum = pgEnum("notification_type", [
  "friend_request",
  "friend_accepted",
  "badge_earned",
  "streak_milestone",
  "lesson_completed",
  "leaderboard_rank",
  "message_received",
  "assignment_posted",
  "assignment_submitted",
  "session_request",
  "session_confirmed",
  "session_declined",
  "enrollment_request",
  "enrollment_accepted",
  "enrollment_declined",
  "task_assigned",
  "task_submitted",
  "task_graded",
  "level_up",
  "group_added",
]);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    data: jsonb("data"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

// ── 20. CONVERSATIONS ───────────────────────────────────────
export const conversationTypeEnum = pgEnum("conversation_type", ["direct", "group"]);

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: conversationTypeEnum("type").notNull().default("direct"),
    title: text("title"),
    createdBy: uuid("created_by").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    directKey: text("direct_key"), // For direct conversations, ensures one thread per pair (concatenated UUIDs)
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
    jitsiRoomId: text("jitsi_room_id"), // For group live class rooms
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

// ── 21. CONVERSATION_MEMBERS ───────────────────────────────
export const conversationMembers = pgTable(
  "conversation_members",
  {
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"), // "admin" or "member"
    lastReadAt: timestamp("last_read_at", { withTimezone: true }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 22. MESSAGES ────────────────────────────────────────────
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: uuid("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  senderId: uuid("sender_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  body: text("body").notNull(), // Max 2000 chars enforced by DB check
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 23. BLOCKS ──────────────────────────────────────────────
export const blocks = pgTable(
  "blocks",
  {
    blockerId: uuid("blocker_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    blockedId: uuid("blocked_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 24. MESSAGE_REPORTS ─────────────────────────────────────
export const messageReports = pgTable(
  "message_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    status: text("status").notNull().default("pending"), // "pending", "reviewed", "dismissed"
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

// ── 25. TASKS ───────────────────────────────────────────────
export const taskTargetTypeEnum = pgEnum("task_target_type", ["learner", "classroom"]);
export const taskStatusEnum = pgEnum("task_status", ["assigned", "submitted", "graded", "overdue"]);

export const tasks = pgTable("tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  tutorId: uuid("tutor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  targetType: taskTargetTypeEnum("target_type").notNull(),
  targetId: uuid("target_id").notNull(), // learnerId or classroomId
  title: text("title").notNull(),
  description: text("description"),
  dueDate: timestamp("due_date", { withTimezone: true }),
  status: taskStatusEnum("status").notNull().default("assigned"),
  attachments: jsonb("attachments"), // Array of file URLs or metadata
  feedback: text("feedback"),
  grade: integer("grade"),
  score: integer("score"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  gradedAt: timestamp("graded_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 26. TASK_SUBMISSIONS ───────────────────────────────────
export const taskSubmissions = pgTable("task_submissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  learnerId: uuid("learner_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  attachments: jsonb("attachments"), // Array of file URLs
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 27. LEARNER_STATS ───────────────────────────────────────
export const learnerStats = pgTable("learner_stats", {
  id: uuid("id").primaryKey().defaultRandom(),
  learnerId: uuid("learner_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  totalEnrollments: integer("total_enrollments").default(0),
  activeEnrollments: integer("active_enrollments").default(0),
  completedTasks: integer("completed_tasks").default(0),
  badgesEarnedCount: integer("badges_earned_count").default(0),
  attendanceRate: integer("attendance_rate").default(0), // 0-100
  averageTaskScore: integer("average_task_score").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 28. GROUPS (Google Classroom-like) ───────────────────────
export const groupPrivacyEnum = pgEnum("group_privacy", ["public", "private", "invite_only"]);

export const groups = pgTable("groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  tutorId: uuid("tutor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  subject: text("subject"),
  gradeLevel: text("grade_level"),
  coverImageUrl: text("cover_image_url"),
  groupCode: text("group_code"),
  privacy: groupPrivacyEnum("privacy").notNull().default("private"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 29. GROUP_MEMBERS ─────────────────────────────────────────
export const groupRoleEnum = pgEnum("group_role", ["tutor", "co_tutor", "student"]);

export const groupMembers = pgTable(
  "group_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: groupRoleEnum("role").notNull().default("student"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 30. ASSIGNMENTS ───────────────────────────────────────────
export const assignmentStatusEnum = pgEnum("assignment_status", ["draft", "published", "archived"]);

export const assignments = pgTable("assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id")
    .notNull()
    .references(() => groups.id, { onDelete: "cascade" }),
  tutorId: uuid("tutor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  dueDate: timestamp("due_date", { withTimezone: true }),
  points: integer("points").notNull().default(100),
  status: assignmentStatusEnum("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 31. ASSIGNMENT_ATTACHMENTS ───────────────────────────────
export const assignmentAttachments = pgTable("assignment_attachments", {
  id: uuid("id").primaryKey().defaultRandom(),
  assignmentId: uuid("assignment_id")
    .notNull()
    .references(() => assignments.id, { onDelete: "cascade" }),
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name"),
  fileType: text("file_type"),
  fileSize: integer("file_size"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 32. SUBMISSIONS ───────────────────────────────────────────
export const submissionStatusEnum = pgEnum("submission_status", ["submitted", "graded", "late"]);

export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    status: submissionStatusEnum("status").notNull().default("submitted"),
    pointsEarned: integer("points_earned"),
    feedback: text("feedback"),
  }
);

// ── 33. SUBMISSION_ATTACHMENTS ───────────────────────────────
export const submissionAttachments = pgTable("submission_attachments", {
  id: uuid("id").primaryKey().defaultRandom(),
  submissionId: uuid("submission_id")
    .notNull()
    .references(() => submissions.id, { onDelete: "cascade" }),
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name"),
  fileType: text("file_type"),
  fileSize: integer("file_size"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 34. QUIZZES ───────────────────────────────────────────────
export const quizzes = pgTable("quizzes", {
  id: uuid("id").primaryKey().defaultRandom(),
  assignmentId: uuid("assignment_id")
    .notNull()
    .references(() => assignments.id, { onDelete: "cascade" }),
  timeLimit: integer("time_limit"), // in minutes
  allowRetakes: boolean("allow_retakes").notNull().default(false),
  maxAttempts: integer("max_attempts").notNull().default(1),
  randomizeQuestions: boolean("randomize_questions").notNull().default(false),
  showResultsAfter: boolean("show_results_after").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 35. QUIZ_QUESTIONS ───────────────────────────────────────
export const questionTypeEnum = pgEnum("question_type", ["multiple_choice", "true_false", "short_answer", "essay"]);

export const quizQuestions = pgTable("quiz_questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  quizId: uuid("quiz_id")
    .notNull()
    .references(() => quizzes.id, { onDelete: "cascade" }),
  questionText: text("question_text").notNull(),
  questionType: questionTypeEnum("question_type").notNull(),
  points: integer("points").notNull().default(1),
  orderIndex: integer("order_index"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 36. QUIZ_OPTIONS ───────────────────────────────────────
export const quizOptions = pgTable("quiz_options", {
  id: uuid("id").primaryKey().defaultRandom(),
  questionId: uuid("question_id")
    .notNull()
    .references(() => quizQuestions.id, { onDelete: "cascade" }),
  optionText: text("option_text").notNull(),
  isCorrect: boolean("is_correct").notNull().default(false),
  orderIndex: integer("order_index"),
});

// ── 37. QUIZ_ATTEMPTS ───────────────────────────────────────
export const quizAttempts = pgTable(
  "quiz_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    quizId: uuid("quiz_id")
      .notNull()
      .references(() => quizzes.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    score: integer("score"),
  }
);

// ── 38. QUIZ_ANSWERS ───────────────────────────────────────
export const quizAnswers = pgTable("quiz_answers", {
  id: uuid("id").primaryKey().defaultRandom(),
  attemptId: uuid("attempt_id")
    .notNull()
    .references(() => quizAttempts.id, { onDelete: "cascade" }),
  questionId: uuid("question_id")
    .notNull()
    .references(() => quizQuestions.id, { onDelete: "cascade" }),
  selectedOptionId: uuid("selected_option_id").references(() => quizOptions.id, { onDelete: "set null" }),
  textAnswer: text("text_answer"),
  isCorrect: boolean("is_correct"),
  pointsEarned: integer("points_earned"),
});

// ── 39. GROUP_ANNOUNCEMENTS ───────────────────────────────
export const groupAnnouncements = pgTable("group_announcements", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id")
    .notNull()
    .references(() => groups.id, { onDelete: "cascade" }),
  tutorId: uuid("tutor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  content: text("content"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 40. GROUP_COMMENTS ───────────────────────────────────────
export const groupComments = pgTable("group_comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id")
    .notNull()
    .references(() => groups.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  parentId: uuid("parent_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 41. TUTOR_REVIEWS ───────────────────────────────────────
export const tutorReviews = pgTable(
  "tutor_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tutorId: uuid("tutor_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    reviewText: text("review_text"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("rating_check", sql`${t.rating} >= 1 AND ${t.rating} <= 5`)
  ]
);

// ── 42. ENROLLMENT_REQUESTS ───────────────────────────────
export const enrollmentRequestStatusEnum = pgEnum("enrollment_request_status", ["pending", "approved", "rejected"]);

export const postTypeEnum = pgEnum("post_type", ["general", "achievement", "resource", "milestone", "question"]);
export const postVisibilityEnum = pgEnum("post_visibility", ["public", "connections", "group"]);

export const enrollmentRequests = pgTable(
  "enrollment_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    status: enrollmentRequestStatusEnum("status").notNull().default("pending"),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    responseMessage: text("response_message"),
  }
);

// ── 43. POSTS ──────────────────────────────────────────────────
export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  authorId: uuid("author_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  mediaUrls: text("media_urls").array(),
  postType: postTypeEnum("post_type").notNull().default("general"),
  visibility: postVisibilityEnum("visibility").notNull().default("public"),
  repostOfId: uuid("repost_of_id"),
  referenceBadgeId: uuid("reference_badge_id").references(() => userBadges.id, { onDelete: "set null" }),
  isDeleted: boolean("is_deleted").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 44. POST_LIKES ─────────────────────────────────────────────
export const postLikes = pgTable(
  "post_likes",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 45. POST_COMMENTS ─────────────────────────────────────────
export const postComments = pgTable("post_comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  postId: uuid("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  parentCommentId: uuid("parent_comment_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 46. POST_HASHTAGS ─────────────────────────────────────────
export const postHashtags = pgTable("post_hashtags", {
  id: uuid("id").primaryKey().defaultRandom(),
  postId: uuid("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  tag: text("tag").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── 47. POST_BOOKMARKS ────────────────────────────────────────
export const postBookmarks = pgTable(
  "post_bookmarks",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ── 48. POST_VIEWS ────────────────────────────────────────────
export const postViews = pgTable(
  "post_views",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    viewCount: integer("view_count").notNull().default(1),
    firstViewedAt: timestamp("first_viewed_at", { withTimezone: true }).notNull().defaultNow(),
    lastViewedAt: timestamp("last_viewed_at", { withTimezone: true }).notNull().defaultNow(),
  }
);
