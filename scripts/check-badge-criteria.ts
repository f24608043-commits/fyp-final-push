import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL!, { ssl: { rejectUnauthorized: false } });

async function checkBadgeCriteria() {
  const result = await sql`
    SELECT DISTINCT criteria_type FROM public.badges;
  `;
  console.log("Valid criteria types:", result);
  await sql.end();
  process.exit(0);
}

checkBadgeCriteria().catch(console.error);
