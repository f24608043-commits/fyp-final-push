# LEGO Feed Functionalities Documentation

## Overview
The LEGO Feed is a social learning platform feature similar to LinkedIn, designed to foster community engagement, knowledge sharing, and peer support among learners, tutors, and admins.

---

## User Functionalities

### 1. Creating Posts

**Who can create posts:**
- All authenticated users (learners, tutors, admins)

**Post Types:**
- **General**: General updates, thoughts, or announcements
- **Achievement**: Celebrating learning milestones (e.g., completing lessons, earning badges)
- **Resource**: Sharing learning resources, articles, or tools
- **Milestone**: Major learning achievements (e.g., course completion, streak milestones)
- **Question**: Asking for help or clarification on topics

**Post Features:**
- Text content (up to 3000 characters)
- Media attachments (images, videos via Supabase Storage)
- Automatic hashtag parsing (e.g., #python #learning)
- Post type badges for visual categorization

**How to create a post:**
1. Navigate to `/feed`
2. Use the Post Composer at the top of the feed
3. Select post type (optional, defaults to "general")
4. Write your content
5. Attach media (optional)
6. Click "Post"

---

### 2. Viewing the Feed

**Feed Content:**
Users see posts from:
- Their own posts
- Posts from their friends (accepted friendships)
- Posts from group members (users in the same study groups)

**Feed Features:**
- **Infinite Scroll**: Load more posts as you scroll down
- **Real-time Updates**: Polling for new posts every 30 seconds
- **Hashtag Filtering**: Click on hashtags to filter posts by topic
- **Tag Pages**: Visit `/feed/tag/[tag]` to see all posts with a specific hashtag
- **Cursor-based Pagination**: Efficient loading of large datasets

**Post Display:**
- Author profile (name, avatar, role)
- Post type badge
- Content body with hashtag highlighting
- Media attachments (carousel for multiple images)
- Engagement metrics (likes, comments)
- Timestamp (relative time, e.g., "2 hours ago")

---

### 3. Engaging with Posts

#### Liking Posts
- **Who can like**: All authenticated users
- **How**: Click the heart icon on any post
- **Toggle**: Click again to unlike
- **Visual feedback**: Heart fills when liked, shows like count

#### Commenting on Posts
- **Who can comment**: All authenticated users
- **Comment features**:
  - Text comments (up to 1000 characters)
  - Reply to comments (threaded conversations)
  - Delete own comments
  - View comment count on post
- **How to comment**:
  1. Click the comment icon on a post
  2. Type your comment in the input field
  3. Press Enter or click "Send"
  4. To reply, click the reply icon on a comment

#### Deleting Posts
- **Who can delete**: Only the post author
- **How**: Click the delete icon on your own post
- **Soft delete**: Posts are marked as deleted but retained in database

---

### 4. Hashtags

**Features:**
- Automatic parsing from post content (e.g., #python)
- Clickable hashtags in posts
- Hashtag filtering via tag pages
- Trending hashtags (future feature)

**How to use:**
- Include hashtags in your post content using `#` symbol
- Click any hashtag to see all posts with that tag
- Visit `/feed/tag/[tagname]` directly

---

### 5. Post Visibility

**Feed Algorithm:**
Posts are visible to users based on:
1. **Own posts**: Always visible to author
2. **Friends' posts**: Visible to accepted friends
3. **Group posts**: Visible to members of shared study groups
4. **Privacy**: No public feed - only social connections

**Friendship System:**
- Send friend requests via `/friends`
- Accept/reject friend requests
- View friend list and pending requests
- Friends' posts appear in your feed

---

## Admin Functionalities

### 1. Seeding Sample Feed

**Purpose**: Add sample posts to make the feed look active for testing/demos

**How to use:**
1. Navigate to `/admin/seed-feed` (admin only)
2. View current profile count
3. Click "Seed Feed Now"
4. 10 sample posts will be created with:
   - Different post types (achievement, question, resource, milestone, general)
   - Various hashtags (#learning, #python, #javascript, etc.)
   - Assigned to existing user profiles
   - Staggered timestamps over the last few days

**Sample Post Content:**
- Achievement posts (e.g., "Just completed my first Python lesson!")
- Question posts (e.g., "Anyone else struggling with recursion?")
- Resource posts (e.g., "Found this amazing resource for data structures")
- Milestone posts (e.g., "Day 30 of my learning streak!")
- General posts (e.g., "Just joined the platform and loving it!")

---

## Technical Implementation

### Database Schema

**Posts Table:**
- `id`: UUID (primary key)
- `author_id`: UUID (references profiles)
- `body`: Text (post content)
- `media_urls`: Text array (Supabase Storage URLs)
- `post_type`: Enum (general, achievement, resource, milestone, question)
- `reference_badge_id`: UUID (optional, links to badges)
- `is_deleted`: Boolean (soft delete flag)
- `created_at`: Timestamp
- `updated_at`: Timestamp

**Post Likes Table:**
- `post_id`: UUID (references posts)
- `user_id`: UUID (references profiles)
- `created_at`: Timestamp
- Unique constraint on (post_id, user_id)

**Post Comments Table:**
- `id`: UUID (primary key)
- `post_id`: UUID (references posts)
- `author_id`: UUID (references profiles)
- `body`: Text (comment content)
- `parent_comment_id`: UUID (for threaded replies)
- `created_at`: Timestamp

**Post Hashtags Table:**
- `id`: UUID (primary key)
- `post_id`: UUID (references posts)
- `tag`: Text (hashtag without #)
- `created_at`: Timestamp

### Server Actions

**Feed Actions (`app/feed/actions.ts`):**
- `createPost(formData)`: Create a new post
- `deletePost(postId)`: Soft delete a post
- `toggleLike(postId)`: Like/unlike a post
- `addComment(postId, body, parentCommentId?)`: Add a comment
- `deleteComment(commentId)`: Delete a comment
- `getFeed(cursor?, limit?, tag?)`: Fetch feed posts with pagination
- `getPostComments(postId, cursor?, limit?)`: Fetch comments for a post

**Seed Actions (`app/feed/seed-actions.ts`):**
- `seedSampleFeed()`: Create 10 sample posts from existing users

### Client Components

**Feed Components:**
- `PostComposer`: Form for creating new posts
- `PostCard`: Display individual post with engagement
- `FeedListClient`: Infinite scroll feed container
- `FeedList`: Server-side feed wrapper

---

## Future Enhancements

**Planned Features:**
1. **Trending Hashtags**: Show popular hashtags sidebar
2. **Post Editing**: Allow editing own posts
3. **Media Gallery**: Improved media viewing (lightbox, carousel)
4. **Mentions**: Tag other users with @username
5. **Post Pinning**: Pin important posts to top of feed
6. **Post Analytics**: View engagement stats on own posts
7. **Bookmarking**: Save posts for later
8. **Share to External**: Share posts to other platforms
9. **Rich Text Editor**: Markdown support for posts
10. **Video Posts**: Direct video uploads and playback

---

## Best Practices for Users

**Creating Engaging Posts:**
- Use relevant hashtags to increase discoverability
- Choose appropriate post types for better categorization
- Include media to make posts more engaging
- Ask questions to encourage community interaction
- Share achievements to inspire others
- Provide context when sharing resources

**Community Guidelines:**
- Be respectful and constructive in comments
- Help others by answering questions
- Celebrate peers' achievements
- Share valuable learning resources
- Keep posts relevant to learning and education
- Report inappropriate content to admins

---

## Troubleshooting

**Feed Not Loading:**
- Check your internet connection
- Ensure you're logged in
- Try refreshing the page
- Clear browser cache if posts appear stale

**Can't See Friend's Posts:**
- Verify friendship is accepted (not pending)
- Check if friend has deleted their posts
- Ensure you're in the same groups if expecting group posts

**Hashtags Not Working:**
- Ensure hashtags use # symbol (e.g., #python not python)
- Hashtags must be single words (no spaces)
- Hashtags are case-insensitive (#Python = #python)

---

## Support

For issues or questions about the feed functionality:
- Contact platform admins via `/admin`
- Report bugs through the platform's issue tracker
- Check this documentation for common solutions
