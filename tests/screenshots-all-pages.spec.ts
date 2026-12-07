import { test, expect } from '@playwright/test';

// Comprehensive Screenshot Test - All Pages with 20s Delay
// This test takes screenshots of all pages across all roles with extended timeouts

const ADMIN_EMAIL = 'alexabraham587@gmail.com';
const ADMIN_PASSWORD = 'Qasim.11';
const TUTOR_EMAIL = 'orphix.itsolutions@gmail.com';
const TUTOR_PASSWORD = 'Qasim.11';
const LEARNER_EMAIL = 'testlearner+test@gmail.com';
const LEARNER_PASSWORD = 'Test123456!';

test.describe('Screenshots - Admin Pages', () => {
  test.beforeEach(async ({ page }) => {
    // Login as admin
    await page.goto('/sign-in');
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    
    // Wait for navigation with extended timeout
    try {
      await page.waitForURL(/\/(admin|path|onboarding)/, { timeout: 30000 });
    } catch (error) {
      // If navigation fails, continue anyway to attempt screenshot
      console.log('Navigation timeout, continuing to screenshot');
    }
  });

  test('admin - dashboard', async ({ page }) => {
    await page.goto('/admin', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/admin-dashboard.png', fullPage: true });
  });

  test('admin - users', async ({ page }) => {
    await page.goto('/admin/users', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/admin-users.png', fullPage: true });
  });

  test('admin - courses', async ({ page }) => {
    await page.goto('/admin/courses', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/admin-courses.png', fullPage: true });
  });

  test('admin - courses new', async ({ page }) => {
    await page.goto('/admin/courses/new', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/admin-courses-new.png', fullPage: true });
  });

  test('admin - badges', async ({ page }) => {
    await page.goto('/admin/badges', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/admin-badges.png', fullPage: true });
  });

  test('admin - tutoring', async ({ page }) => {
    await page.goto('/admin/tutoring', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/admin-tutoring.png', fullPage: true });
  });
});

test.describe('Screenshots - Tutor Pages', () => {
  test.beforeEach(async ({ page }) => {
    // Login as tutor
    await page.goto('/sign-in');
    await page.fill('input[type="email"]', TUTOR_EMAIL);
    await page.fill('input[type="password"]', TUTOR_PASSWORD);
    await page.click('button[type="submit"]');
    
    // Wait for navigation with extended timeout
    try {
      await page.waitForURL(/\/(tutoring\/dashboard|path)/, { timeout: 30000 });
    } catch (error) {
      console.log('Navigation timeout, continuing to screenshot');
    }
  });

  test('tutor - dashboard', async ({ page }) => {
    await page.goto('/tutoring/dashboard', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-dashboard.png', fullPage: true });
  });

  test('tutor - tutoring browse', async ({ page }) => {
    await page.goto('/tutoring', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-tutoring.png', fullPage: true });
  });

  test('tutor - history', async ({ page }) => {
    await page.goto('/tutoring/history', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-history.png', fullPage: true });
  });

  test('tutor - test setup', async ({ page }) => {
    await page.goto('/tutoring/test-setup', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-test-setup.png', fullPage: true });
  });

  test('tutor - friends', async ({ page }) => {
    await page.goto('/friends', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-friends.png', fullPage: true });
  });

  test('tutor - messages', async ({ page }) => {
    await page.goto('/messages', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-messages.png', fullPage: true });
  });

  test('tutor - leaderboard', async ({ page }) => {
    await page.goto('/leaderboard', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-leaderboard.png', fullPage: true });
  });

  test('tutor - library', async ({ page }) => {
    await page.goto('/library', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-library.png', fullPage: true });
  });

  test('tutor - notifications', async ({ page }) => {
    await page.goto('/notifications', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-notifications.png', fullPage: true });
  });

  test('tutor - settings', async ({ page }) => {
    await page.goto('/settings', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/tutor-settings.png', fullPage: true });
  });
});

test.describe('Screenshots - Learner Pages', () => {
  test.beforeEach(async ({ page }) => {
    // Login as learner
    await page.goto('/sign-in');
    await page.fill('input[type="email"]', LEARNER_EMAIL);
    await page.fill('input[type="password"]', LEARNER_PASSWORD);
    await page.click('button[type="submit"]');
    
    // Wait for navigation with extended timeout
    try {
      await page.waitForURL(/\/(path|onboarding)/, { timeout: 30000 });
    } catch (error) {
      console.log('Navigation timeout, continuing to screenshot');
    }
  });

  test('learner - path', async ({ page }) => {
    await page.goto('/path', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/learner-path.png', fullPage: true });
  });

  test('learner - friends', async ({ page }) => {
    await page.goto('/friends', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/learner-friends.png', fullPage: true });
  });

  test('learner - tutoring', async ({ page }) => {
    await page.goto('/tutoring', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/learner-tutoring.png', fullPage: true });
  });

  test('learner - messages', async ({ page }) => {
    await page.goto('/messages', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/learner-messages.png', fullPage: true });
  });

  test('learner - leaderboard', async ({ page }) => {
    await page.goto('/leaderboard', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/learner-leaderboard.png', fullPage: true });
  });

  test('learner - library', async ({ page }) => {
    await page.goto('/library', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/learner-library.png', fullPage: true });
  });

  test('learner - notifications', async ({ page }) => {
    await page.goto('/notifications', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/learner-notifications.png', fullPage: true });
  });

  test('learner - settings', async ({ page }) => {
    await page.goto('/settings', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/learner-settings.png', fullPage: true });
  });

  test('learner - onboarding', async ({ page }) => {
    await page.goto('/onboarding', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/learner-onboarding.png', fullPage: true });
  });
});

test.describe('Screenshots - Public Pages', () => {
  test('public - sign in', async ({ page }) => {
    await page.goto('/sign-in', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/public-sign-in.png', fullPage: true });
  });

  test('public - sign up', async ({ page }) => {
    await page.goto('/sign-up', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(20000); // 20s delay for slow loading
    await page.screenshot({ path: 'screenshots/public-sign-up.png', fullPage: true });
  });
});
