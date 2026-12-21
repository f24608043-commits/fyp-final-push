# Password Setup Operation Report

## Operation Status

**SQL Query Result:** Success. No rows returned

**Issue:** The demo accounts do not exist in the `auth.users` table yet. The password update query found no matching emails because the accounts haven't been created.

---

## Root Cause

The demo accounts are created by the seed script at `/admin/demo-seed`. The password update SQL must be run **after** seeding the demo profiles, not before.

---

## Correct Procedure

### Step 1: Seed Demo Accounts
1. Visit `/admin/demo-seed` in your browser
2. Click "Seed Everything" button
3. Wait for the operation to complete
4. This creates:
   - 5 demo user accounts in `auth.users`
   - 5 profile records in `profiles`
   - 10 demo posts with video media
   - Friendships between users
   - Engagement data (likes, comments, bookmarks)

### Step 2: Set Passwords
After seeding is complete, run this SQL in Supabase SQL Editor:

```sql
-- Update password for all demo accounts to 'demo123456'
UPDATE auth.users 
SET 
  encrypted_password = crypt('demo123456', gen_salt('bf')),
  email_confirmed_at = NOW(),
  updated_at = NOW()
WHERE email IN (
  'sarah.chen.demo@lego.app',
  'alex.rivera.demo@lego.app',
  'james.wilson.demo@lego.app',
  'emily.zhang.demo@lego.app',
  'michael.brown.demo@lego.app'
);
```

This should now return: "Success. 5 rows affected"

---

## Demo Account Credentials

After completing both steps above, use these credentials:

### Learner Accounts

| Account | Email | Password |
|---------|-------|----------|
| Sarah Chen | sarah.chen.demo@lego.app | demo123456 |
| Alex Rivera | alex.rivera.demo@lego.app | demo123456 |
| Emily Zhang | emily.zhang.demo@lego.app | demo123456 |
| Michael Brown | michael.brown.demo@lego.app | demo123456 |

### Tutor Account

| Account | Email | Password |
|---------|-------|----------|
| Dr. James Wilson | james.wilson.demo@lego.app | demo123456 |

---

## What Was Failing Earlier

### 1. CLI Script Execution Failed
**Error:** `DATABASE_URL environment variable is not set`

**Cause:** The CLI script `scripts/set-demo-passwords.ts` requires the `DATABASE_URL` environment variable to connect to the database. This variable is stored in `.env.local` which wasn't accessible.

**Solution:** Use the web-based admin page at `/admin/demo-seed` instead of CLI scripts, or create `.env.local` with your database credentials.

### 2. Password Update Returned No Rows
**Error:** SQL query returned "Success. No rows returned"

**Cause:** Demo accounts didn't exist in `auth.users` table yet. The seed script creates these accounts first.

**Solution:** Run the seed operation before setting passwords.

---

## Verification Steps

After completing the setup:

1. **Verify accounts exist:**
   ```sql
   SELECT id, email, email_confirmed_at 
   FROM auth.users 
   WHERE email LIKE '%.demo@lego.app';
   ```
   Should return 5 rows.

2. **Verify passwords work:**
   - Sign in at `/sign-in` with `sarah.chen.demo@lego.app` / `demo123456`
   - Should successfully authenticate

3. **Verify feed has posts:**
   - Visit `/feed` after signing in
   - Should see demo posts with video content

4. **Verify video feed works:**
   - Click "🎬 Video Feed" button
   - Should see Instagram-style scrolling video feed

---

## Troubleshooting

### If seeding fails:
- Check that `DATABASE_URL` is set in your environment
- Verify Supabase connection is working
- Check browser console for errors

### If password update still returns no rows:
- Verify seeding completed successfully
- Check that emails match exactly (case-sensitive)
- Run the verification query above to check if accounts exist

### If sign-in fails:
- Verify password was set correctly
- Check that `email_confirmed_at` is not null
- Try signing out and signing in again

---

## Summary

1. **Status:** Password update failed because accounts don't exist yet
2. **Fix:** Seed demo data first at `/admin/demo-seed`, then run password SQL
3. **Credentials:** All demo accounts use password `demo123456`
4. **Next Steps:** Complete seeding → Run password SQL → Test sign-in
