# Demo Data Seeding Report

## Overview
This document outlines the procedure for seeding demo data into the LEGO Learning platform, including demo user accounts and sample feed posts to create a LinkedIn-style social learning experience.

---

## Procedure

### Option 1: Using Admin Page (Recommended)

**Steps:**
1. Sign in as an admin user at `http://localhost:3000/sign-in`
2. Navigate to `http://localhost:3000/admin/demo-seed`
3. Review the demo accounts and sample posts that will be created
4. Click one of the following buttons:
   - **Seed Profiles**: Creates 5 demo user accounts only
   - **Seed Posts**: Creates 10 sample posts from demo accounts
   - **Seed Everything**: Creates both profiles and posts in one click
5. Visit `http://localhost:3000/feed` to view the seeded content

**Advantages:**
- Uses existing server database connection
- No need to manage environment variables
- Visual preview of what will be created
- Can be done through the web interface

### Option 2: Using Command Line Script

**Prerequisites:**
- Create `.env.local` file in project root with database credentials
- Install dependencies: `npm install`

**Steps:**
1. Ensure `.env.local` contains:
   ```
   DATABASE_URL="postgresql://postgres.vufotbwruytqvjrpyjqv:ku3hMRGzICeI88fX@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres"
   ```
2. Run the script:
   ```bash
   npx tsx scripts/run-demo-seed.ts
   ```
3. The script will output progress and confirmation
4. Visit `http://localhost:3000/feed` to view results

**Advantages:**
- Can be automated in CI/CD
- Faster for repeated seeding
- No need to sign in

---

## Demo Accounts

The seeding process creates 5 demo user accounts with the following profiles:

### 1. Sarah Chen
- **Role**: Learner
- **XP**: 1,250
- **Streak**: 15 days
- **Daily Goal**: 30 minutes
- **UUID**: `00000000-0000-0000-0000-000000000001`
- **Profile**: Active learner with consistent engagement

### 2. Alex Rivera
- **Role**: Learner
- **XP**: 890
- **Streak**: 7 days
- **Daily Goal**: 20 minutes
- **UUID**: `00000000-0000-0000-0000-000000000002`
- **Profile**: Beginner learner asking questions

### 3. Dr. James Wilson
- **Role**: Tutor
- **XP**: 5,000
- **Streak**: 45 days
- **Daily Goal**: 60 minutes
- **UUID**: `00000000-0000-0000-0000-000000000003`
- **Profile**: Experienced tutor sharing resources

### 4. Emily Zhang
- **Role**: Learner
- **XP**: 2,100
- **Streak**: 22 days
- **Daily Goal**: 45 minutes
- **UUID**: `00000000-0000-0000-0000-000000000004`
- **Profile**: Dedicated learner celebrating achievements

### 5. Michael Brown
- **Role**: Learner
- **XP**: 650
- **Streak**: 5 days
- **Daily Goal**: 15 minutes
- **UUID**: `00000000-0000-0000-0000-000000000005`
- **Profile**: New learner discovering resources

---

## Sample Posts

The seeding process creates 10 sample posts distributed across the demo accounts:

### Post 1: Achievement
- **Author**: Sarah Chen
- **Type**: Achievement
- **Content**: "Just completed my first Python lesson! 🐍 The interactive quizzes really helped me understand the concepts. #learning #python #beginner"
- **Hashtags**: #learning, #python, #beginner
- **Timestamp**: 0 hours ago

### Post 2: Question
- **Author**: Alex Rivera
- **Type**: Question
- **Content**: "Anyone else struggling with recursion? I've been stuck on this concept for days. Looking for study buddies! #help #programming #recursion"
- **Hashtags**: #help, #programming, #recursion
- **Timestamp**: 6 hours ago

### Post 3: Resource
- **Author**: Dr. James Wilson
- **Type**: Resource
- **Content**: "New tutoring slots available this weekend! I'm teaching JavaScript fundamentals and React basics. Book your session now! #tutoring #javascript #react"
- **Hashtags**: #tutoring, #javascript, #react
- **Timestamp**: 12 hours ago

### Post 4: Milestone
- **Author**: Emily Zhang
- **Type**: Milestone
- **Content**: "🎉 Just earned my 'First Steps' badge! 5 lessons completed and counting. The gamification really keeps me motivated. #achievement #milestone"
- **Hashtags**: #achievement, #milestone
- **Timestamp**: 18 hours ago

### Post 5: Resource
- **Author**: Michael Brown
- **Type**: Resource
- **Content**: "Found this amazing resource for learning data structures. Highly recommend checking it out! #resource #learning #datastructures"
- **Hashtags**: #resource, #learning, #datastructures
- **Timestamp**: 24 hours ago

### Post 6: General
- **Author**: Sarah Chen
- **Type**: General
- **Content**: "Day 30 of my learning streak! 📈 Consistency is key. Anyone want to join a study group for the upcoming course? #streak #consistency #studygroup"
- **Hashtags**: #streak, #consistency, #studygroup
- **Timestamp**: 30 hours ago

### Post 7: General
- **Author**: Dr. James Wilson
- **Type**: General
- **Content**: "Great session with my students today! We covered advanced CSS techniques and responsive design. Remember: mobile-first approach is the way to go! #tutoring #css #webdev"
- **Hashtags**: #tutoring, #css, #webdev
- **Timestamp**: 36 hours ago

### Post 8: Achievement
- **Author**: Alex Rivera
- **Type**: Achievement
- **Content**: "Finally understood async/await in JavaScript! The visual explanations in the lessons made all the difference. #javascript #async #breakthrough"
- **Hashtags**: #javascript, #async, #breakthrough
- **Timestamp**: 42 hours ago

### Post 9: Question
- **Author**: Emily Zhang
- **Type**: Question
- **Content**: "Looking for recommendations on the best practices for database design. Building my first full-stack project and want to get it right. #help #database #fullstack"
- **Hashtags**: #help, #database, #fullstack
- **Timestamp**: 48 hours ago

### Post 10: General
- **Author**: Michael Brown
- **Type**: General
- **Content**: "Just joined the platform and already loving it! The community here is so supportive. Shoutout to everyone who helped me get started! #community #newbie #grateful"
- **Hashtags**: #community, #newbie, #grateful
- **Timestamp**: 54 hours ago

---

## Post Type Distribution

| Type | Count | Authors |
|------|-------|---------|
| Achievement | 2 | Sarah Chen, Alex Rivera |
| Question | 2 | Alex Rivera, Emily Zhang |
| Resource | 2 | Dr. James Wilson, Michael Brown |
| Milestone | 1 | Emily Zhang |
| General | 3 | Sarah Chen, Dr. James Wilson, Michael Brown |

---

## Hashtag Distribution

| Hashtag | Count | Context |
|---------|-------|---------|
| #learning | 3 | General learning discussions |
| #python | 1 | Python-specific content |
| #beginner | 1 | Beginner topics |
| #help | 2 | Questions seeking assistance |
| #programming | 1 | Programming concepts |
| #recursion | 1 | Specific algorithm topic |
| #tutoring | 2 | Tutor-related posts |
| #javascript | 2 | JavaScript content |
| #react | 1 | React framework |
| #achievement | 1 | Badge achievements |
| #milestone | 1 | Major milestones |
| #resource | 1 | Resource sharing |
| #datastructures | 1 | Data structures topic |
| #streak | 1 | Learning streaks |
| #consistency | 1 | Consistency in learning |
| #studygroup | 1 | Study group requests |
| #css | 1 | CSS styling |
| #webdev | 1 | Web development |
| #async | 1 | Async programming |
| #breakthrough | 1 | Learning breakthroughs |
| #database | 1 | Database topics |
| #fullstack | 1 | Full-stack development |
| #community | 1 | Community appreciation |
| #newbie | 1 | New user experiences |
| #grateful | 1 | Gratitude posts |

---

## Feed Visibility

After seeding, the feed will display posts based on the platform's visibility rules:

1. **Own posts**: Users see their own posts
2. **Friends' posts**: Posts from accepted friends
3. **Group posts**: Posts from members of shared study groups

**Note**: Since the demo accounts are not connected via friendships or groups initially, you may need to:
- Create friendships between demo accounts via `/friends`
- Add demo accounts to study groups
- Or modify the feed visibility logic temporarily for demo purposes

---

## Technical Implementation

### Database Tables Affected

1. **profiles**: 5 new/updated demo profiles
2. **posts**: 10 new posts with metadata
3. **post_hashtags**: ~25 hashtag associations

### Server Actions Used

- `seedDemoProfiles()`: Creates/updates demo user profiles
- `seedDemoPosts()`: Creates sample posts with hashtags
- `seedFullDemo()`: Combines both operations

### File Locations

- **Actions**: `app/admin/demo-seed/actions.ts`
- **Page**: `app/admin/demo-seed/page.tsx`
- **Script**: `scripts/run-demo-seed.ts`

---

## Verification

After seeding, verify the data by:

1. **Check Profiles**:
   - Visit `/admin/users` to see demo accounts
   - Verify XP, streak, and role values

2. **Check Feed**:
   - Visit `/feed` to see sample posts
   - Verify post types and hashtags
   - Check timestamps are staggered

3. **Check Hashtags**:
   - Click on any hashtag to filter posts
   - Visit `/feed/tag/[tagname]` for specific tags

---

## Reset/Cleanup

To remove demo data:

1. **Delete Posts**:
   ```sql
   DELETE FROM post_hashtags WHERE post_id IN (
     SELECT id FROM posts WHERE author_id IN (
       '00000000-0000-0000-0000-000000000001',
       '00000000-0000-0000-0000-000000000002',
       '00000000-0000-0000-0000-000000000003',
       '00000000-0000-0000-0000-000000000004',
       '00000000-0000-0000-0000-000000000005'
     )
   );
   DELETE FROM post_likes WHERE post_id IN (
     SELECT id FROM posts WHERE author_id IN (
       '00000000-0000-0000-0000-000000000001',
       '00000000-0000-0000-0000-000000000002',
       '00000000-0000-0000-0000-000000000003',
       '00000000-0000-0000-0000-000000000004',
       '00000000-0000-0000-0000-000000000005'
     )
   );
   DELETE FROM post_comments WHERE post_id IN (
     SELECT id FROM posts WHERE author_id IN (
       '00000000-0000-0000-0000-000000000001',
       '00000000-0000-0000-0000-000000000002',
       '00000000-0000-0000-0000-000000000003',
       '00000000-0000-0000-0000-000000000004',
       '00000000-0000-0000-0000-000000000005'
     )
   );
   DELETE FROM posts WHERE author_id IN (
     '00000000-0000-0000-0000-000000000001',
     '00000000-0000-0000-0000-000000000002',
     '00000000-0000-0000-0000-000000000003',
     '00000000-0000-0000-0000-000000000004',
     '00000000-0000-0000-0000-000000000005'
   );
   ```

2. **Delete Profiles**:
   ```sql
   DELETE FROM profiles WHERE id IN (
     '00000000-0000-0000-0000-000000000001',
     '00000000-0000-0000-0000-000000000002',
     '00000000-0000-0000-0000-000000000003',
     '00000000-0000-0000-0000-000000000004',
     '00000000-0000-0000-0000-000000000005'
   );
   ```

---

## Troubleshooting

**Issue**: Posts not appearing in feed
- **Solution**: Check that demo accounts are connected via friendships or groups, or temporarily modify feed visibility logic

**Issue**: Hashtags not clickable
- **Solution**: Ensure hashtag parsing is working correctly and post_hashtags table is populated

**Issue**: Script fails with DATABASE_URL error
- **Solution**: Ensure `.env.local` exists with correct credentials, or use admin page method

**Issue**: Duplicate profiles/posts
- **Solution**: The script updates existing profiles instead of creating duplicates. To force recreation, delete existing data first

---

## Summary

This demo data seeding system provides:
- **5 realistic demo accounts** with varied roles and engagement levels
- **10 sample posts** covering different post types and learning topics
- **25+ hashtags** for content discovery and filtering
- **Staggered timestamps** for realistic feed appearance
- **Two seeding methods** (admin page and CLI script) for flexibility

The result is a LinkedIn-style social learning feed that demonstrates the platform's community features and provides a realistic testing environment.
