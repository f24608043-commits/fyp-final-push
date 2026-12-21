// Load environment variables FIRST before any other imports
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL!, { ssl: { rejectUnauthorized: false } });

const ADDITIONAL_BADGES = [
  // Streak Badges
  {
    name: "3-Day Streak",
    description: "Maintain a 3-day learning streak",
    icon_url: "🔥",
    criteria_type: "streak_days",
    criteria_value: 3
  },
  {
    name: "7-Day Streak",
    description: "Maintain a 7-day learning streak",
    icon_url: "🔥🔥",
    criteria_type: "streak_days",
    criteria_value: 7
  },
  {
    name: "30-Day Streak",
    description: "Maintain a 30-day learning streak",
    icon_url: "🔥🔥🔥",
    criteria_type: "streak_days",
    criteria_value: 30
  },
  {
    name: "100-Day Streak",
    description: "Maintain a 100-day learning streak",
    icon_url: "💎",
    criteria_type: "streak_days",
    criteria_value: 100
  },

  // Lesson Completion Badges
  {
    name: "First Lesson",
    description: "Complete your first lesson",
    icon_url: "🎯",
    criteria_type: "lessons_completed",
    criteria_value: 1
  },
  {
    name: "10 Lessons",
    description: "Complete 10 lessons",
    icon_url: "📚",
    criteria_type: "lessons_completed",
    criteria_value: 10
  },
  {
    name: "50 Lessons",
    description: "Complete 50 lessons",
    icon_url: "📚📚",
    criteria_type: "lessons_completed",
    criteria_value: 50
  },
  {
    name: "100 Lessons",
    description: "Complete 100 lessons",
    icon_url: "📚📚📚",
    criteria_type: "lessons_completed",
    criteria_value: 100
  },
  {
    name: "250 Lessons",
    description: "Complete 250 lessons",
    icon_url: "📚📚📚�",
    criteria_type: "lessons_completed",
    criteria_value: 250
  },
  {
    name: "500 Lessons",
    description: "Complete 500 lessons",
    icon_url: "📚📚📚📚📚",
    criteria_type: "lessons_completed",
    criteria_value: 500
  }
];

async function seedAdditionalBadges() {
  console.log("🏅 Creating additional achievement badges...");

  let created = 0;
  let skipped = 0;

  for (const badge of ADDITIONAL_BADGES) {
    const [existing] = await sql`
      SELECT id FROM public.badges WHERE name = ${badge.name};
    `;

    if (existing) {
      console.log(`  ⏭️  Skipped: ${badge.name} (already exists)`);
      skipped++;
    } else {
      await sql`
        INSERT INTO public.badges (name, description, icon_url, criteria_type, criteria_value)
        VALUES (${badge.name}, ${badge.description}, ${badge.icon_url}, ${badge.criteria_type}, ${badge.criteria_value})
      `;
      console.log(`  ✅ Created: ${badge.name}`);
      created++;
    }
  }

  await sql.end();
  console.log(`\n🎉 ADDITIONAL BADGES COMPLETE!`);
  console.log(`   Created: ${created}`);
  console.log(`   Skipped: ${skipped}`);
  console.log(`   Total: ${ADDITIONAL_BADGES.length}`);
  process.exit(0);
}

seedAdditionalBadges().catch(async (e) => {
  console.error("Badge seeding error:", e);
  await sql.end();
  process.exit(1);
});
