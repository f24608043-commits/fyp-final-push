import { test, expect, devices } from '@playwright/test';

// Mobile viewport configuration (iPhone 12 Pro)
const mobileViewport = devices['iPhone 12 Pro'];

test.describe('Mobile Screenshots - Admin Role', () => {
  test.beforeEach(async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize(mobileViewport.viewport);
  });

  test('Admin - Dashboard', async ({ page }) => {
    await page.goto('http://localhost:3000/admin', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/admin/dashboard.png', fullPage: true });
  });

  test('Admin - Users Page', async ({ page }) => {
    await page.goto('http://localhost:3000/admin/users', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/admin/users.png', fullPage: true });
  });

  test('Admin - Courses Page', async ({ page }) => {
    await page.goto('http://localhost:3000/admin/courses', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/admin/courses.png', fullPage: true });
  });

  test('Admin - Badges Page', async ({ page }) => {
    await page.goto('http://localhost:3000/admin/badges', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/admin/badges.png', fullPage: true });
  });

  test('Admin - Tutoring Page', async ({ page }) => {
    await page.goto('http://localhost:3000/admin/tutoring', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/admin/tutoring.png', fullPage: true });
  });
});

test.describe('Mobile Screenshots - Tutor Role', () => {
  test.beforeEach(async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize(mobileViewport.viewport);
  });

  test('Tutor - Dashboard', async ({ page }) => {
    await page.goto('http://localhost:3000/tutoring/dashboard', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/tutor/dashboard.png', fullPage: true });
  });

  test('Tutor - Tutoring Browse Page', async ({ page }) => {
    await page.goto('http://localhost:3000/tutoring', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/tutor/tutoring-browse.png', fullPage: true });
  });

  test('Tutor - Session History', async ({ page }) => {
    await page.goto('http://localhost:3000/tutoring/history', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/tutor/history.png', fullPage: true });
  });

  test('Tutor - Messages Page', async ({ page }) => {
    await page.goto('http://localhost:3000/messages', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/tutor/messages.png', fullPage: true });
  });

  test('Tutor - Friends Page', async ({ page }) => {
    await page.goto('http://localhost:3000/friends', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/tutor/friends.png', fullPage: true });
  });

  test('Tutor - Settings Page', async ({ page }) => {
    await page.goto('http://localhost:3000/settings', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/tutor/settings.png', fullPage: true });
  });
});

test.describe('Mobile Screenshots - Learner Role', () => {
  test.beforeEach(async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize(mobileViewport.viewport);
  });

  test('Learner - Path Dashboard', async ({ page }) => {
    await page.goto('http://localhost:3000/path', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/learner/path.png', fullPage: true });
  });

  test('Learner - Tutoring Page', async ({ page }) => {
    await page.goto('http://localhost:3000/tutoring', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/learner/tutoring.png', fullPage: true });
  });

  test('Learner - Messages Page', async ({ page }) => {
    await page.goto('http://localhost:3000/messages', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/learner/messages.png', fullPage: true });
  });

  test('Learner - Friends Page', async ({ page }) => {
    await page.goto('http://localhost:3000/friends', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/learner/friends.png', fullPage: true });
  });

  test('Learner - Leaderboard', async ({ page }) => {
    await page.goto('http://localhost:3000/leaderboard', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/learner/leaderboard.png', fullPage: true });
  });

  test('Learner - Notifications', async ({ page }) => {
    await page.goto('http://localhost:3000/notifications', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/learner/notifications.png', fullPage: true });
  });

  test('Learner - Settings', async ({ page }) => {
    await page.goto('http://localhost:3000/settings', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/mobile/learner/settings.png', fullPage: true });
  });

  test('Learner - Library', async ({ page }) => {
    await page.goto('http://localhost:3000/library', { timeout: 15000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {
      console.log('Library page timeout, taking screenshot anyway');
    });
    await page.screenshot({ path: 'screenshots/mobile/learner/library.png', fullPage: true });
  });
});
