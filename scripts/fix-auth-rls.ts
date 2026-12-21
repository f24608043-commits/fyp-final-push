import postgres from "postgres";

const DATABASE_URL = "postgresql://postgres.vufotbwruytqvjrpyjqv:ku3hMRGzICeI88fX@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres";

async function fixAuthRls() {
  console.log("Fixing RLS policies on auth.users...\n");

  const sql = postgres(DATABASE_URL, {
    ssl: { rejectUnauthorized: false },
    max: 1,
  });

  // Disable RLS on auth.users (Supabase Auth needs direct access)
  console.log("Disabling RLS on auth.users...");
  try {
    await sql`
      ALTER TABLE auth.users DISABLE ROW LEVEL SECURITY
    `;
    console.log("  ✓ RLS disabled on auth.users");
  } catch (error: any) {
    console.log(`  ✗ Error: ${error.message}`);
  }

  await sql.end();
  console.log("\nDone. Please test login again.");
}

fixAuthRls().catch(console.error);
