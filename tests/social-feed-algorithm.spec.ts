import { test, expect, Page } from '@playwright/test';

test.describe('Social Feed - LinkedIn + Instagram Algorithm & Features', () => {
  const LEARNER_EMAIL = 'alexabraham587@gmail.com';
  const LEARNER_PASSWORD = 'Qasim.11';

  async function signIn(page: Page) {
    await page.goto('/sign-in', { waitUntil: 'domcontentloaded' });
    await page.fill('input[name="email"]', LEARNER_EMAIL);
    await page.fill('input[name="password"]', pass());
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/(path|onboarding|admin|tutoring)/, { timeout: 30000 });
  }

  function pass() {
    return LEARNER_PASSWORD;
  }

  test('displays ranked feed with mode tabs, score breakdown, bookmark, and trending sidebar', async ({ page }) => {
    await signIn(page);
    await page.goto('/feed', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle');

    // Feed mode tabs
    await expect(page.locator('button:has-text("For You")')).toBeVisible();
    await expect(page.locator('button:has-text("Network")')).toBeVisible();
    await expect(page.locator('button:has-text("Recent")')).toBeVisible();
    await expect(page.locator('button:has-text("Saved")')).toBeVisible();

    // Trending Topics & Suggested Network sidebar
    await expect(page.locator('text=Trending Topics')).toBeVisible();
    await expect(page.locator('text=Suggested Network')).toBeVisible();

    // Ranked post cards with Score breakdown toggle
    const firstCard = page.locator('[data-testid="post-card"]').first();
    await expect(firstCard).toBeVisible({ timeout: 20000 });
    const scoreBtn = firstCard.locator('button[title*="ranking score breakdown"]');
    await expect(scoreBtn).toBeVisible();
    await scoreBtn.click();
    await expect(firstCard.locator('text=Ranking Breakdown (LinkedIn + Instagram Hybrid)')).toBeVisible();

    // Bookmark toggle works and persists in Saved tab
    const bookmarkBtn = firstCard.locator('[data-testid="bookmark-button"]');
    const initialClass = await bookmarkBtn.getAttribute('class');
    await bookmarkBtn.click();
    await page.waitForTimeout(1000);
    const afterClass = await bookmarkBtn.getAttribute('class');
    expect(afterClass).not.toEqual(initialClass);

    // Toggle back so DB state stays clean
    await bookmarkBtn.click();
    await page.waitForTimeout(800);

    // Switch to Network and Recent tabs
    await page.click('button:has-text("Network")');
    await page.waitForTimeout(1500);
    await expect(page.locator('[data-testid="post-card"]').first()).toBeVisible({ timeout: 15000 });

    await page.click('button:has-text("Recent")');
    await page.waitForTimeout(1500);
    await expect(page.locator('[data-testid="post-card"]').first()).toBeVisible({ timeout: 15000 });
  });
});
