import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function testSignUp() {
  console.log("=== Testing Sign-Up ===\n");

  const testEmail = `test${Date.now()}@example.com`;
  const testPassword = "Test123456!";

  console.log(`Creating test user: ${testEmail}`);

  const { data, error } = await supabase.auth.signUp({
    email: testEmail,
    password: testPassword,
    options: {
      data: {
        display_name: "Test User",
      },
    },
  });

  if (error) {
    console.log(`  ✗ Sign-up failed: ${error.message}`);
    console.log(`  Error details:`, error);
    return;
  }

  console.log(`  ✓ Sign-up successful!`);
  console.log(`    User ID: ${data.user?.id}`);
  console.log(`    Email confirmed: ${data.user?.email_confirmed_at ? 'Yes' : 'No'}`);

  if (data.session) {
    console.log(`  Session created automatically, testing login...`);
    await supabase.auth.signOut();

    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: testEmail,
      password: testPassword,
    });

    if (signInError) {
      console.log(`  ✗ Sign-in failed: ${signInError.message}`);
    } else {
      console.log(`  ✓ Sign-in successful!`);
    }
  } else {
    console.log(`  ⚠ No session created (email confirmation required)`);
  }
}

testSignUp().catch(console.error);
