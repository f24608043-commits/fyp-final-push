"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createPost } from "./actions";
import type { FeedPostType, PostVisibility } from "@/lib/feed-algorithm";

const QUICK_TAGS = ["#learning", "#javascript", "#python", "#react", "#studygroup"];

export default function PostComposer() {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [postType, setPostType] = useState<FeedPostType>("general");
  const [visibility, setVisibility] = useState<PostVisibility>("public");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const postTypeOptions: { value: FeedPostType; label: string; icon: string }[] = [
    { value: "general", label: "Share an update", icon: "edit_note" },
    { value: "achievement", label: "Celebrate achievement", icon: "emoji_events" },
    { value: "resource", label: "Share a resource", icon: "library_books" },
    { value: "milestone", label: "Milestone reached", icon: "flag" },
    { value: "question", label: "Ask a question", icon: "help" },
  ];

  const visibilityOptions: { value: PostVisibility; label: string; icon: string }[] = [
    { value: "public", label: "Public", icon: "public" },
    { value: "connections", label: "Friends Only", icon: "group" },
    { value: "group", label: "Study Group", icon: "school" },
  ];

  const handleAddTag = (tag: string) => {
    if (body.toLowerCase().includes(tag.toLowerCase())) return;
    const prefix = body.length > 0 && !body.endsWith(" ") && !body.endsWith("\n") ? " " : "";
    const next = `${body}${prefix}${tag} `;
    if (next.length <= 3000) {
      setBody(next);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || isSubmitting) return;

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("body", body);
      formData.append("postType", postType);
      formData.append("visibility", visibility);
      if (mediaFile) {
        formData.append("media", mediaFile);
      }

      await createPost(formData);

      setBody("");
      setPostType("general");
      setVisibility("public");
      setMediaFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      router.refresh();
    } catch (error: any) {
      console.error("Error creating post:", error);
      alert(error.message || "Failed to create post. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("File size must be less than 10MB");
        return;
      }
      setMediaFile(file);
    }
  };

  const remainingChars = 3000 - body.length;

  return (
    <div className="relative rounded-[20px] md:rounded-[24px] bg-surface p-4 md:p-6 shadow-clay-surface border-4 border-surface/50 mb-4 md:mb-6">
      <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
        {/* Post Type Selector */}
        <div className="flex flex-wrap gap-1.5 md:gap-2">
          {postTypeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setPostType(option.value)}
              className={`inline-flex items-center gap-1.5 md:gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full font-label-md font-bold transition-all shadow-clay-surface text-xs md:text-sm ${
                postType === option.value
                  ? "bg-tertiary text-text-primary border-2 border-surface/30"
                  : "bg-surface-border text-text-muted border-2 border-surface-border hover:border-tertiary/50 hover:bg-tertiary/10"
              }`}
            >
              <span
                className="material-symbols-outlined text-[16px] md:text-[18px]"
                style={{ fontVariationSettings: postType === option.value ? "FILL 1" : "FILL 0" }}
              >
                {option.icon}
              </span>
              {option.label}
            </button>
          ))}
        </div>

        {/* Text Input */}
        <div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="What's on your mind? Share your learning journey, ask a question, or add #hashtags..."
            rows={3}
            maxLength={3000}
            data-testid="post-composer-textarea"
            className="w-full rounded-xl border-2 border-surface/50 px-3 py-2.5 md:px-4 md:py-3 font-body-md text-text-primary focus:border-tertiary focus:outline-none focus:ring-2 focus:ring-tertiary/20 transition-all resize-none bg-surface text-sm md:text-base"
          />
          <div className="flex flex-wrap justify-between items-center gap-2 mt-1.5 md:mt-2">
            <span
              className={`font-body-md font-semibold text-xs md:text-sm ${
                remainingChars < 100 ? "text-error" : "text-text-muted"
              }`}
            >
              {remainingChars} characters remaining
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleAddTag(tag)}
                  className="px-2 py-0.5 rounded-full bg-tertiary/10 text-tertiary hover:bg-tertiary/20 font-label-xs font-semibold text-xs transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Media + Visibility + Submit */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="hidden"
              id="media-upload"
            />
            <label
              htmlFor="media-upload"
              className="inline-flex items-center gap-1.5 md:gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-surface-border text-text-muted font-body-md font-semibold border-2 border-surface-border hover:border-tertiary/50 hover:bg-tertiary/10 cursor-pointer transition-all shadow-clay-surface text-xs md:text-sm"
            >
              <span className="material-symbols-outlined text-[16px] md:text-[18px]">
                add_photo_alternate
              </span>
              {mediaFile ? mediaFile.name : "Add media"}
            </label>
            {mediaFile && (
              <button
                type="button"
                onClick={() => {
                  setMediaFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="px-2.5 py-1 md:px-3 md:py-1 rounded-full bg-error/10 text-error font-body-md font-semibold border-2 border-error/20 hover:bg-error/20 transition-all text-xs md:text-sm"
              >
                Remove
              </button>
            )}

            {/* Visibility Selector */}
            <div className="inline-flex items-center rounded-full bg-surface-border p-1 border border-surface/50">
              {visibilityOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setVisibility(opt.value)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                    visibility === opt.value
                      ? "bg-surface text-text-primary shadow-sm"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                  title={`Visibility: ${opt.label}`}
                >
                  <span className="material-symbols-outlined text-[14px]">{opt.icon}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!body.trim() || isSubmitting}
            data-testid="post-submit-button"
            className="inline-flex items-center gap-1.5 md:gap-2 rounded-full bg-tertiary text-text-primary px-5 py-2.5 md:px-6 md:py-3 font-label-md font-bold shadow-clay-surface border-2 border-surface/30 transform hover:scale-105 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-sm md:text-base"
          >
            {isSubmitting ? (
              <>
                <span className="material-symbols-outlined text-[18px] md:text-[20px] animate-spin">
                  refresh
                </span>
                Posting...
              </>
            ) : (
              <>
                <span
                  className="material-symbols-outlined text-[18px] md:text-[20px]"
                  style={{ fontVariationSettings: "FILL 1" }}
                >
                  send
                </span>
                Post
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
