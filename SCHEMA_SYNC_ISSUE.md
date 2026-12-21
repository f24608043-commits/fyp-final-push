# Database Schema Sync Issue

## Problem

The database schema is out of sync with the code schema defined in `db/schema.ts`. This causes authentication to fail with the error:

```
Database error querying schema
```

## Root Cause

When running `npx drizzle-kit push`, the following schema changes were detected that require data loss:

### Tables Requiring Truncation (to add unique constraints):

1. **lessons** (67 items) - Add `lessons_unit_id_order_index_unique`
2. **units** (21 items) - Add `units_course_id_order_index_unique`
3. **user_progress** (21 items) - Add `user_progress_user_id_lesson_id_unique`
4. **enrollments** (16 items) - Add `enrollments_user_id_course_id_unique`
5. **tutor_enrollments** (12 items) - Add `tutor_enrollments_tutor_id_learner_id_unique`
6. **friendships** (57 items) - Add `friendships_requester_id_addressee_id_unique`
7. **friend_streaks** (18 items) - Add `friend_streaks_friendship_id_unique`
8. **daily_activity_log** (6 items) - Add `daily_activity_log_user_id_activity_date_unique`
9. **badges** (30 items) - Add `badges_name_unique`
10. **user_badges** (11 items) - Add `user_badges_user_id_badge_id_unique`
11. **tutor_profiles** (4 items) - Add `tutor_profiles_tutor_id_unique`
12. **conversations** (13 items) - Add `conversations_direct_key_unique`
13. **post_bookmarks** (8 items) - Add `post_bookmarks_post_id_user_id_unique`
14. **post_likes** (60 items) - Add `post_likes_post_id_user_id_unique`
15. **conversation_members** (46 items) - Add `conversation_members_conversation_id_user_id_unique`
16. **post_views** (75 items) - Add `post_views_post_id_user_id_unique`

### Tables to be Deleted:
- **message_rate_limits** (12 items) - This table will be deleted

## Impact

- **Authentication fails** - The `signIn` action cannot query the profiles table due to schema mismatch
- **Demo accounts cannot log in** - Even though they exist in auth.users, the profile query fails
- **All authenticated tests fail** - Any test requiring sign-in will fail

## Solutions

### Option 1: Sync Schema (CAUSES DATA LOSS)

Run the schema sync which will truncate the affected tables:

```bash
npx drizzle-kit push
```

**Warning:** This will:
- Delete all data in 16 tables
- Delete the message_rate_limits table entirely
- Require re-seeding all demo data

**Steps after sync:**
1. Run `npx drizzle-kit push` and confirm the changes
2. Re-seed demo data at `/admin/demo-seed`
3. Re-set passwords for demo accounts
4. Re-run tests

### Option 2: Manual Schema Fix (Preserve Data)

Manually add the missing unique constraints without truncating data:

1. Identify which unique constraints are actually missing
2. Add them one by one using SQL
3. Handle any duplicate data conflicts manually
4. Re-run tests

This is more complex but preserves existing data.

### Option 3: Update Code Schema to Match Database

If the database schema is correct and the code schema is wrong:

1. Review `db/schema.ts`
2. Remove the unique constraints that don't exist in the database
3. Update the code to handle potential duplicates
4. Re-run tests

## Recommendation

**For testing purposes:** Use Option 1 (sync schema) since this is a development environment and data can be re-seeded.

**For production:** Use Option 2 (manual fix) to preserve user data.

## Current Test Status

### Passing Tests (No Authentication Required): 29/29 ✓

- Smoke tests: 5/5 PASSED
- Navigation tests: 2/2 PASSED
- Design verification: 8/8 PASSED
- Responsive shell: 14/14 PASSED

### Failing Tests (Require Authentication): ~250 tests

- All tests requiring sign-in fail due to schema mismatch
- Login tests fail with "Database error querying schema"
- Feed, messaging, admin, tutor, learner tests all fail

## Next Steps

1. Decide on schema sync approach
2. Execute the chosen solution
3. Re-seed demo data if needed
4. Re-run full test suite
5. Fix any remaining issues
