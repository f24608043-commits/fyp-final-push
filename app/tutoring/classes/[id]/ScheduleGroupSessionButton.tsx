"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ScheduleGroupSessionButton({ groupId }: { groupId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startTime) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/groups/${groupId}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startTime,
          endTime: endTime || null,
          notes: "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to schedule session");
      }
      setOpen(false);
      setStartTime("");
      setEndTime("");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to schedule session");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full bg-tertiary text-text-primary px-4 py-2 font-label-sm font-bold shadow-clay-surface border-2 border-surface/30 transform hover:scale-105 transition-all active:scale-95"
      >
        <span className="material-symbols-outlined text-[18px]">add</span>
        Schedule Session
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2 bg-surface-border/40 p-3 rounded-xl">
      <div>
        <label className="block text-xs font-semibold text-text-muted mb-1">Start</label>
        <input
          type="datetime-local"
          required
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          className="rounded-lg border border-surface-border bg-surface px-2 py-1 text-xs text-text-primary"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-text-muted mb-1">End (optional)</label>
        <input
          type="datetime-local"
          value={endTime}
          onChange={(e) => setEndTime(e.target.value)}
          className="rounded-lg border border-surface-border bg-surface px-2 py-1 text-xs text-text-primary"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="rounded-full bg-primary text-text-primary px-3 py-1.5 text-xs font-bold disabled:opacity-50"
      >
        {submitting ? "Saving..." : "Save"}
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="rounded-full border border-surface-border px-3 py-1.5 text-xs font-semibold text-text-muted"
      >
        Cancel
      </button>
      {error && <p className="w-full text-xs text-error">{error}</p>}
    </form>
  );
}
