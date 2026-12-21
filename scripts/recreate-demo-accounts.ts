import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const DATABASE_URL = "postgresql://postgres.vufotbwruytqvjrpyjqv:ku3hMRGzICeI88fX@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres";
const sql = postgres(DATABASE_URL, {
  ssl: { rejectUnauthorized: false },
});

const demoAccounts = [
  {
    email: "sarah.chen.demo@lego.app",
    password: "demo123456",
    displayName: "Sarah Chen",
    role: "learner",
    xp: 1250,
    streakCount: 15,
    onboardingDone: true,
  },
  {
    email: "james.wilson.demo@lego.app",
    password: "demo123456",
    displayName: "Dr. James Wilson",
    role: "tutor",
    xp: 5000,
    streakCount: 45,
    onboardingDone: true,
  },
];

async function recreateDemoAccounts() {
  console.log("Recreating demo accounts...\n");

  for (const account of demoAccounts) {
    console.log(`Processing ${account.email}...`);

    // First, delete existing user from auth.users
    const existingUser = await sql`
      SELECT id FROM auth.users WHERE email = ${account.email}
    `;

    if (existingUser.length > 0) {
      console.log(`  Deleting existing user...`);
      await sql`
        DELETE FROM auth.users WHERE email = ${account.email}
      `;
      await sql`
        DELETE FROM profiles WHERE id = ${existingUser[0].id}::uuid
      `;
    }

    // Create new user using Supabase Auth
    const { data, error } = await supabase.auth.signUp({
      email: account.email,
      password: account.password,
      options: {
        data: {
          display_name: account.displayName,
        },
      },
    });

    if (error) {
      console.error(`  ✗ Sign-up failed: ${error.message}`);
      continue;
    }

    console.log(`  ✓ User created: ${data.user?.id}`);

    // Update profile
    if (data.user?.id) {
      await sql`
        UPDATE profiles
        SET display_name = ${account.displayName},
            role = ${account.role},
            xp = ${account.xp},
            streak_count = ${account.streakCount},
            onboarding_done = ${account.onboardingDone}
        WHERE id = ${data.user.id}::uuid
      `;
      console.log(`  ✓ Profile updated`);
    }
  }

  await sql.end();

  console.log("\n\nTesting login...");
  
  for (const account of demoAccounts) {
    console.log(`\nTesting ${account.email}...`);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: account.email,
      password: account.password,
    });

    if (error) {
      console.log(`  ✗ Login failed: ${error.message}`);
    } else {
      console.log(`  ✓ Login successful! User ID: ${data.user?.id}`);
      await supabase.auth.signOut();
    }
  }
}

recreateDemoAccounts().catch(console.error);
