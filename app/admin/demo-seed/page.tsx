import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { seedDemoProfiles, seedDemoPosts, seedFullDemo } from "./actions";
import Link from "next/link";
import Mascot from "@/components/Mascot";

async function seedProfilesAction() {
  "use server";
  await seedDemoProfiles();
}

async function seedPostsAction() {
  "use server";
  await seedDemoPosts();
}

async function seedFullDemoAction() {
  "use server";
  await seedFullDemo();
}

export default async function DemoSeedPage() {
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

  // Get existing demo profiles
  const demoProfileIds = [
    "00000000-0000-0000-0000-000000000001",
    "00000000-0000-0000-0000-000000000002",
    "00000000-0000-0000-0000-000000000003",
    "00000000-0000-0000-0000-000000000004",
    "00000000-0000-0000-0000-000000000005",
  ];

  const existingProfiles = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, demoProfileIds[0]));

  const demoExists = existingProfiles.length > 0;

  return (
    <div className="w-full px-6 py-6 bg-gradient-to-br from-background via-primary/10 to-secondary/10 min-h-screen">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="relative w-full bg-gradient-to-br from-primary to-success rounded-3xl p-1 shadow-clay-surface overflow-hidden mb-8">
          <div className="absolute inset-0 rounded-3xl border-4 border-dashed border-surface/40 pointer-events-none"></div>
          <div className="relative bg-surface/95 backdrop-blur-sm rounded-[24px] p-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary to-success flex items-center justify-center shadow-clay-surface border-2 border-surface/30">
                <span className="material-symbols-outlined text-[32px] text-text-primary">groups</span>
              </div>
              <div>
                <h1 className="font-headline-xl text-headline-xl text-text-primary tracking-tight font-extrabold">
                  Demo Data Seeding
                </h1>
                <p className="font-body-md text-text-muted">
                  Create demo accounts and sample feed posts for testing
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Status Card */}
        <div className="rounded-[24px] bg-surface p-6 shadow-clay-surface border-4 border-surface/30 mb-8">
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${demoExists ? "bg-success/10" : "bg-tertiary/10"}`}>
              <span className={`material-symbols-outlined text-[24px] ${demoExists ? "text-success" : "text-tertiary"}`}>
                {demoExists ? "check_circle" : "info"}
              </span>
            </div>
            <div>
              <h2 className="font-label-lg text-text-primary font-semibold mb-2">Current Status</h2>
              <p className="font-body-md text-text-muted">
                {demoExists 
                  ? "Demo profiles already exist in the database. You can seed posts or re-seed everything."
                  : "No demo profiles found. Start by seeding demo profiles."
                }
              </p>
            </div>
          </div>
        </div>

        {/* Demo Profiles Info */}
        <div className="rounded-[24px] bg-gradient-to-br from-tertiary/10 to-primary/10 p-6 shadow-clay-surface border-4 border-tertiary/30 mb-8">
          <h2 className="font-label-lg text-text-primary font-semibold mb-4">Demo Accounts</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { name: "Sarah Chen", role: "Learner", xp: 1250, streak: 15 },
              { name: "Alex Rivera", role: "Learner", xp: 890, streak: 7 },
              { name: "Dr. James Wilson", role: "Tutor", xp: 5000, streak: 45 },
              { name: "Emily Zhang", role: "Learner", xp: 2100, streak: 22 },
              { name: "Michael Brown", role: "Learner", xp: 650, streak: 5 },
            ].map((user, i) => (
              <div key={i} className="rounded-xl bg-surface p-4 border-2 border-surface/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-success flex items-center justify-center text-text-primary font-bold">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-label-md text-text-primary font-semibold">{user.name}</p>
                    <p className="font-body-sm text-text-muted">{user.role} • {user.xp} XP • {user.streak} day streak</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Demo Posts Info */}
        <div className="rounded-[24px] bg-gradient-to-br from-secondary/10 to-error/10 p-6 shadow-clay-surface border-4 border-secondary/30 mb-8">
          <h2 className="font-label-lg text-text-primary font-semibold mb-4">Sample Posts</h2>
          <div className="space-y-3">
            {[
              { type: "Achievement", author: "Sarah Chen", preview: "Just completed my first Python lesson!" },
              { type: "Question", author: "Alex Rivera", preview: "Anyone else struggling with recursion?" },
              { type: "Resource", author: "Dr. James Wilson", preview: "New tutoring slots available this weekend!" },
              { type: "Milestone", author: "Emily Zhang", preview: "Just earned my 'First Steps' badge!" },
              { type: "General", author: "Michael Brown", preview: "Found this amazing resource for learning data structures" },
            ].map((post, i) => (
              <div key={i} className="rounded-xl bg-surface p-4 border-2 border-surface/30">
                <div className="flex items-start gap-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                    post.type === "Achievement" ? "bg-success/10 text-success" :
                    post.type === "Question" ? "bg-tertiary/10 text-tertiary" :
                    post.type === "Resource" ? "bg-primary/10 text-primary" :
                    post.type === "Milestone" ? "bg-secondary/10 text-secondary" :
                    "bg-surface-border text-text-muted"
                  }`}>
                    {post.type}
                  </span>
                  <div>
                    <p className="font-label-sm text-text-primary font-semibold">{post.author}</p>
                    <p className="font-body-sm text-text-muted">{post.preview}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-4">
          <form action={seedProfilesAction} className="rounded-[24px] bg-tertiary/10 p-6 shadow-clay-surface border-4 border-tertiary/30">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-label-lg text-text-primary font-semibold">Seed Demo Profiles</h3>
                <p className="font-body-sm text-text-muted">Create 5 demo user accounts</p>
              </div>
              <button
                type="submit"
                className="rounded-full bg-tertiary text-text-primary px-6 py-3 font-label-md font-bold shadow-clay-surface border-4 border-surface/30 transform hover:scale-105 transition-all active:scale-95"
              >
                Seed Profiles
              </button>
            </div>
          </form>

          <form action={seedPostsAction} className="rounded-[24px] bg-primary/10 p-6 shadow-clay-surface border-4 border-primary/30">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-label-lg text-text-primary font-semibold">Seed Demo Posts</h3>
                <p className="font-body-sm text-text-muted">Create 10 sample posts from demo accounts</p>
              </div>
              <button
                type="submit"
                className="rounded-full bg-primary text-text-primary px-6 py-3 font-label-md font-bold shadow-clay-surface border-4 border-surface/30 transform hover:scale-105 transition-all active:scale-95"
              >
                Seed Posts
              </button>
            </div>
          </form>

          <form action={seedFullDemoAction} className="rounded-[24px] bg-gradient-to-br from-success/10 to-primary/10 p-6 shadow-clay-surface border-4 border-success/30">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-label-lg text-text-primary font-semibold">Seed Full Demo</h3>
                <p className="font-body-sm text-text-muted">Create profiles AND posts in one click</p>
              </div>
              <button
                type="submit"
                className="rounded-full bg-gradient-to-r from-success to-primary text-text-primary px-6 py-3 font-label-md font-bold shadow-clay-surface border-4 border-surface/30 transform hover:scale-105 transition-all active:scale-95"
              >
                Seed Everything
              </button>
            </div>
          </form>
        </div>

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
