import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "..", ".env.local") });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}

// Use service role key if available for admin operations
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY;

const supabase = SUPABASE_SERVICE_ROLE_KEY 
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const demoAccounts = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    email: "sarah.chen.demo@lego.app",
    password: "demo123456",
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    email: "james.wilson.demo@lego.app",
    password: "demo123456",
  },
];

async function resetPasswords() {
  console.log("Resetting demo account passwords...\n");

  for (const account of demoAccounts) {
    console.log(`Processing ${account.email}...`);

    if (SUPABASE_SERVICE_ROLE_KEY) {
      // Use admin API to update password
      const { error } = await supabase.auth.admin.updateUserById(account.id, {
        password: account.password,
      });

      if (error) {
        console.error(`  ✗ Error: ${error.message}`);
      } else {
        console.log(`  ✓ Password updated successfully`);
      }
    } else {
      console.log(`  ⚠ Service role key not available, skipping admin update`);
    }
  }

  console.log("\nDone. Testing login...");
  
  // Test login
  const testSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  
  for (const account of demoAccounts) {
    console.log(`\nTesting ${account.email}...`);
    const { data, error } = await testSupabase.auth.signInWithPassword({
      email: account.email,
      password: account.password,
    });

    if (error) {
      console.log(`  ✗ Login failed: ${error.message}`);
    } else {
      console.log(`  ✓ Login successful! User ID: ${data.user?.id}`);
      await testSupabase.auth.signOut();
    }
  }
}

resetPasswords().catch(console.error);
