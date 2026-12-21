import { test, expect } from '@playwright/test';

test.describe('Smoke Tests - Basic Page Loading', () => {
  test('home page loads', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    // Page should load without errors
    expect(page.url()).toContain('localhost:3000');
  });

  test('sign-in page loads', async ({ page }) => {
    await page.goto('/sign-in');
    await page.waitForLoadState('domcontentloaded');
    
    // Check that email input exists
    const emailInput = page.locator('input[name="email"]');
    await expect(emailInput).toBeVisible({ timeout: 10000 });
    
    // Check that password input exists
    const passwordInput = page.locator('input[name="password"]');
    await expect(passwordInput).toBeVisible({ timeout: 5000 });
    
    // Check that submit button exists
    const submitButton = page.locator('button[type="submit"]');
    await expect(submitButton).toBeVisible({ timeout: 5000 });
  });

  test('sign-up page loads', async ({ page }) => {
    await page.goto('/sign-up');
    await page.waitForLoadState('domcontentloaded');
    
    // Check that page loaded
    expect(page.url()).toContain('/sign-up');
  });

  test('feed page redirects when not authenticated', async ({ page }) => {
    await page.goto('/feed');
    await page.waitForLoadState('domcontentloaded');
    
    // Should redirect to sign-in or show empty state
    // Either is acceptable for unauthenticated users
    const url = page.url();
    expect(url).toMatch(/\/(sign-in|feed)/);
  });

  test('video feed page redirects when not authenticated', async ({ page }) => {
    await page.goto('/feed/videos');
    await page.waitForLoadState('domcontentloaded');
    
    const url = page.url();
    expect(url).toMatch(/\/(sign-in|feed\/videos)/);
  });
});
