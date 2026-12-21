import "dotenv/config";
import { runSeedDemoProfiles, runSeedDemoPosts } from "../lib/demo-seed-data";

async function main() {
  console.log("Starting demo data seeding...\n");

  try {
    const profileRes = await runSeedDemoProfiles();
    console.log("Profiles:", profileRes.message);
    const postRes = await runSeedDemoPosts();
    console.log("Posts & Social Graph:", postRes.message);
    console.log("\n✅ Demo data seeding complete! Visit /feed to see the ranked posts.");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Error during seeding:", error);
    process.exit(1);
  }
}

main();
