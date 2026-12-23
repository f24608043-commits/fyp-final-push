"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import type { FeedPostDTO } from "./actions";

interface VideoFeedProps {
  posts: FeedPostDTO[];
}

interface VideoPost {
  post: FeedPostDTO;
  videoUrl: string;
}

export default function VideoFeed({ posts }: VideoFeedProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [currentUser, setCurrentUser] = useState<{ id: string } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  // Filter posts with video media
  const videoPosts: VideoPost[] = posts
    .filter(post => post.mediaUrls && post.mediaUrls.some(url => url.match(/\.(mp4|webm|mov)$/i)))
    .map(post => ({
      post,
      videoUrl: post.mediaUrls!.find(url => url.match(/\.(mp4|webm|mov)$/i))!,
    }));

  useEffect(() => {
    const getCurrentUser = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);
      if (user) {
        const liked = new Set(posts.filter(p => p.likedByMe).map(p => p.id));
        setLikedPosts(liked);
      }
    };
    getCurrentUser();
  }, [posts]);

  // Auto-play current video, pause others
  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (video) {
        if (index === currentIndex) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    });
  }, [currentIndex]);

  // Handle scroll to change video
  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    
    const containerHeight = containerRef.current.clientHeight;
    const scrollTop = containerRef.current.scrollTop;
    const newIndex = Math.round(scrollTop / containerHeight);
    
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < videoPosts.length) {
      setCurrentIndex(newIndex);
    }
  }, [currentIndex, videoPosts.length]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  // Scroll to specific index
  const scrollToIndex = (index: number) => {
    if (!containerRef.current) return;
    const containerHeight = containerRef.current.clientHeight;
    containerRef.current.scrollTo({
      top: index * containerHeight,
      behavior: "smooth",
    });
  };

  // Handle like
  const handleLike = async (postId: string) => {
    const nextLiked = !likedPosts.has(postId);
    const newLiked = new Set(likedPosts);
    if (nextLiked) {
      newLiked.add(postId);
    } else {
      newLiked.delete(postId);
    }
    setLikedPosts(newLiked);

    try {
      const formData = new FormData();
      formData.append("postId", postId);
      formData.append("action", "toggleLike");
      await fetch("/feed/actions", { method: "POST", body: formData });
    } catch (error) {
      console.error("Error toggling like:", error);
      setLikedPosts(likedPosts);
    }
  };

  // Handle video tap
  const handleVideoTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRefs.current[currentIndex];
    if (!video) return;

    if (video.paused) {
      video.play();
      setIsPaused(false);
    } else {
      video.pause();
      setIsPaused(true);
    }
  };

  // Handle double tap to like
  const handleDoubleTap = (postId: string) => {
    handleLike(postId);
  };

  const formatRelativeTime = (dateInput: Date | string): string => {
    const date = new Date(dateInput);
    const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString();
  };

  if (videoPosts.length === 0) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="font-body-lg text-text-muted">No video posts available</p>
          <Link href="/feed" className="mt-4 inline-block px-6 py-3 rounded-full bg-primary text-text-primary font-bold">
            Go to Feed
          </Link>
        </div>
      </div>
    );
  }

  const currentPost = videoPosts[currentIndex]?.post;

  return (
    <div className="fixed inset-0 bg-black">
      {/* Video Container */}
      <div
        ref={containerRef}
        className="h-full overflow-y-scroll snap-y snap-mandatory scroll-smooth"
        style={{ scrollSnapType: "y mandatory" }}
      >
        {videoPosts.map((item, index) => (
          <div
            key={item.post.id}
            className="h-full w-full snap-start relative flex items-center justify-center bg-black"
            style={{ scrollSnapAlign: "start" }}
          >
            <video
              ref={(el) => { videoRefs.current[index] = el; }}
              src={item.videoUrl}
              className="h-full w-full object-contain"
              muted={isMuted}
              loop
              playsInline
              onClick={handleVideoTap}
              onDoubleClick={() => handleDoubleTap(item.post.id)}
            />

            {/* Like animation overlay */}
            {likedPosts.has(item.post.id) && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="material-symbols-outlined text-8xl text-white opacity-0 animate-ping">
                  favorite
                </span>
              </div>
            )}

            {/* Pause overlay */}
            {index === currentIndex && isPaused && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-20 h-20 rounded-full bg-black/50 flex items-center justify-center">
                  <span className="material-symbols-outlined text-4xl text-white">play_arrow</span>
                </div>
              </div>
            )}

            {/* Post Info Overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-6">
              <div className="flex items-start gap-3 mb-4">
                <Link href={`/profile/${item.post.author.id || item.post.authorId}`}>
                  {item.post.author.avatarUrl ? (
                    <Image
                      src={item.post.author.avatarUrl}
                      alt={item.post.author.displayName || "User"}
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-tertiary flex items-center justify-center text-white font-bold">
                      {(item.post.author.displayName || "L").charAt(0).toUpperCase()}
                    </div>
                  )}
                </Link>
                <div className="flex-1">
                  <Link
                    href={`/profile/${item.post.author.id || item.post.authorId}`}
                    className="font-bold text-white hover:underline"
                  >
                    {item.post.author.displayName || "Anonymous"}
                  </Link>
                  <p className="text-white/80 text-sm mt-1">{item.post.body}</p>
                  <div className="flex items-center gap-2 mt-2 text-white/60 text-xs">
                    <span>{formatRelativeTime(item.post.createdAt)}</span>
                    <span>•</span>
                    <span>{item.post.likeCount} likes</span>
                    <span>•</span>
                    <span>{item.post.commentCount} comments</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4">
                <button
                  onClick={() => handleLike(item.post.id)}
                  className="flex flex-col items-center gap-1"
                >
                  <span
                    className="material-symbols-outlined text-3xl"
                    style={{ 
                      fontVariationSettings: likedPosts.has(item.post.id) ? "FILL 1" : "FILL 0",
                      color: likedPosts.has(item.post.id) ? "#ef4444" : "white"
                    }}
                  >
                    {likedPosts.has(item.post.id) ? "favorite" : "favorite_border"}
                  </span>
                  <span className="text-white text-xs">{item.post.likeCount}</span>
                </button>

                <button className="flex flex-col items-center gap-1">
                  <span className="material-symbols-outlined text-3xl text-white">chat_bubble</span>
                  <span className="text-white text-xs">{item.post.commentCount}</span>
                </button>

                <button className="flex flex-col items-center gap-1">
                  <span className="material-symbols-outlined text-3xl text-white">send</span>
                  <span className="text-white text-xs">Share</span>
                </button>

                <button className="flex flex-col items-center gap-1">
                  <span className="material-symbols-outlined text-3xl text-white">bookmark_border</span>
                  <span className="text-white text-xs">Save</span>
                </button>
              </div>
            </div>

            {/* Mute Button */}
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="absolute top-6 right-6 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-white text-2xl">
                {isMuted ? "volume_off" : "volume_up"}
              </span>
            </button>

            {/* Back Button */}
            <Link
              href="/feed"
              className="absolute top-6 left-6 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-white text-2xl">arrow_back</span>
            </Link>
          </div>
        ))}
      </div>

      {/* Side Navigation Dots */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2">
        {videoPosts.map((_, index) => (
          <button
            key={index}
            onClick={() => scrollToIndex(index)}
            className={`w-2 h-2 rounded-full transition-all ${
              index === currentIndex ? "bg-white w-3" : "bg-white/50"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
