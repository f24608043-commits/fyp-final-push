import { createClient } from "@/utils/supabase/server";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

// Enforce admin-only access for every /admin/* route.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  let role: string | null = null;
  try {
    const [profile] = await db
      .select({ role: profiles.role })
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);
    role = profile?.role ?? null;
  } catch (error) {
    console.error("[ADMIN LAYOUT] Error fetching user role:", error);
  }

  if (role === "tutor") {
    redirect("/tutoring/dashboard");
  }
  if (role !== "admin") {
    redirect("/path");
  }

  return <>{children}</>;
}
