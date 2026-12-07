import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || "alexabraham587@gmail.com";
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || "Qasim.11";
const TUTOR_EMAIL = process.env.TEST_TUTOR_EMAIL || "orphix.itsolutions@gmail.com";
const TUTOR_PASSWORD = process.env.TEST_TUTOR_PASSWORD || "Qasim.11";
const LEARNER_EMAIL = process.env.TEST_LEARNER_EMAIL || "testlearner+test@gmail.com";
const LEARNER_PASSWORD = process.env.TEST_LEARNER_PASSWORD || "Test123456!";

async function signIn(page: any, email: string, password: string) {
  await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/(admin|tutoring\/dashboard|path|onboarding)/, { timeout: 45000 });
}

test.describe("All-Roles Error & Route Verification", () => {
  test("Admin can access all admin routes including /admin/courses/new", async ({ page }) => {
    test.setTimeout(120000);
    await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);

    for (const route of [
      "/admin",
      "/admin/users",
      "/admin/courses",
      "/admin/courses/new",
      "/admin/badges",
      "/admin/tutoring",
    ]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(page.url()).toContain(route);
      await expect(page.locator("text=Runtime Error")).not.toBeVisible();
      await expect(page.locator("h1").first()).toBeVisible({ timeout: 15000 });
    }
  });

  test("Tutor routes work and tutor is blocked from admin routes", async ({ page }) => {
    test.setTimeout(120000);
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await signIn(page, TUTOR_EMAIL, TUTOR_PASSWORD);
    expect(page.url()).toContain("/tutoring/dashboard");

    // Tutor must be blocked from all admin pages, including /admin/courses/new
    for (const adminRoute of ["/admin", "/admin/courses/new", "/admin/users"]) {
      await page.goto(adminRoute, { waitUntil: "domcontentloaded" });
      await page.waitForURL((url) => !url.pathname.startsWith("/admin"), { timeout: 15000 });
      expect(page.url()).not.toContain("/admin");
    }

    // Tutor availability page renders inputs for every day
    await page.goto("/tutoring/dashboard/availability", { waitUntil: "networkidle" });
    await expect(page.locator("h1", { hasText: "Edit Availability" })).toBeVisible({ timeout: 15000 });
    const timeInputCount = await page.locator('input[type="time"]').count();
    expect(timeInputCount).toBeGreaterThanOrEqual(14);

    // Tutor profile edit page loads cleanly
    await page.goto("/tutoring/dashboard/profile", { waitUntil: "networkidle" });
    await expect(page.locator("h1", { hasText: "Edit Tutor Profile" })).toBeVisible({ timeout: 15000 });

    // Tutor learners page loads and has no broken /messages/[userId] anchor links
    await page.goto("/tutoring/learners", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1", { hasText: "My Learners" })).toBeVisible({ timeout: 15000 });
    expect(await page.locator('a[href^="/messages/"]').count()).toBe(0);

    // Tutor classes page & class detail page (if a class exists) load without Server Component errors
    await page.goto("/tutoring/classes", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1", { hasText: "My Classes" })).toBeVisible({ timeout: 15000 });
    const firstClassLink = page.locator('a[href^="/tutoring/classes/"]:not([href="/tutoring/classes/create"])').first();
    if ((await firstClassLink.count()) > 0) {
      await firstClassLink.click();
      await page.waitForLoadState("domcontentloaded");
      await expect(page.locator("text=Event handlers cannot be passed")).not.toBeVisible();
      await expect(page.locator("text=Schedule Session")).toBeVisible({ timeout: 15000 });
    }

    // Test setup page loads cleanly
    await page.goto("/tutoring/test-setup", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1", { hasText: "Live Class Setup Test" })).toBeVisible({ timeout: 15000 });

    const criticalErrors = consoleErrors.filter(
      (e) => e.includes("Hydration") || e.includes("Rendered more hooks") || e.includes("Event handlers")
    );
    expect(criticalErrors).toEqual([]);
  });

  test("Learner routes work and learner is blocked from admin and tutor dashboard", async ({ page }) => {
    test.setTimeout(120000);
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await signIn(page, LEARNER_EMAIL, LEARNER_PASSWORD);

    // Learner must be blocked from admin pages
    for (const adminRoute of ["/admin", "/admin/courses/new"]) {
      await page.goto(adminRoute, { waitUntil: "domcontentloaded" });
      await page.waitForURL((url) => !url.pathname.startsWith("/admin"), { timeout: 15000 });
      expect(page.url()).not.toContain("/admin");
    }

    // Learner redirected away from tutor-only dashboard
    await page.goto("/tutoring/dashboard", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/\/tutoring\/learner-dashboard/, { timeout: 15000 });
    expect(page.url()).toContain("/tutoring/learner-dashboard");
    await expect(page.locator("h1", { hasText: "Learner Dashboard" })).toBeVisible({ timeout: 15000 });

    // Learner classes pages load
    for (const route of ["/classes", "/classes/browse", "/classes/join", "/tutoring/my-enrollments"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("text=Runtime Error")).not.toBeVisible();
      await expect(page.locator("h1").first()).toBeVisible({ timeout: 15000 });
    }

    // Non-existent tutor booking shows Tutor Not Found cleanly
    await page.goto("/tutoring/book/00000000-0000-0000-0000-000000000000", { waitUntil: "domcontentloaded" });
    await expect(page.locator("text=Tutor Not Found")).toBeVisible({ timeout: 15000 });

    // Hashtag feed tag route works (no 404)
    await page.goto("/feed/tag/test", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1", { hasText: "#test" })).toBeVisible({ timeout: 15000 });

    // Friends & messages load cleanly
    await page.goto("/friends", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 15000 });

    await page.goto("/messages", { waitUntil: "networkidle" });
    await expect(page.locator("h1", { hasText: "Messages" })).toBeVisible({ timeout: 15000 });

    const criticalErrors = consoleErrors.filter(
      (e) => e.includes("Hydration") || e.includes("Rendered more hooks") || e.includes("NEXT_REDIRECT")
    );
    expect(criticalErrors).toEqual([]);
  });
});
