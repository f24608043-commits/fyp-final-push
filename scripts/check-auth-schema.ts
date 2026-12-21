import postgres from "postgres";

const DATABASE_URL = "postgresql://postgres.vufotbwruytqvjrpyjqv:ku3hMRGzICeI88fX@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres";

const sql = postgres(DATABASE_URL, {
  ssl: { rejectUnauthorized: false },
});

async function checkAuthSchema() {
  console.log("Checking auth schema...\n");

  // Check tables in auth schema
  console.log("Tables in auth schema:");
  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'auth'
    ORDER BY table_name
  `;

  for (const table of tables) {
    console.log(`  - ${table.table_name}`);
  }

  console.log("\n\nChecking RLS policies on auth.users...");
  const policies = await sql`
    SELECT policyname, permissive, roles, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'auth' AND tablename = 'users'
  `;

  if (policies.length === 0) {
    console.log("  No RLS policies found on auth.users");
  } else {
    console.log("  RLS policies:");
    for (const policy of policies) {
      console.log(`    - ${policy.policyname} (${policy.cmd})`);
    }
  }

  console.log("\n\nChecking if RLS is enabled on auth.users...");
  const rlsStatus = await sql`
    SELECT relname, relrowsecurity
    FROM pg_class
    WHERE relname = 'users'
    AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'auth')
  `;

  if (rlsStatus.length === 0) {
    console.log("  Could not determine RLS status");
  } else {
    console.log(`  RLS enabled: ${rlsStatus[0].relrowsecurity}`);
  }

  console.log("\n\nChecking functions in auth schema...");
  const functions = await sql`
    SELECT routine_name
    FROM information_schema.routines
    WHERE routine_schema = 'auth'
    ORDER BY routine_name
  `;

  console.log(`  Found ${functions.length} functions`);
  for (const func of functions.slice(0, 10)) {
    console.log(`    - ${func.routine_name}`);
  }
  if (functions.length > 10) {
    console.log(`    ... and ${functions.length - 10} more`);
  }

  await sql.end();
}

checkAuthSchema().catch(console.error);
