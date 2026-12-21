import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { getFeed } from "../actions";
import VideoFeed from "../VideoFeed";

export default async function VideoFeedPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  // Get all posts (will filter for videos in component)
  const feed = await getFeed(undefined, 50);

  return <VideoFeed posts={feed.posts} />;
}
