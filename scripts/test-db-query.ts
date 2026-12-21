import postgres from "postgres";

const DATABASE_URL = "postgresql://postgres.vufotbwruytqvjrpyjqv:ku3hMRGzICeI88fX@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres";

const sql = postgres(DATABASE_URL, {
  ssl: { rejectUnauthorized: false },
});

async function testDbQuery() {
  console.log("Testing database query...");

  try {
    const result = await sql`
      SELECT * FROM profiles WHERE id = '00000000-0000-0000-0000-000000000001'::uuid
    `;

    console.log("Query successful:", result);
  } catch (error) {
    console.error("Query failed:", error);
  }

  await sql.end();
}

testDbQuery();
