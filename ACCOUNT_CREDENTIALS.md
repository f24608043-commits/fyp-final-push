# Account Credentials

## Demo Accounts (Seeded via Admin)

These accounts are created when you run the demo seed at `/admin/demo-seed`. 

**Default Password for all demo accounts: `demo123456`**

### Learner Accounts

1. **Sarah Chen**
   - Email: `sarah.chen.demo@lego.app`
   - Password: `demo123456`
   - Role: Learner
   - XP: 1,250
   - Streak: 15 days

2. **Alex Rivera**
   - Email: `alex.rivera.demo@lego.app`
   - Password: `demo123456`
   - Role: Learner
   - XP: 890
   - Streak: 7 days

3. **Emily Zhang**
   - Email: `emily.zhang.demo@lego.app`
   - Password: `demo123456`
   - Role: Learner
   - XP: 2,100
   - Streak: 22 days

4. **Michael Brown**
   - Email: `michael.brown.demo@lego.app`
   - Password: `demo123456`
   - Role: Learner
   - XP: 650
   - Streak: 5 days

### Tutor Account

1. **Dr. James Wilson**
   - Email: `james.wilson.demo@lego.app`
   - Password: `demo123456`
   - Role: Tutor
   - XP: 5,000
   - Streak: 45 days

---

## Real User Accounts (From Database)

These are actual user accounts that may exist in your database based on the seed data references:

### Known User IDs
- `5243362d-3b65-47d3-9e0c-a71253905dff` - Abubuakar
- `6d4310e5-548a-4b27-bcc2-280a6f9f1729` - hassam (Tutor)
- `4ed4557b-750f-46de-a53c-6ffedb9ec662` - Test Admin
- `df2718aa-53dc-4524-97af-e3278c7ae813` - Test Learner
- `53145554-68c2-43e7-84cb-70857a2e121a` - Test Tutor

**Note**: You'll need to check your Supabase dashboard or database to get the actual emails and passwords for these accounts.

---

## Setting Passwords for Demo Accounts

**To set passwords, run this SQL in your Supabase SQL Editor:**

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

**Steps:**
1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Paste the SQL above
4. Click "Run"
5. All demo accounts will now have password: `demo123456`

---

## Admin Access

To access admin features, you need an account with `role: "admin"` in the profiles table. Check your existing accounts or create one:

### Creating an Admin Account

1. Sign up a new account at `/sign-up`
2. Go to Supabase Dashboard → SQL Editor
3. Run:

```sql
UPDATE profiles 
SET role = 'admin' 
WHERE id = 'YOUR_USER_ID';
```

Replace `YOUR_USER_ID` with your actual user ID (found in Supabase Auth → Users).

---

## Quick Start for Testing

1. **Seed Demo Data**: Visit `/admin/demo-seed` and click "Seed Everything"
2. **Set Passwords**: Use the SQL above to set `demo123456` for all demo accounts
3. **Login as Learner**: Use `sarah.chen.demo@lego.app` / `demo123456`
4. **Login as Tutor**: Use `james.wilson.demo@lego.app` / `demo123456`
5. **Make Yourself Admin**: Update your profile role to 'admin' in the database
6. **Access Admin Panel**: Visit `/admin`

---

## Troubleshooting

**Can't sign in with demo accounts?**
- Ensure passwords are set using the SQL above
- Check that `email_confirmed_at` is set in auth.users
- Verify the account exists in both auth.users and profiles tables

**Admin panel not accessible?**
- Verify your profile has `role = 'admin'`
- Check that you're signed in with the correct account
- Clear browser cache and try again

**Feed not showing posts?**
- Ensure demo data is seeded
- Check that friendships are created between users
- Verify posts have `isDeleted = false`
