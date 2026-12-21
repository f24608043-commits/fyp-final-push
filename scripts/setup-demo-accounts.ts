import postgres from "postgres";

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("DATABASE_URL environment variable is not set");
  process.exit(1);
}

const sql = postgres(DATABASE_URL, {
  ssl: { rejectUnauthorized: false },
});

async function setupDemoAccounts() {
  console.log("Setting up demo accounts...");

  const demoAccounts = [
    {
      id: "00000000-0000-0000-0000-000000000001",
      email: "sarah.chen.demo@lego.app",
      displayName: "Sarah Chen",
      role: "learner",
      xp: 1250,
      streakCount: 15,
      onboardingDone: true,
    },
    {
      id: "00000000-0000-0000-0000-000000000002",
      email: "alex.rivera.demo@lego.app",
      displayName: "Alex Rivera",
      role: "learner",
      xp: 890,
      streakCount: 7,
      onboardingDone: true,
    },
    {
      id: "00000000-0000-0000-0000-000000000003",
      email: "james.wilson.demo@lego.app",
      displayName: "Dr. James Wilson",
      role: "tutor",
      xp: 5000,
      streakCount: 45,
      onboardingDone: true,
    },
    {
      id: "00000000-0000-0000-0000-000000000004",
      email: "emily.zhang.demo@lego.app",
      displayName: "Emily Zhang",
      role: "learner",
      xp: 2100,
      streakCount: 22,
      onboardingDone: true,
    },
    {
      id: "00000000-0000-0000-0000-000000000005",
      email: "michael.brown.demo@lego.app",
      displayName: "Michael Brown",
      role: "learner",
      xp: 650,
      streakCount: 5,
      onboardingDone: true,
    },
  ];

  for (const account of demoAccounts) {
    console.log(`Processing ${account.email}...`);

    // Check if auth user exists
    const authUser = await sql`
      SELECT id FROM auth.users WHERE id = ${account.id}::uuid
    `;

    if (authUser.length === 0) {
      console.log(`  Creating auth user for ${account.email}...`);
      // Create auth user with encrypted password
      await sql`
        INSERT INTO auth.users (
          id,
          email,
          encrypted_password,
          email_confirmed_at,
          raw_user_meta_data,
          raw_app_meta_data,
          created_at,
          updated_at
        )
        VALUES (
          ${account.id}::uuid,
          ${account.email},
          crypt('demo123456', gen_salt('bf')),
          NOW(),
          ${JSON.stringify({ display_name: account.displayName })}::jsonb,
          ${JSON.stringify({ provider: "email" })}::jsonb,
          NOW(),
          NOW()
        )
      `;
    } else {
      console.log(`  Auth user already exists, updating password...`);
      await sql`
        UPDATE auth.users
        SET encrypted_password = crypt('demo123456', gen_salt('bf')),
            updated_at = NOW()
        WHERE id = ${account.id}::uuid
      `;
    }

    // Check if profile exists
    const profile = await sql`
      SELECT id FROM profiles WHERE id = ${account.id}::uuid
    `;

    if (profile.length === 0) {
      console.log(`  Creating profile for ${account.email}...`);
      await sql`
        INSERT INTO profiles (
          id,
          display_name,
          role,
          xp,
          streak_count,
          onboarding_done,
          daily_goal_minutes,
          created_at,
          updated_at
        )
        VALUES (
          ${account.id}::uuid,
          ${account.displayName},
          ${account.role},
          ${account.xp},
          ${account.streakCount},
          ${account.onboardingDone},
          15,
          NOW(),
          NOW()
        )
      `;
    } else {
      console.log(`  Profile already exists, updating...`);
      await sql`
        UPDATE profiles
        SET display_name = ${account.displayName},
            role = ${account.role},
            xp = ${account.xp},
            streak_count = ${account.streakCount},
            onboarding_done = ${account.onboardingDone},
            updated_at = NOW()
        WHERE id = ${account.id}::uuid
      `;
    }
  }

  console.log("Demo accounts setup complete!");
  console.log("\nDemo Credentials:");
  console.log("Email: sarah.chen.demo@lego.app");
  console.log("Password: demo123456");
  console.log("\nEmail: james.wilson.demo@lego.app");
  console.log("Password: demo123456");

  await sql.end();
}

setupDemoAccounts().catch(console.error);
