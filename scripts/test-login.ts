import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function testLogin() {
  console.log("=== Testing Login ===\n");

  const accounts = [
    { email: "sarah.chen.demo@lego.app", password: "demo123456" },
    { email: "james.wilson.demo@lego.app", password: "demo123456" },
  ];

  for (const account of accounts) {
    console.log(`Testing: ${account.email}`);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: account.email,
      password: account.password,
    });

    if (error) {
      console.log(`  ✗ Error: ${error.message}`);
    } else {
      console.log(`  ✓ Success! User ID: ${data.user?.id}`);
      
      // Try to get profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user?.id)
        .single();
      
      if (profileError) {
        console.log(`  ✗ Profile error: ${profileError.message}`);
      } else {
        console.log(`  ✓ Profile: ${profileData?.display_name} (${profileData?.role})`);
      }
      
      await supabase.auth.signOut();
    }
  }
}

testLogin().catch(console.error);
