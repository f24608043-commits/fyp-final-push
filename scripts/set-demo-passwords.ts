import "dotenv/config";
import { db } from "../db";
import { sql } from "drizzle-orm";

const DEMO_PASSWORD = "demo123456";
const DEMO_EMAILS = [
  "sarah.chen.demo@lego.app",
  "alex.rivera.demo@lego.app",
  "james.wilson.demo@lego.app",
  "emily.zhang.demo@lego.app",
  "michael.brown.demo@lego.app",
];

async function setDemoPasswords() {
  console.log("Setting passwords for demo accounts...");
  console.log(`Password: ${DEMO_PASSWORD}`);
  console.log();

  for (const email of DEMO_EMAILS) {
    try {
      // Update password using PostgreSQL crypt function
      await db.execute(sql`
        UPDATE auth.users 
        SET 
          encrypted_password = crypt(${DEMO_PASSWORD}, gen_salt('bf')),
          email_confirmed_at = NOW(),
          updated_at = NOW()
        WHERE email = ${email}
      `);
      console.log(`✓ Password set for ${email}`);
    } catch (error) {
      console.error(`✗ Error setting password for ${email}:`, error);
    }
  }

  console.log();
  console.log("Done! You can now sign in with:");
  console.log("Email: any demo account email");
  console.log(`Password: ${DEMO_PASSWORD}`);
}

setDemoPasswords().catch(console.error);
