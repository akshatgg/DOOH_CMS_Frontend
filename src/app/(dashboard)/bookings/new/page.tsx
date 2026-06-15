"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type {
  CreateBookingPayload,
  Media,
  Screen,
  ScheduleType,
} from "@/lib/types";
import { isAdminOrSuper, useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";
import { PageHeader } from "@/components/PageHeader";
import {
  Button,
  Card,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  Select,
} from "@/components/ui";
import {
  DAY_OPTIONS,
  cn,
  dateTimeToISO,
  hhmmToMinute,
} from "@/lib/utils";

const SCHEDULE_OPTIONS: { value: ScheduleType; label: string; desc: string }[] = [
  { value: "continuous", label: "Continuous", desc: "Run across a date range (e.g. 15 days)" },
  { value: "hourly", label: "Hourly", desc: "Play every hour within the date range" },
  { value: "specific_time", label: "Specific time", desc: "A daily time window on chosen days" },
  { value: "times_per_day", label: "N times / day", desc: "Hit a target number of plays per day" },
  { value: "custom", label: "Custom", desc: "Full control over every parameter" },
];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function plusDaysStr(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function NewBookingPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [screens, setScreens] = useState<Screen[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // form state
  const [name, setName] = useState("");
  const [screenId, setScreenId] = useState("");
  const [mediaId, setMediaId] = useState("");
  const [scheduleType, setScheduleType] = useState<ScheduleType>("continuous");

  const [startDate, setStartDate] = useState(todayStr());
  const [endDate, setEndDate] = useState(plusDaysStr(15));
  const [allDay, setAllDay] = useState(true);
  const [dailyStart, setDailyStart] = useState("09:00");
  const [dailyEnd, setDailyEnd] = useState("18:00");
  const [days, setDays] = useState<number[]>([]); // empty = every day
  const [targetPlays, setTargetPlays] = useState("");
  const [minDisplay, setMinDisplay] = useState("");

  // quick-add media (upload to Cloudinary)
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [qaFile, setQaFile] = useState<File | null>(null);
  const [qaDuration, setQaDuration] = useState("");
  const [qaSaving, setQaSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAdminOrSuper(user)) {
      router.replace("/bookings");
    }
  }, [authLoading, user, router]);

  const load = () => {
    setLoading(true);
    setLoadError(null);
    Promise.all([api.screens(), api.content()])
      .then(([sc, md]) => {
        setScreens(sc.screens ?? []);
        setMedia(md ?? []);
      })
      .catch((e) =>
        setLoadError(
          e instanceof ApiError ? e.message : "Failed to load form data.",
        ),
      )
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  // Which inputs are relevant for each schedule type.
  const cfg = useMemo(() => {
    switch (scheduleType) {
      case "continuous":
        return { dateRange: true, dailyWindow: "optional", days: false, target: false, minDisplay: true };
      case "hourly":
        return { dateRange: true, dailyWindow: "optional", days: false, target: false, minDisplay: true };
      case "specific_time":
        return { dateRange: true, dailyWindow: "required", days: true, target: false, minDisplay: true };
      case "times_per_day":
        return { dateRange: true, dailyWindow: "optional", days: false, target: "required", minDisplay: true };
      case "custom":
        return { dateRange: true, dailyWindow: "optional", days: true, target: "optional", minDisplay: true };
    }
  }, [scheduleType]);

  const buildPayload = (): CreateBookingPayload | string => {
    if (!name.trim()) return "Please enter a booking name.";
    if (!screenId) return "Please choose a screen.";
    if (!mediaId) return "Please choose or add media.";
    if (!startDate || !endDate) return "Please set a date range.";
    if (new Date(endDate) < new Date(startDate))
      return "End date must be on or after the start date.";

    const useDailyWindow =
      cfg.dailyWindow === "required" ||
      (cfg.dailyWindow === "optional" && !allDay);

    let dailyStartMinute: number | null = null;
    let dailyEndMinute: number | null = null;
    if (useDailyWindow) {
      dailyStartMinute = hhmmToMinute(dailyStart);
      dailyEndMinute = hhmmToMinute(dailyEnd);
      if (dailyStartMinute === null || dailyEndMinute === null)
        return "Please enter a valid daily time window (HH:MM).";
    }
    if (cfg.dailyWindow === "required" && dailyStartMinute === null)
      return "This schedule type needs a daily time window.";

    let target: number | null = null;
    if (targetPlays.trim() !== "") {
      const n = Number(targetPlays);
      if (!Number.isInteger(n) || n < 1)
        return "Target plays/day must be a positive whole number.";
      target = n;
    }
    if (cfg.target === "required" && target === null)
      return "This schedule type needs a target plays/day value.";

    let minSecs: number | null = null;
    if (minDisplay.trim() !== "") {
      const n = Number(minDisplay);
      if (!Number.isInteger(n) || n < 1)
        return "Min display seconds must be a positive whole number.";
      minSecs = n;
    }

    const daysCsv =
      cfg.days && days.length > 0
        ? [...days].sort((a, b) => a - b).join(",")
        : null;

    // Start at start-of-day, end at end-of-day for inclusive ranges.
    const startISO = dateTimeToISO(startDate, useDailyWindow ? dailyStart : "00:00");
    const endISO = dateTimeToISO(endDate, "23:59");

    return {
      name: name.trim(),
      screen_id: screenId,
      media_id: mediaId,
      schedule_type: scheduleType,
      start_at: startISO,
      end_at: endISO,
      daily_start_minute: dailyStartMinute,
      daily_end_minute: dailyEndMinute,
      days_of_week: daysCsv,
      target_plays_per_day: target,
      min_display_seconds: minSecs,
    };
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const payload = buildPayload();
    if (typeof payload === "string") {
      setFormError(payload);
      return;
    }
    setSubmitting(true);
    try {
      await api.createBooking(payload);
      toast("Booking created.");
      router.push("/bookings");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to create booking.");
    } finally {
      setSubmitting(false);
    }
  };

  const onQuickAdd = async () => {
    if (!qaFile) {
      toast("Choose an image or video file to upload.", "error");
      return;
    }
    setQaSaving(true);
    try {
      const created = await api.uploadMedia(
        qaFile,
        qaDuration.trim() ? Number(qaDuration) : null,
      );
      setMedia((prev) => [created, ...prev]);
      setMediaId(created.id);
      setShowQuickAdd(false);
      setQaFile(null);
      setQaDuration("");
      toast("Media uploaded to Cloudinary.");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Upload failed.", "error");
    } finally {
      setQaSaving(false);
    }
  };

  const toggleDay = (d: number) =>
    setDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
    );

  if (loading || authLoading) return <LoadingState />;
  if (loadError) return <ErrorState message={loadError} onRetry={load} />;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/bookings"
        className="mb-3 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to bookings
      </Link>
      <PageHeader title="New booking" subtitle="Schedule media on a screen" />

      <form onSubmit={onSubmit} className="space-y-6">
        <Card className="space-y-4 p-5">
          <FormField label="Booking name" required>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Summer promo — Lobby screen"
            />
          </FormField>

          <FormField label="Screen" required>
            <Select value={screenId} onChange={(e) => setScreenId(e.target.value)}>
              <option value="">Select a screen…</option>
              {screens.map((s) => (
                <option key={s.screen_id} value={s.screen_id}>
                  {s.name || s.screen_id} {s.status ? `(${s.status})` : ""}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Media" required>
            <div className="flex gap-2">
              <Select
                value={mediaId}
                onChange={(e) => setMediaId(e.target.value)}
                className="flex-1"
              >
                <option value="">Select media…</option>
                {media.map((m) => (
                  <option key={m.id} value={m.id}>
                    [{m.type}] {m.file_url}
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowQuickAdd((v) => !v)}
              >
                {showQuickAdd ? "Cancel" : "Quick add"}
              </Button>
            </div>
          </FormField>

          {showQuickAdd && (
            <div className="rounded-lg border border-dashed border-[var(--color-border)] bg-gray-50 p-4">
              <p className="mb-3 text-sm font-medium text-gray-700">
                Upload media (to Cloudinary)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormField label="File" hint="image or video">
                  <Input
                    type="file"
                    accept="image/*,video/*"
                    onChange={(e) => setQaFile(e.target.files?.[0] ?? null)}
                  />
                </FormField>
                <FormField label="Duration (s)" hint="optional">
                  <Input
                    type="number"
                    min={1}
                    value={qaDuration}
                    onChange={(e) => setQaDuration(e.target.value)}
                    placeholder="5"
                  />
                </FormField>
                <div className="flex items-end">
                  <Button
                    type="button"
                    onClick={onQuickAdd}
                    loading={qaSaving}
                    className="w-full"
                  >
                    Upload
                  </Button>
                </div>
              </div>
              {qaFile && (
                <p className="mt-2 text-xs text-gray-500">
                  {qaFile.name} · {(qaFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              )}
            </div>
          )}
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="text-sm font-semibold text-gray-900">Schedule</h2>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {SCHEDULE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setScheduleType(opt.value)}
                className={cn(
                  "rounded-lg border p-3 text-left transition-colors",
                  scheduleType === opt.value
                    ? "border-blue-400 bg-blue-50 ring-1 ring-blue-200"
                    : "border-[var(--color-border)] hover:bg-gray-50",
                )}
              >
                <p className="text-sm font-medium text-gray-900">{opt.label}</p>
                <p className="mt-0.5 text-xs text-gray-500">{opt.desc}</p>
              </button>
            ))}
          </div>

          {/* Date range */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Start date" required>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </FormField>
            <FormField label="End date" required>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </FormField>
          </div>

          {/* Daily window */}
          {(cfg.dailyWindow === "optional" || cfg.dailyWindow === "required") && (
            <div>
              {cfg.dailyWindow === "optional" && (
                <label className="mb-2 flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={allDay}
                    onChange={(e) => setAllDay(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  Run all day (no daily time window)
                </label>
              )}
              {(cfg.dailyWindow === "required" || !allDay) && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Daily start (HH:MM)" required={cfg.dailyWindow === "required"}>
                    <Input
                      type="time"
                      value={dailyStart}
                      onChange={(e) => setDailyStart(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Daily end (HH:MM)" required={cfg.dailyWindow === "required"}>
                    <Input
                      type="time"
                      value={dailyEnd}
                      onChange={(e) => setDailyEnd(e.target.value)}
                    />
                  </FormField>
                </div>
              )}
            </div>
          )}

          {/* Days of week */}
          {cfg.days && (
            <FormField
              label="Days of week"
              hint="Leave all unchecked to run every day."
            >
              <div className="flex flex-wrap gap-2">
                {DAY_OPTIONS.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                      days.includes(d.value)
                        ? "border-blue-400 bg-blue-50 text-blue-700"
                        : "border-[var(--color-border)] text-gray-600 hover:bg-gray-50",
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </FormField>
          )}

          {/* Target plays */}
          {(cfg.target === "required" || cfg.target === "optional") && (
            <FormField
              label="Target plays per day"
              required={cfg.target === "required"}
              hint={
                cfg.target === "required"
                  ? "e.g. 100 — the player aims to hit this many plays each day."
                  : "Optional cap on daily plays."
              }
            >
              <Input
                type="number"
                min={1}
                value={targetPlays}
                onChange={(e) => setTargetPlays(e.target.value)}
                placeholder="100"
              />
            </FormField>
          )}

          {/* Min display seconds */}
          {cfg.minDisplay && (
            <FormField
              label="Min display seconds"
              hint="For image/poster ads only; ignored for video. Default image duration is 5s if left blank."
            >
              <Input
                type="number"
                min={1}
                value={minDisplay}
                onChange={(e) => setMinDisplay(e.target.value)}
                placeholder="70"
              />
            </FormField>
          )}
        </Card>

        {formError && (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
            {formError}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Link href="/bookings">
            <Button type="button" variant="secondary">
              Cancel
            </Button>
          </Link>
          <Button type="submit" loading={submitting}>
            Create booking
          </Button>
        </div>
      </form>
    </div>
  );
}
