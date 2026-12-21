import { NextRequest, NextResponse } from "next/server";
import {
  toggleLike,
  toggleBookmark,
  deletePost,
  addComment,
  deleteComment,
  repostPost,
  trackPostViews,
  getPostComments,
  getFeed,
} from "../actions";
import type { FeedMode, FeedPostType, PostVisibility } from "@/lib/feed-algorithm";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const action = formData.get("action") as string;

  try {
    switch (action) {
      case "toggleLike": {
        const postId = formData.get("postId") as string;
        const result = await toggleLike(postId);
        return NextResponse.json(result);
      }
      case "toggleBookmark": {
        const postId = formData.get("postId") as string;
        const result = await toggleBookmark(postId);
        return NextResponse.json(result);
      }
      case "repostPost": {
        const postId = formData.get("postId") as string;
        const commentary = (formData.get("commentary") as string | null) || undefined;
        const visibility = (formData.get("visibility") as PostVisibility | null) || "public";
        const result = await repostPost(postId, commentary, visibility);
        return NextResponse.json(result);
      }
      case "deletePost": {
        const postId = formData.get("postId") as string;
        await deletePost(postId);
        return NextResponse.json({ success: true });
      }
      case "addComment": {
        const postId = formData.get("postId") as string;
        const body = formData.get("body") as string;
        const parentCommentId = (formData.get("parentCommentId") as string | null) || undefined;
        const result = await addComment(postId, body, parentCommentId);
        return NextResponse.json(result);
      }
      case "deleteComment": {
        const commentId = formData.get("commentId") as string;
        const result = await deleteComment(commentId);
        return NextResponse.json(result);
      }
      case "trackPostViews": {
        const rawIds = formData.get("postIds") as string | null;
        const postIds = rawIds ? (JSON.parse(rawIds) as string[]) : [];
        const result = await trackPostViews(postIds);
        return NextResponse.json(result);
      }
      case "getPostComments": {
        const postId = formData.get("postId") as string;
        const result = await getPostComments(postId);
        return NextResponse.json(result);
      }
      case "getFeed": {
        const cursor = formData.get("cursor") as string | null;
        const tag = formData.get("tag") as string | null;
        const limit = formData.get("limit") as string | null;
        const mode = (formData.get("mode") as FeedMode | null) || "for_you";
        const postType = (formData.get("postType") as FeedPostType | "all" | null) || "all";
        const result = await getFeed(
          cursor || undefined,
          limit ? parseInt(limit, 10) : 20,
          tag || undefined,
          { mode, postType }
        );
        return NextResponse.json(result);
      }
      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
