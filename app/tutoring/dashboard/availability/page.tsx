"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function EditAvailabilityPage() {
  const router = useRouter();
  const [availability, setAvailability] = useState<any[]>([]);
  const [enabledDays, setEnabledDays] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadAvailability() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
          router.replace("/sign-in");
          return;
        }

        const response = await fetch(`/api/tutor-availability?tutorId=${user.id}`);
        const data = await response.json();
        const slots = data.availability || [];
        setAvailability(slots);

        const initialEnabled: Record<number, boolean> = {};
        slots.forEach((slot: any) => {
          initialEnabled[slot.dayOfWeek] = true;
        });
        setEnabledDays(initialEnabled);
      } catch (err) {
        console.error("Error loading availability:", err);
      } finally {
        setLoading(false);
      }
    }

    loadAvailability();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const formData = new FormData(e.currentTarget);
      const response = await fetch("/api/set-availability", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        router.push("/tutoring/dashboard");
        router.refresh();
      } else {
        setError(data.error || "Failed to save availability");
      }
    } catch (err) {
      console.error("Error saving availability:", err);
      setError("Failed to save availability");
    } finally {
      setSaving(false);
    }
  };

  // Group availability by day of week
  const availabilityByDay: Record<number, any[]> = {};
  availability.forEach((slot: any) => {
    if (!availabilityByDay[slot.dayOfWeek]) {
      availabilityByDay[slot.dayOfWeek] = [];
    }
    availabilityByDay[slot.dayOfWeek].push(slot);
  });

  if (loading) {
    return (
      <div className="w-full px-6 py-6">
        <div className="rounded-[24px] bg-surface p-6 shadow-clay-surface border-4 border-tertiary/30">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="mt-4 h-4 w-96 max-w-full" />
        </div>
        <div className="mx-auto mt-6 max-w-4xl space-y-6">
          {DAYS.map((day) => (
            <div key={day} className="rounded-[24px] bg-surface p-6 shadow-clay-surface border-4 border-tertiary/30">
              <Skeleton className="h-6 w-32" />
              <div className="mt-4 flex gap-3">
                <Skeleton className="h-10 flex-1" />
                <Skeleton className="h-10 flex-1" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-6 py-6 bg-gradient-to-br from-background via-tertiary/10 to-tertiary/10 min-h-screen">
      {/* Header */}
      <div className="relative w-full bg-tertiary rounded-3xl p-1 shadow-clay-surface overflow-hidden mb-6">
        <div className="absolute inset-0 rounded-3xl border-4 border-dashed border-surface/40 pointer-events-none"></div>
        <div className="relative bg-surface/95 backdrop-blur-sm rounded-[24px] p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <Link href="/tutoring/dashboard" className="text-text-muted hover:text-text-muted">
              <span className="material-symbols-outlined text-[24px]">arrow_back</span>
            </Link>
            <h1 className="font-headline-xl text-headline-xl text-text-primary font-extrabold">
              Edit Availability
            </h1>
          </div>
          <p className="font-body-md text-text-muted">
            Set your weekly availability for tutoring sessions. Learners can book sessions during these time slots.
          </p>
        </div>
      </div>

      {/* Availability Form */}
      <div className="max-w-4xl mx-auto">
        {error && (
          <div className="mb-4 rounded-xl border-2 border-error/30 bg-error/10 p-4 text-error font-body-sm">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-6">
          {DAYS.map((day, idx) => {
            const daySlots = availabilityByDay[idx] || [];
            const isEnabled = !!enabledDays[idx];

            return (
              <div key={day} className="rounded-[24px] bg-surface p-6 shadow-clay-surface border-4 border-tertiary/30">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-headline-md text-headline-md text-text-primary font-extrabold">
                    {day}
                  </h3>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name={`day_${idx}_enabled`}
                      className="w-5 h-5 rounded border-surface-border text-tertiary focus:ring-tertiary"
                      checked={isEnabled}
                      onChange={(e) =>
                        setEnabledDays((prev) => ({ ...prev, [idx]: e.target.checked }))
                      }
                    />
                    <span className="font-label-sm font-semibold text-text-primary">Available</span>
                  </label>
                </div>

                <div className={`slots-container ${!isEnabled ? "hidden" : ""}`}>
                  {daySlots.length > 0 ? (
                    daySlots.map((slot: any, slotIdx: number) => (
                      <div key={slot.id} className="flex gap-3 mb-3">
                        <div className="flex-1">
                          <label className="block font-label-sm font-semibold mb-1 text-text-primary">
                            Start Time
                          </label>
                          <input
                            type="time"
                            name={`day_${idx}_slot_${slotIdx}_start`}
                            defaultValue={slot.startTime}
                            className="w-full rounded-xl border-2 border-surface-border p-3 focus:border-tertiary focus:outline-none"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="block font-label-sm font-semibold mb-1 text-text-primary">
                            End Time
                          </label>
                          <input
                            type="time"
                            name={`day_${idx}_slot_${slotIdx}_end`}
                            defaultValue={slot.endTime}
                            className="w-full rounded-xl border-2 border-surface-border p-3 focus:border-tertiary focus:outline-none"
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex gap-3 mb-3">
                      <div className="flex-1">
                        <label className="block font-label-sm font-semibold mb-1 text-text-primary">
                          Start Time
                        </label>
                        <input
                          type="time"
                          name={`day_${idx}_slot_0_start`}
                          defaultValue="09:00"
                          className="w-full rounded-xl border-2 border-surface-border p-3 focus:border-tertiary focus:outline-none"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block font-label-sm font-semibold mb-1 text-text-primary">
                          End Time
                        </label>
                        <input
                          type="time"
                          name={`day_${idx}_slot_0_end`}
                          defaultValue="17:00"
                          className="w-full rounded-xl border-2 border-surface-border p-3 focus:border-tertiary focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div className="flex gap-3 pt-4">
            <Link
              href="/tutoring/dashboard"
              className="flex-1 rounded-xl border-2 border-surface-border surface text-text-muted px-4 py-3 font-label-md font-semibold hover:bg-surface transition-all text-center"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-tertiary text-text-primary px-4 py-3 font-label-md font-bold shadow-clay-surface border-4 border-surface/30 transform hover:scale-105 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Saving..." : "Save Availability"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
