# Known Issues and Failures
**Date:** December 22, 2026
**Project:** LEGO Learn And Go (FYP Project 2)

## Critical Issues

### 1. Admin Account Not Configured
**Severity:** High
**Status:** Open
**Impact:** Admin-specific tests are skipped, admin functionality cannot be fully tested

**Details:**
- Admin demo account with UUID `00000000-0000-0000-0000-000000000003` is not set up
- Admin login tests are skipped
- Admin search functionality tests are skipped due to login failure
- Admin pages load but full functionality cannot be verified

**Affected Tests:**
- `tests/login-verification.spec.ts` - Admin can log in (skipped)
- `tests/admin-functionality.spec.ts` - Admin users page search functionality (skipped)
- `tests/comprehensive-admin.spec.ts` - Limited verification

**Resolution Required:**
- Create admin account in Supabase Auth
- Set up corresponding profile with `role: 'admin'`
- Update demo seeding script to include admin account

---

### 2. Overly Permissive RLS Policy on auth.users
**Severity:** High (Security)
**Status:** Open
**Impact:** Security vulnerability in production

**Details:**
- RLS is enabled on `auth.users` table with an `allow_all` policy
- This allows any authenticated user to query all user data
- Not suitable for production deployment
- Was added as a temporary fix to resolve login failures

**Current Policy:**
```sql
CREATE POLICY "allow_all" ON auth.users
FOR ALL
USING (true)
WITH CHECK (true)
```

**Resolution Required:**
- Implement proper RLS policies for `auth.users`
- Policies should restrict access based on:
  - User's own account (self-access)
  - Admin role for administrative access
  - Specific business rules for user data access

**Recommended Policy Structure:**
```sql
-- Allow users to see their own data
CREATE POLICY "users_select_own" ON auth.users
FOR SELECT
USING (auth.uid() = id);

-- Allow admins to see all users
CREATE POLICY "users_select_admin" ON auth.users
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);
```

---

## Medium Priority Issues

### 3. Schema Drift Risk
**Severity:** Medium
**Status:** Mitigated
**Impact:** Potential for schema mismatches in future

**Details:**
- Drizzle schema (`db/schema.ts`) was out of sync with actual database
- Unique constraints were removed to match database
- No automated schema migration process in place
- Manual changes can lead to future drift

**Resolution Required:**
- Implement Drizzle Kit for schema migrations
- Set up migration workflow:
  - Generate migrations with `drizzle-kit generate`
  - Apply migrations with `drizzle-kit migrate`
  - Version control migration files
- Add pre-commit hooks to check schema consistency

---

### 4. Demo Account Management
**Severity:** Medium
**Status:** Partially Resolved
**Impact:** Test reliability and demo functionality

**Details:**
- Demo accounts were recreated using custom script
- Not integrated with the `/admin/demo-seed` page
- Demo seeding page may not work correctly with current auth setup
- Manual intervention required for demo account maintenance

**Current Demo Accounts:**
- `sarah.chen.demo@lego.app` (learner) - ✓ Working
- `james.wilson.demo@lego.app` (tutor) - ✓ Working
- `alex.rivera.demo@lego.app` (learner) - Status unknown
- `emily.zhang.demo@lego.app` (learner) - Status unknown
- `michael.brown.demo@lego.app` (learner) - Status unknown

**Resolution Required:**
- Integrate demo account creation with `/admin/demo-seed` page
- Update `app/admin/demo-seed/actions.ts` to use Supabase Auth API
- Ensure all 5 demo accounts are created and functional
- Add password reset functionality for demo accounts

---

### 5. Missing Demo Data for Specific Features
**Severity:** Medium
**Status:** Open
**Impact:** Some tests are skipped

**Details:**
- Session booking tests are partially skipped
- RLS tests for social feed are skipped
- Some E2E tests skip due to missing demo data
- Tutor availability data may not be seeded

**Affected Tests:**
- `tests/session-booking.spec.ts` - Book session button test (skipped)
- `tests/social-feed.spec.ts` - Non-friend RLS test (skipped)
- `tests/e2e/critical-operations.spec.ts` - Some flows skipped

**Resolution Required:**
- Enhance demo seeding to include:
  - Tutor availability slots
  - Session bookings
  - Friend relationships between demo accounts
  - Sample course/lesson data
  - Achievement data

---

## Low Priority Issues

### 6. Test Data Cleanup
**Severity:** Low
**Status:** Open
**Impact:** Test database may accumulate stale data

**Details:**
- Tests create users but may not clean up
- Demo account recreation script deletes old users
- No automated cleanup between test runs
- Could affect test reliability over time

**Resolution Required:**
- Implement test database cleanup strategy
- Use test transactions that rollback after tests
- Or use dedicated test database that can be reset

---

### 7. Environment Variable Management
**Severity:** Low
**Status:** Open
**Impact:** Development workflow friction

**Details:**
- Multiple scripts require manual environment variable setup
- `SUPABASE_SERVICE_ROLE_KEY` not available in `.env.local`
- Some scripts fail without proper env configuration
- No centralized env management

**Resolution Required:**
- Document required environment variables
- Add `.env.example` file
- Ensure all scripts can load env from `.env.local`
- Consider using a config management library

---

### 8. TypeScript Type Errors in Scripts
**Severity:** Low
**Status:** Open
**Impact:** Development experience

**Details:**
- TypeScript errors in helper scripts:
  - `scripts/setup-demo-accounts.ts` - `process` not found
  - `scripts/check-schema.ts` - `process` not found
  - `scripts/create-demo-users-supabase.ts` - Type errors
- Scripts still run but show lint errors
- Missing `@types/node` dependency

**Resolution Required:**
- Install `@types/node` package
- Add proper type definitions
- Fix TypeScript configuration if needed

---

## Skipped Tests Summary

| Test File | Test Name | Reason for Skip |
|-----------|-----------|-----------------|
| `login-verification.spec.ts` | Admin can log in | Admin account not set up |
| `social-feed.spec.ts` | Non-friend cannot see friends-only post | RLS test requires specific setup |
| `session-booking.spec.ts` | Book session button is present | Missing demo data |
| `admin-functionality.spec.ts` | Admin users page search functionality | Admin login failed |
| `e2e/critical-operations.spec.ts` | Various flows | Missing demo accounts for specific roles |

---

## Potential Production Issues

### 9. Hardcoded Database Credentials
**Severity:** High (Production)
**Status:** N/A (Development Only)
**Impact:** Security risk if deployed to production

**Details:**
- Some scripts have hardcoded DATABASE_URL
- Database URL contains credentials
- Should use environment variables in production

**Files Affected:**
- `scripts/test-db-query.ts`
- `scripts/check-auth-users.ts`
- `scripts/check-auth-schema.ts`
- `scripts/add-auth-policy.ts`
- `scripts/recreate-demo-accounts.ts`

**Resolution Required:**
- Remove hardcoded credentials from all scripts
- Ensure all scripts use environment variables
- Add validation for required env variables
- Document env variable requirements

---

### 10. Raw SQL in Authentication Flow
**Severity:** Medium
**Status:** Temporary Fix
**Impact:** Bypasses ORM type safety

**Details:**
- `app/auth/actions.ts` uses raw SQL for profile queries
- Bypasses Drizzle ORM schema validation
- Was added to work around schema mismatch issues
- Should revert to Drizzle once schema is stable

**Resolution Required:**
- Once schema is fully synchronized and stable
- Revert to using Drizzle ORM queries
- Ensure schema migrations are in place first
- Test thoroughly after reverting

---

## Recommendations

### Immediate Actions (Before Production)
1. **Set up admin account** - Critical for admin functionality
2. **Implement proper RLS policies** - Security requirement
3. **Remove hardcoded credentials** - Security requirement
4. **Set up schema migrations** - Prevent future drift

### Short-term Actions (Next Sprint)
1. **Integrate demo seeding with admin page** - Improve workflow
2. **Add missing demo data** - Enable skipped tests
3. **Fix TypeScript errors** - Improve DX
4. **Implement test cleanup** - Improve test reliability

### Long-term Actions
1. **CI/CD integration** - Automated testing
2. **Monitoring and alerting** - Production health
3. **Performance optimization** - Scale considerations
4. **Security audit** - Production readiness

---

## Summary

**Total Issues Identified:** 10
- Critical: 2
- Medium: 4
- Low: 3
- Production: 1

**Total Skipped Tests:** 5
- Due to missing admin account: 2
- Due to missing demo data: 2
- Due to RLS setup: 1

**Overall Assessment:**
The application is functional for development and testing purposes. However, several issues need to be addressed before production deployment, particularly around security (RLS policies, hardcoded credentials) and admin functionality (admin account setup).
