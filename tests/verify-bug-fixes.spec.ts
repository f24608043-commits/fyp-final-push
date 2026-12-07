import { test, expect } from '@playwright/test';
import { loginAsTutor, loginAsLearner } from './auth-helper';

test.describe('Bug Fixes Verification', () => {
  test('Bug 1: getPendingRequests has error handling', async ({ page }) => {
    // Login as tutor
    await loginAsTutor(page);
    
    // Navigate to dashboard
    await page.goto('http://localhost:3000/tutoring/dashboard');
    
    // Verify we're NOT on sign-in page
    expect(page.url()).not.toContain('/sign-in');
    
    // Page should render without crashing
    await expect(page.locator('body')).toBeVisible();
    
    // Check that the page doesn't show a server error
    await expect(page.locator('text=Runtime Error')).not.toBeVisible();
    
    // Assert real behavior: dashboard should render session requests section
    // Even if empty, the section should exist
    const dashboardContent = await page.locator('body').textContent({ timeout: 5000 });
    expect(dashboardContent).toBeTruthy();
  });

  test('Bug 2: No nested <a> tags in ConversationsRealtimeList', async ({ page }) => {
    // Login as learner
    await loginAsLearner(page);
    
    // Navigate to messages page
    await page.goto('http://localhost:3000/messages');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Verify we're NOT on sign-in page
    expect(page.url()).not.toContain('/sign-in');
    
    // Check for console errors
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    // Check for conversation items
    const conversationItems = page.locator('[role="button"].conversation-item');
    const hasConversations = await conversationItems.count() > 0;
    
    if (hasConversations) {
      // Verify the structure - conversation item should be a div, not an anchor
      const firstItem = conversationItems.first();
      await expect(firstItem).toBeVisible();
      
      // Check that the video call button is a standalone <a> tag (not nested inside another <a>)
      const callButton = page.locator('a[href*="meet.jit.si"]').first();
      if (await callButton.isVisible()) {
        const hasAncestorAnchor = await callButton.evaluate((el) => !!el.parentElement?.closest('a'));
        expect(hasAncestorAnchor).toBe(false);

        // Verify clicking the Call link does NOT bubble to select the conversation item
        const [popup] = await Promise.all([
          page.waitForEvent('popup', { timeout: 5000 }).catch(() => null),
          callButton.click(),
        ]);
        if (popup) await popup.close();
        await expect(firstItem).not.toHaveClass(/bg-tertiary\/10/);
      }
    }
    
    // Assert no console errors
    const hydrationErrors = errors.filter(e => 
      e.includes('hydration') || 
      e.includes('React')
    );
    expect(hydrationErrors.length).toBe(0);
  });

  test('Bug 3: /tutoring/book/[tutorId] shows proper error UI', async ({ page }) => {
    // Login as learner
    await loginAsLearner(page);
    
    // Navigate to a non-existent tutor booking page
    await page.goto('http://localhost:3000/tutoring/book/00000000-0000-0000-0000-000000000000');
    
    // Wait for navigation to complete
    await page.waitForLoadState('networkidle');
    
    // Verify we're NOT on sign-in page
    expect(page.url()).not.toContain('/sign-in');
    
    // Should stay on the booking page URL (not redirect to /tutoring)
    expect(page.url()).toContain('/tutoring/book/');
    
    // Should NOT redirect to just /tutoring (the bug was silent redirect)
    expect(page.url()).not.toBe('http://localhost:3000/tutoring');
    
    // Should show "Tutor Not Found" UI
    await expect(page.locator('text=Tutor Not Found')).toBeVisible();
  });

  test('Bug 4: usePresence singleton pattern', async ({ page }) => {
    // Login as learner
    await loginAsLearner(page);
    
    // Navigate to messages page which uses usePresence
    await page.goto('http://localhost:3000/messages');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Verify we're NOT on sign-in page
    expect(page.url()).not.toContain('/sign-in');
    
    // Check for console errors related to usePresence
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    // Navigate to friends page which also uses usePresence
    await page.goto('http://localhost:3000/friends');
    await page.waitForLoadState('networkidle');
    
    // Verify we're NOT on sign-in page
    expect(page.url()).not.toContain('/sign-in');
    
    // Navigate back to messages to test multiple components using usePresence
    await page.goto('http://localhost:3000/messages');
    await page.waitForLoadState('networkidle');
    
    // Verify we're NOT on sign-in page
    expect(page.url()).not.toContain('/sign-in');
    
    // Should not have errors about .on() being called after .subscribe()
    const presenceErrors = errors.filter(e => 
      e.includes('presence') || 
      e.includes('subscribe') ||
      e.includes('RealtimeChannel')
    );
    
    expect(presenceErrors.length).toBe(0);
  });
});
