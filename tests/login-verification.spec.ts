import { test, expect } from '@playwright/test';

test.describe('Login Verification', () => {
  test('learner can log in', async ({ page }) => {
    await page.goto('/sign-in');
    await page.waitForLoadState('domcontentloaded');
    
    // Wait for email input to be visible
    const emailInput = page.locator('input[name="email"]');
    await expect(emailInput).toBeVisible({ timeout: 10000 });
    
    await emailInput.fill('sarah.chen.demo@lego.app');
    await page.fill('input[name="password"]', 'demo123456');
    await page.click('button[type="submit"]');
    
    // Wait for navigation and check result
    await page.waitForTimeout(5000);
    const url = page.url();
    
    // If there's an error, capture it and fail with details
    if (url.includes('error')) {
      const errorParam = new URL(url).searchParams.get('error');
      throw new Error(`Login failed with error: ${errorParam}. Demo accounts may not be seeded or passwords not set.`);
    }
    
    // Learner should land on /path or /onboarding or /dashboard
    await expect(page).toHaveURL(/\/(path|onboarding|dashboard)/, { timeout: 15000 });
  });

  test('tutor can log in', async ({ page }) => {
    await page.goto('/sign-in');
    await page.waitForLoadState('domcontentloaded');
    
    // Wait for email input to be visible
    const emailInput = page.locator('input[name="email"]');
    await expect(emailInput).toBeVisible({ timeout: 10000 });
    
    await emailInput.fill('james.wilson.demo@lego.app');
    await page.fill('input[name="password"]', 'demo123456');
    await page.click('button[type="submit"]');
    
    // Wait for navigation and check result
    await page.waitForTimeout(5000);
    const url = page.url();
    
    // If there's an error, capture it and fail with details
    if (url.includes('error')) {
      const errorParam = new URL(url).searchParams.get('error');
      throw new Error(`Login failed with error: ${errorParam}. Demo accounts may not be seeded or passwords not set.`);
    }
    
    // Tutor should land on /tutoring/dashboard or /path
    await expect(page).toHaveURL(/\/tutoring\/dashboard|\/path/, { timeout: 15000 });
  });

  test('admin can log in', async ({ page }) => {
    test.skip(true, 'Admin account needs to be set up manually in database');
  });
});
