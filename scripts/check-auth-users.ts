import postgres from "postgres";

const DATABASE_URL = "postgresql://postgres.vufotbwruytqvjrpyjqv:ku3hMRGzICeI88fX@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres";

const sql = postgres(DATABASE_URL, {
  ssl: { rejectUnauthorized: false },
});

async function checkAuthUsers() {
  console.log("Checking auth.users table...\n");

  const demoIds = [
    "00000000-0000-0000-0000-000000000001",
    "00000000-0000-0000-0000-000000000003",
  ];

  for (const id of demoIds) {
    console.log(`Checking user ${id}...`);
    
    const user = await sql`
      SELECT id, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at
      FROM auth.users
      WHERE id = ${id}::uuid
    `;

    if (user.length === 0) {
      console.log(`  ✗ User not found in auth.users`);
    } else {
      console.log(`  ✓ User found:`);
      console.log(`    Email: ${user[0].email}`);
      console.log(`    Email confirmed: ${user[0].email_confirmed_at ? 'Yes' : 'No'}`);
      console.log(`    Created: ${user[0].created_at}`);
    }

    // Check corresponding profile
    const profile = await sql`
      SELECT id, display_name, role, onboarding_done
      FROM profiles
      WHERE id = ${id}::uuid
    `;

    if (profile.length === 0) {
      console.log(`  ✗ Profile not found in profiles`);
    } else {
      console.log(`  ✓ Profile found: ${profile[0].display_name} (${profile[0].role})`);
    }

    console.log();
  }

  // Check triggers on auth.users
  console.log("Checking triggers on auth.users...");
  const triggers = await sql`
    SELECT trigger_name, event_manipulation, action_statement
    FROM information_schema.triggers
    WHERE event_object_table = 'users'
    AND event_object_schema = 'auth'
  `;

  if (triggers.length === 0) {
    console.log("  No triggers found on auth.users");
  } else {
    console.log("  Triggers:");
    for (const trigger of triggers) {
      console.log(`    - ${trigger.trigger_name} (${trigger.event_manipulation})`);
    }
  }

  await sql.end();
}

checkAuthUsers().catch(console.error);
