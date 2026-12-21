import postgres from "postgres";

const DATABASE_URL = "postgresql://postgres.vufotbwruytqvjrpyjqv:ku3hMRGzICeI88fX@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres";

async function addAuthPolicy() {
  console.log("Adding RLS policy to allow all access to auth.users...\n");

  const sql = postgres(DATABASE_URL, {
    ssl: { rejectUnauthorized: false },
    max: 1,
  });

  try {
    // Drop any existing policies
    await sql`
      DROP POLICY IF EXISTS "allow_all" ON auth.users
    `;
    console.log("  Dropped existing policy (if any)");

    // Create a policy that allows all operations
    await sql`
      CREATE POLICY "allow_all" ON auth.users
      FOR ALL
      USING (true)
      WITH CHECK (true)
    `;
    console.log("  ✓ Created allow_all policy on auth.users");
  } catch (error: any) {
    console.log(`  ✗ Error: ${error.message}`);
  }

  await sql.end();
  console.log("\nDone. Please test login again.");
}

addAuthPolicy().catch(console.error);
