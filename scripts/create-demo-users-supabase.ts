import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://vufotbwruytqvjrpyjqv.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error("SUPABASE_SERVICE_ROLE_KEY environment variable is not set");
  console.error("Please set it in .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const demoAccounts = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    email: "sarah.chen.demo@lego.app",
    password: "demo123456",
    displayName: "Sarah Chen",
    role: "learner",
    xp: 1250,
    streakCount: 15,
    onboardingDone: true,
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    email: "alex.rivera.demo@lego.app",
    password: "demo123456",
    displayName: "Alex Rivera",
    role: "learner",
    xp: 890,
    streakCount: 7,
    onboardingDone: true,
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    email: "james.wilson.demo@lego.app",
    password: "demo123456",
    displayName: "Dr. James Wilson",
    role: "tutor",
    xp: 5000,
    streakCount: 45,
    onboardingDone: true,
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
    email: "emily.zhang.demo@lego.app",
    password: "demo123456",
    displayName: "Emily Zhang",
    role: "learner",
    xp: 2100,
    streakCount: 22,
    onboardingDone: true,
  },
  {
    id: "00000000-0000-0000-0000-000000000005",
    email: "michael.brown.demo@lego.app",
    password: "demo123456",
    displayName: "Michael Brown",
    role: "learner",
    xp: 650,
    streakCount: 5,
    onboardingDone: true,
  },
];

async function createDemoUsers() {
  console.log("Creating demo users using Supabase Admin API...\n");

  for (const account of demoAccounts) {
    console.log(`Processing ${account.email}...`);

    // Check if user exists
    const { data: existingUser, error: checkError } = await supabase.auth.admin.getUserById(account.id);

    if (checkError && !checkError.message.includes("User not found")) {
      console.error(`  Error checking user:`, checkError.message);
      continue;
    }

    if (existingUser.user) {
      console.log(`  User exists, updating password...`);
      // Update password using admin API
      const { error: updateError } = await supabase.auth.admin.updateUserById(account.id, {
        password: account.password,
        email: account.email,
        user_metadata: {
          display_name: account.displayName,
        },
        email_confirm: true,
      });

      if (updateError) {
        console.error(`  Error updating user:`, updateError.message);
      } else {
        console.log(`  User updated successfully`);
      }
    } else {
      console.log(`  Creating new user...`);
      // Create user using admin API
      const { data, error: createError } = await supabase.auth.admin.createUser({
        userId: account.id,
        email: account.email,
        password: account.password,
        emailConfirm: true,
        userMetadata: {
          display_name: account.displayName,
        },
      });

      if (createError) {
        console.error(`  Error creating user:`, createError.message);
      } else {
        console.log(`  User created successfully`);
      }
    }

    // Update profile in public schema
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert({
        id: account.id,
        display_name: account.displayName,
        role: account.role,
        xp: account.xp,
        streak_count: account.streakCount,
        onboarding_done: account.onboardingDone,
        daily_goal_minutes: 15,
      });

    if (profileError) {
      console.error(`  Error updating profile:`, profileError.message);
    } else {
      console.log(`  Profile updated successfully`);
    }
  }

  console.log("\nDemo accounts setup complete!");
  console.log("\nDemo Credentials:");
  console.log("Email: sarah.chen.demo@lego.app");
  console.log("Password: demo123456");
  console.log("\nEmail: james.wilson.demo@lego.app");
  console.log("Password: demo123456");
}

createDemoUsers().catch(console.error);
