import "dotenv/config";
import { db } from "../db";
import { posts, postHashtags, profiles } from "../db/schema";
import { eq } from "drizzle-orm";

const samplePosts = [
  {
    displayName: "Sarah Chen",
    body: "Just completed my first Python lesson! 🐍 The interactive quizzes really helped me understand the concepts. #learning #python #beginner",
    postType: "achievement" as const,
  },
  {
    displayName: "Alex Rivera",
    body: "Anyone else struggling with recursion? I've been stuck on this concept for days. Looking for study buddies! #help #programming #recursion",
    postType: "question" as const,
  },
  {
    displayName: "Dr. James Wilson",
    body: "New tutoring slots available this weekend! I'm teaching JavaScript fundamentals and React basics. Book your session now! #tutoring #javascript #react",
    postType: "resource" as const,
  },
  {
    displayName: "Emily Zhang",
    body: "🎉 Just earned my 'First Steps' badge! 5 lessons completed and counting. The gamification really keeps me motivated. #achievement #milestone",
    postType: "milestone" as const,
  },
  {
    displayName: "Michael Brown",
    body: "Found this amazing resource for learning data structures. Highly recommend checking it out! #resource #learning #datastructures",
    postType: "resource" as const,
  },
  {
    displayName: "Jessica Lee",
    body: "Day 30 of my learning streak! 📈 Consistency is key. Anyone want to join a study group for the upcoming course? #streak #consistency #studygroup",
    postType: "general" as const,
  },
  {
    displayName: "Prof. David Kim",
    body: "Great session with my students today! We covered advanced CSS techniques and responsive design. Remember: mobile-first approach is the way to go! #tutoring #css #webdev",
    postType: "general" as const,
  },
  {
    displayName: "Ryan Thompson",
    body: "Finally understood async/await in JavaScript! The visual explanations in the lessons made all the difference. #javascript #async #breakthrough",
    postType: "achievement" as const,
  },
  {
    displayName: "Sophie Martinez",
    body: "Looking for recommendations on the best practices for database design. Building my first full-stack project and want to get it right. #help #database #fullstack",
    postType: "question" as const,
  },
  {
    displayName: "Chris Anderson",
    body: "Just joined the platform and already loving it! The community here is so supportive. Shoutout to everyone who helped me get started! #community #newbie #grateful",
    postType: "general" as const,
  },
];

async function seedFeed() {
  console.log("Seeding feed with sample posts...");

  // Get all existing profiles to use as authors
  const allProfiles = await db.select().from(profiles);
  
  if (allProfiles.length === 0) {
    console.log("No profiles found. Please create user accounts first.");
    return;
  }

  console.log(`Found ${allProfiles.length} profiles to use as authors`);

  for (let i = 0; i < samplePosts.length; i++) {
    const post = samplePosts[i];
    const author = allProfiles[i % allProfiles.length]; // Cycle through available profiles
    
    try {
      // Create the post
      const [newPost] = await db
        .insert(posts)
        .values({
          authorId: author.id,
          body: post.body,
          postType: post.postType,
          isDeleted: false,
          createdAt: new Date(Date.now() - (i * 6 * 60 * 60 * 1000)), // Staggered times over the last few days
          updatedAt: new Date(),
        })
        .returning();

      // Parse and insert hashtags
      const hashtagRegex = /#(\w+)/g;
      const hashtags = new Set<string>();
      let match;
      while ((match = hashtagRegex.exec(post.body)) !== null) {
        hashtags.add(match[1].toLowerCase());
      }

      if (hashtags.size > 0) {
        await db.insert(postHashtags).values(
          Array.from(hashtags).map(tag => ({
            postId: newPost.id,
            tag,
            createdAt: new Date(),
          }))
        );
      }

      console.log(`Created post by ${author.displayName}: "${post.body.substring(0, 50)}..."`);
    } catch (error) {
      console.error(`Error creating post:`, error);
    }
  }

  console.log("Feed seeding complete!");
}

seedFeed().catch(console.error);
