# Comprehensive Test Plan - LEGO Learning Platform

## Test Environment Setup

**Demo Accounts:**
- Learner: `sarah.chen.demo@lego.app` / `demo123456`
- Tutor: `james.wilson.demo@lego.app` / `demo123456`
- Admin: Your personal account (set role to admin in database)

**Test URL:** `http://localhost:3000` (or your deployed URL)

---

## Test Categories

### 1. Authentication System

#### Sign Up (`/sign-up`)
- [ ] Page loads without errors
- [ ] Form displays all required fields (email, password, display name)
- [ ] Password validation works (minimum length, confirmation match)
- [ ] Email format validation works
- [ ] Successful sign-up redirects to onboarding or dashboard
- [ ] Error messages display for invalid inputs
- [ ] Duplicate email is rejected

#### Sign In (`/sign-in`)
- [ ] Page loads without errors
- [ ] Form displays email and password fields
- [ ] Valid credentials successfully sign in
- [ ] Invalid credentials show error message
- [ ] "Remember me" functionality (if implemented)
- [ ] Redirects to correct page after sign-in
- [ ] Sign out works from all pages

#### Sign Out
- [ ] Sign out button accessible from navigation
- [ ] Successfully clears session
- [ ] Redirects to sign-in page
- [ ] Cannot access protected routes after sign-out

---

### 2. Feed System

#### Main Feed (`/feed`)
- [ ] Page loads with posts
- [ ] Posts display in correct order (ranked by algorithm)
- [ ] Post composer works (create new post)
- [ ] Hashtag parsing works (#tag becomes link)
- [ ] Post type badges display correctly (achievement, resource, milestone, question)
- [ ] Author info displays (avatar, name, role, XP, streak)
- [ ] Relative timestamps display correctly (2m ago, 1h ago, etc.)
- [ ] Visibility indicator shows (Public, Friends, Group)

#### Post Interactions
- [ ] Like button toggles (filled/outline)
- [ ] Like count updates immediately
- [ ] Comment button expands comment section
- [ ] Comment form works
- [ ] Comments display with author info
- [ ] Reply functionality works
- [ ] Delete own comment works
- [ ] Bookmark button toggles
- [ ] Repost button works
- [ ] Repost with commentary works
- [ ] Delete own post works
- [ ] View count displays

#### Feed Modes
- [ ] "For You" mode works
- [ ] "Following" mode works
- [ ] "Recent" mode works
- [ ] "Saved" mode works
- [ ] Mode switching works smoothly

#### Hashtag Filtering
- [ ] Clicking hashtag filters feed
- [ ] Tag page loads with relevant posts
- [ ] Clear filter button works
- [ ] Tag URL format correct (`/feed/tag/python`)

#### Video Feed (`/feed/videos`)
- [ ] Page loads with video posts
- [ ] Full-screen vertical scrolling works
- [ ] Auto-plays current video
- [ ] Pauses other videos on scroll
- [ ] Tap video to play/pause
- [ ] Mute/unmute button works
- [ ] Double-tap to like works
- [ ] Like animation displays
- [ ] Side navigation dots work
- [ ] Post info overlay displays
- [ ] Back button returns to main feed

#### Feed Sidebar
- [ ] Trending hashtags display
- [ ] Clicking hashtag filters feed
- [ ] Suggested connections display
- [ ] Add friend button works from sidebar
- [ ] Interest graph displays
- [ ] Stats display (posts, friends, saved)

---

### 3. Profile System

#### Own Profile (`/profile`)
- [ ] Page loads with user info
- [ ] Avatar displays
- [ ] Display name shows
- [ ] XP and level display
- [ ] Streak count displays
- [ ] Daily goal displays
- [ ] Edit profile button works
- [ ] Recent posts display
- [ ] Achievements display

#### Profile Editing
- [ ] Edit form loads
- [ ] Display name can be updated
- [ ] Avatar can be uploaded
- [ ] Bio can be added
- [ ] Changes save successfully
- [ ] Validation works

#### Other User Profile (`/profile/[userId]`)
- [ ] Page loads with user info
- [ ] Cannot edit other's profile
- [ ] Add friend button displays (if not friends)
- [ ] Send message button works
- [ ] View their posts
- [ ] View their achievements

---

### 4. Friends System

#### Friends List (`/friends`)
- [ ] Page loads with friend list
- [ ] Friend cards display correctly
- [ ] Friend info shows (name, XP, streak)
- [ ] Unfriend button works
- [ ] Search/filter friends works

#### Add Friends (`/friends/add`)
- [ ] Page loads with suggested users
- [ ] Search by email/name works
- [ ] Send friend request button works
- [ ] Request status displays (pending, accepted)
- [ ] Cancel request works

#### Friend Requests
- [ ] Pending requests display
- [ ] Accept request works
- [ ] Decline request works
- [ ] Notification triggers on new request

#### Friend Streaks
- [ ] Streak count displays
- [ ] Streak updates after interaction
- [ ] Streak reset functionality (if applicable)

---

### 5. Tutoring System

#### Tutoring Dashboard (`/tutoring/dashboard`)
- [ ] Page loads for tutors
- [ ] Tutor profile displays
- [ ] Upcoming sessions list
- [ ] Past sessions list
- [ ] Create session button works
- [ ] Session stats display

#### Tutor Profile (`/tutoring/[tutorId]`)
- [ ] Page loads with tutor info
- [ ] Bio displays
- [ ] Subjects display
- [ ] Rating displays
- [ ] Total sessions count
- [ ] Reviews display (if implemented)
- [ ] Book session button works

#### Book Session (`/tutoring/book/[tutorId]`)
- [ ] Calendar displays
- [ ] Available slots show
- [ ] Time slot selection works
- [ ] Booking confirmation works
- [ ] Payment flow (if implemented)

#### Tutor Classes (`/tutoring/classes/[id]`)
- [ ] Class details display
- [ ] Students list displays
- [ ] Create assignment button works
- [ ] Assignments list displays

#### Tutor Assignments
- [ ] Create assignment form works
- [ ] Assignment details save
- [ ] Quiz creation works
- [ ] Quiz questions add
- [ ] Question types work (multiple choice, text)
- [ ] Save and publish works

#### Student Assignments View
- [ ] View assignment details
- [ ] Submit assignment works
- [ ] Take quiz works
- [ ] Quiz questions display
- [ ] Submit quiz works
- [ ] View results

---

### 6. Classes System

#### Classes Browse (`/classes/browse`)
- [ ] Page loads with available classes
- [ ] Class cards display
- [ ] Filter by subject works
- [ ] Search classes works
- [ ] Join class button works

#### Class Details (`/classes/[id]`)
- [ ] Class info displays
- [ ] Instructor info shows
- [ ] Syllabus displays
- [ ] Students count shows
- [ ] Join/leave class works

#### Class Assignments (`/classes/[id]/assignments`)
- [ ] Assignments list displays
- [ ] Assignment status shows
- [ ] View assignment details
- [ ] Submit assignment

#### Quiz System
- [ ] Quiz loads correctly
- [ ] Questions display one by one
- [ ] Answer selection works
- [ ] Navigation between questions
- [ ] Submit quiz
- [ ] Results display
- [ ] Review answers

---

### 7. Library System

#### Library Page (`/library`)
- [ ] Page loads with content
- [ ] Categories display
- [ ] Search works
- [ ] Filter by type (video, article, etc.)
- [ ] Content cards display
- [ ] View content details

#### Video Player
- [ ] Video plays
- [ ] Play/pause controls work
- [ ] Volume control works
- [ ] Fullscreen works
- [ ] Progress bar works
- [ ] Playback speed works
- [ ] Subtitles (if available)
- [ ] Related content displays

---

### 8. Messaging System

#### Messages List (`/messages`)
- [ ] Page loads with conversations
- [ ] Conversation list displays
- [ ] Last message preview shows
- [ ] Unread indicator works
- [ ] Search conversations works
- [ ] Start new conversation button works

#### Conversation View (`/messages/[id]`)
- [ ] Messages load
- [ ] Send message works
- [ ] Message displays immediately
- [ ] Typing indicator (if implemented)
- [ ] Read receipts (if implemented)
- [ ] Emoji support
- [ ] Attachment support (if implemented)
- [ ] Real-time updates work

---

### 9. Notifications

#### Notifications Page (`/notifications`)
- [ ] Page loads with notifications
- [ ] Notification types display
- [ ] Mark as read works
- [ ] Mark all as read works
- [ ] Click notification navigates correctly
- [ ] Delete notification works
- [ ] Notification settings (if implemented)

---

### 10. Leaderboard

#### Leaderboard Page (`/leaderboard`)
- [ ] Page loads with rankings
- [ ] Top users display
- [ ] XP rankings show
- [ ] Streak rankings show
- [ ] Filter by time period (weekly, monthly, all-time)
- [ ] Your position highlighted
- [ ] Click user to view profile

---

### 11. Learning Path

#### Path Page (`/path`)
- [ ] Learning path displays
- [ ] Progress indicator shows
- [ ] Completed lessons marked
- [ ] Current lesson highlighted
- [ ] Locked lessons show
- [ ] Click lesson to start
- [ ] Path visualization

---

### 12. Lesson System

#### Lesson Page (`/lesson/[lessonId]`)
- [ ] Lesson content loads
- [ ] Video/audio plays
- [ ] Text content displays
- [ ] Progress saves
- [ ] Mark complete works
- [ ] Next lesson button works
- [ ] Previous lesson button works

#### Practice Mode (`/lesson/[lessonId]/practice`)
- [ ] Practice questions load
- [ ] Answer submission works
- [ ] Feedback displays
- [ ] Score tracking
- [ ] Retry functionality

---

### 13. Dashboard

#### Main Dashboard (`/dashboard`)
- [ ] Page loads without errors
- [ ] Welcome message displays
- [ ] XP progress shows
- [ ] Streak count displays
- [ ] Daily goal progress
- [ ] Recent activity
- [ ] Recommended lessons
- [ ] Upcoming sessions
- [ ] Quick actions work

---

### 14. Settings

#### Settings Page (`/settings`)
- [ ] Page loads
- [ ] Account settings display
- [ ] Email can be updated
- [ ] Password can be changed
- [ ] Notification preferences work
- [ ] Privacy settings work
- [ ] Theme settings (if implemented)
- [ ] Delete account option (if implemented)

---

### 15. Admin Panel

#### Admin Dashboard (`/admin`)
- [ ] Page loads for admin users
- [ ] Stats display (users, posts, sessions)
- [ ] Quick actions work
- [ ] Navigation menu works

#### Admin Users (`/admin/users`)
- [ ] User list loads
- [ ] Search/filter users
- [ ] View user details
- [ ] Change user role
- [ ] Ban/unban user (if implemented)
- [ ] Delete user

#### Admin Courses (`/admin/courses`)
- [ ] Course list loads
- [ ] Create course button works
- [ ] Edit course works
- [ ] Delete course works
- [ ] Course details display

#### Admin Lessons (`/admin/lessons/[lessonId]`)
- [ ] Lesson details display
- [ ] Edit lesson content
- [ ] Update lesson metadata
- [ ] Delete lesson

#### Admin Units (`/admin/units/[unitId]`)
- [ ] Unit details display
- [ ] Manage lessons in unit
- [ ] Reorder lessons

#### Admin Badges (`/admin/badges`)
- [ ] Badge list displays
- [ ] Create badge works
- [ ] Edit badge criteria
- [ ] Delete badge

#### Admin Tutoring (`/admin/tutoring`)
- [ ] Tutor list displays
- [ ] Approve/reject tutors
- [ ] View tutor profiles
- [ ] Manage tutor sessions

#### Demo Seed (`/admin/demo-seed`)
- [ ] Page loads
- [ ] Seed profiles button works
- [ ] Seed posts button works
- [ ] Seed everything button works
- [ ] Success message displays
- [ ] Demo account info shows

#### Seed Feed (`/admin/seed-feed`)
- [ ] Page loads
- [ ] Seed button works
- [ ] Posts created successfully

---

### 16. Onboarding

#### Onboarding Flow (`/onboarding`)
- [ ] Welcome screen displays
- [ ] Step progression works
- [ ] Profile setup works
- [ ] Interest selection works
- [ ] Goal setting works
- [ ] Completion redirects to dashboard
- [ ] Skip option works (if available)

---

### 17. Responsive Design

#### Mobile (< 768px)
- [ ] Navigation collapses to hamburger menu
- [ ] Feed posts display correctly
- [ ] Forms are usable on mobile
- [ ] Touch targets are large enough
- [ ] No horizontal scrolling
- [ ] Video player works
- [ ] Tables scroll horizontally if needed

#### Tablet (768px - 1024px)
- [ ] Layout adapts correctly
- [ ] Sidebar may collapse
- [ ] Content is readable
- [ ] Interactions work

#### Desktop (> 1024px)
- [ ] Full layout displays
- [ ] Sidebar shows
- [ ] Grid layouts work
- [ ] Hover states work

---

### 18. Performance

- [ ] Page load time < 3 seconds
- [ ] Images load lazily
- [ ] Videos load progressively
- [ ] No console errors
- [ ] Smooth scrolling
- [ ] Fast navigation between pages

---

### 19. Accessibility

- [ ] Keyboard navigation works
- [ ] Screen reader compatible
- [ ] Alt text on images
- [ ] Color contrast sufficient
- [ ] Focus indicators visible
- [ ] ARIA labels on interactive elements

---

### 20. Error Handling

- [ ] 404 page displays for invalid routes
- [ ] 500 page displays for server errors
- [ ] Network errors show user-friendly messages
- [ ] Form validation errors display
- [ ] Loading states display during async operations

---

## Test Execution Instructions

### Manual Testing Steps

1. **Start the dev server:**
   ```bash
   npm run dev
   ```

2. **Open browser to:** `http://localhost:3000`

3. **Test in order:**
   - Sign up a new account
   - Complete onboarding
   - Test all features as learner
   - Sign out
   - Sign in as tutor
   - Test tutor features
   - Sign out
   - Sign in as admin
   - Test admin features

4. **Use demo accounts:**
   - Test with seeded accounts to verify demo data
   - Verify video feed with demo videos

5. **Test on multiple devices:**
   - Desktop browser (Chrome, Firefox, Safari)
   - Mobile browser (Chrome Mobile, Safari iOS)
   - Tablet if available

6. **Document results:**
   - Mark each test as PASS/FAIL
   - Note any bugs or issues
   - Take screenshots of issues
   - Record browser console errors

---

## Bug Report Template

For each failed test, document:

```
Test: [Test name]
Severity: [Critical/High/Medium/Low]
Browser: [Browser name and version]
Device: [Desktop/Mobile/Tablet]
Steps to Reproduce:
1. 
2. 
3. 
Expected Result:
Actual Result:
Error Message:
Screenshot: [Attach if applicable]
```

---

## Test Summary

After completing all tests, create a summary with:

- Total tests: ___
- Passed: ___
- Failed: ___
- Critical issues: ___
- High priority issues: ___
- Medium priority issues: ___
- Low priority issues: ___

---

## Notes

- Test with both demo accounts and new accounts
- Test edge cases (empty states, large data, network issues)
- Verify real-time features work (notifications, messaging)
- Check database integrity after tests
- Verify no data leaks between users
