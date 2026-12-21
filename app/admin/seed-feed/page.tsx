import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { seedSampleFeed } from "@/app/feed/seed-actions";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import Mascot from "@/components/Mascot";

async function seedFeedAction() {
  "use server";
  await seedSampleFeed();
  revalidatePath("/feed");
}

export default async function SeedFeedPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    redirect("/sign-in");
  }

  // Check if user has admin role
  const [userProfile] = await db
    .select({ role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (!userProfile || userProfile.role !== 'admin') {
    redirect("/path");
  }

  // Get existing profiles count
  const allProfiles = await db.select().from(profiles);

  return (
    <div className="w-full px-6 py-6 bg-gradient-to-br from-background via-primary/10 to-secondary/10 min-h-screen">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="relative w-full bg-gradient-to-br from-primary to-success rounded-3xl p-1 shadow-clay-surface overflow-hidden mb-8">
          <div className="absolute inset-0 rounded-3xl border-4 border-dashed border-surface/40 pointer-events-none"></div>
          <div className="relative bg-surface/95 backdrop-blur-sm rounded-[24px] p-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary to-success flex items-center justify-center shadow-clay-surface border-2 border-surface/30">
                <span className="material-symbols-outlined text-[32px] text-text-primary">feed</span>
              </div>
              <div>
                <h1 className="font-headline-xl text-headline-xl text-text-primary tracking-tight font-extrabold">
                  Seed Sample Feed
                </h1>
                <p className="font-body-md text-text-muted">
                  Add sample posts to make the feed look like LinkedIn
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className="rounded-[24px] bg-surface p-6 shadow-clay-surface border-4 border-surface/30 mb-8">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-tertiary/10 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px] text-tertiary">info</span>
            </div>
            <div>
              <h2 className="font-label-lg text-text-primary font-semibold mb-2">Current Status</h2>
              <p className="font-body-md text-text-muted mb-4">
                Found <span className="font-bold text-text-primary">{allProfiles.length}</span> user profiles in the database.
              </p>
              <p className="font-body-sm text-text-muted">
                This will create 10 sample posts with different types (achievement, question, resource, milestone, general) 
                and various hashtags. Posts will be assigned to existing users in the system.
              </p>
            </div>
          </div>
        </div>

        {/* Action Form */}
        <form action={seedFeedAction} className="rounded-[24px] bg-gradient-to-br from-primary/10 to-success/10 p-6 shadow-clay-surface border-4 border-primary/30">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-success flex items-center justify-center shadow-clay-surface border-2 border-surface/30">
              <span className="material-symbols-outlined text-[24px] text-text-primary">add_circle</span>
            </div>
            <div>
              <h2 className="font-label-lg text-text-primary font-semibold">Generate Sample Posts</h2>
              <p className="font-body-sm text-text-muted">Click to add 10 sample posts to the feed</p>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-gradient-to-r from-primary to-success text-text-primary py-4 font-label-lg font-bold uppercase tracking-wider shadow-clay-surface border-4 border-surface/30 transform hover:scale-105 transition-all active:scale-95"
          >
            Seed Feed Now
          </button>
        </form>

        {/* Back Link */}
        <div className="mt-8 text-center">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 font-label-md text-text-muted hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            Back to Admin Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
