"use server";

import { revalidatePath } from "next/cache";
import { runSeedDemoProfiles, runSeedDemoPosts } from "@/lib/demo-seed-data";

export async function seedDemoProfiles() {
  try {
    return await runSeedDemoProfiles();
  } catch (error: any) {
    console.error("Error seeding demo profiles:", error);
    return { success: false, error: error.message };
  }
}

export async function seedDemoPosts() {
  try {
    const result = await runSeedDemoPosts();
    revalidatePath("/feed");
    return result;
  } catch (error: any) {
    console.error("Error seeding demo posts:", error);
    return { success: false, error: error.message };
  }
}

export async function seedFullDemo() {
  try {
    const profileResult = await runSeedDemoProfiles();
    const postResult = await runSeedDemoPosts();

    revalidatePath("/feed");
    revalidatePath("/admin");

    return {
      success: true,
      profiles: profileResult,
      posts: postResult,
      message: "Demo data seeded successfully!",
    };
  } catch (error: any) {
    console.error("Error seeding full demo:", error);
    return { success: false, error: error.message };
  }
}
