import postgres from "postgres";

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("DATABASE_URL environment variable is not set");
  process.exit(1);
}

const sql = postgres(DATABASE_URL, {
  ssl: { rejectUnauthorized: false },
});

async function checkSchema() {
  console.log("Checking profiles table structure...\n");

  const columns = await sql`
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_name = 'profiles'
    ORDER BY ordinal_position
  `;

  console.log("Columns in profiles table:");
  console.table(columns);

  console.log("\n\nChecking constraints on profiles table...");
  const constraints = await sql`
    SELECT constraint_name, constraint_type
    FROM information_schema.table_constraints
    WHERE table_name = 'profiles'
  `;

  console.table(constraints);

  await sql.end();
}

checkSchema().catch(console.error);
