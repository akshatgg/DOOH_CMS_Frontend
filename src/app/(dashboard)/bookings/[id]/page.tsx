"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { BookingDetailResponse } from "@/lib/types";
import { isAdminOrSuper, useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";
import { PageHeader } from "@/components/PageHeader";
import {
  BookingStatusBadge,
  Button,
  Card,
  ErrorState,
  LoadingState,
  Select,
} from "@/components/ui";
import {
  daysOfWeekLabel,
  formatDateTime,
  minuteToHHMM,
  scheduleTypeLabel,
} from "@/lib/utils";

const STATUS_OPTIONS = ["active", "paused", "completed", "cancelled"];

export default function BookingDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();
  const canEdit = isAdminOrSuper(user);
  const { toast } = useToast();

  const [data, setData] = useState<BookingDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .booking(id)
      .then(setData)
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Failed to load booking."),
      )
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const changeStatus = async (status: string) => {
    if (!data) return;
    setSaving(true);
    try {
      const updated = await api.updateBookingStatus(id, status);
      setData({ ...data, booking: updated });
      toast(`Booking ${status}.`);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Update failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <ErrorState message="Booking not found." />;

  const b = data.booking;
  const target = data.target_plays_per_day ?? b.target_plays_per_day;
  const pct =
    target && target > 0
      ? Math.min(100, Math.round((data.plays_today / target) * 100))
      : null;

  return (
    <div>
      <Link
        href="/bookings"
        className="mb-3 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to bookings
      </Link>
      <PageHeader
        title={b.name}
        subtitle={scheduleTypeLabel(b.schedule_type)}
        actions={<BookingStatusBadge status={b.status} />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold text-gray-900">Schedule</h2>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <Row label="Schedule type" value={scheduleTypeLabel(b.schedule_type)} />
            <Row label="Status" value={b.status} />
            <Row label="Starts" value={formatDateTime(b.start_at)} />
            <Row label="Ends" value={formatDateTime(b.end_at)} />
            <Row
              label="Daily window"
              value={
                b.daily_start_minute != null && b.daily_end_minute != null
                  ? `${minuteToHHMM(b.daily_start_minute)} – ${minuteToHHMM(b.daily_end_minute)}`
                  : "All day"
              }
            />
            <Row label="Days of week" value={daysOfWeekLabel(b.days_of_week)} />
            <Row
              label="Target plays/day"
              value={b.target_plays_per_day != null ? String(b.target_plays_per_day) : "—"}
            />
            <Row
              label="Min display seconds"
              value={b.min_display_seconds != null ? `${b.min_display_seconds}s` : "default (5s)"}
            />
            <Row label="Screen ID" value={b.screen_id} mono />
            <Row label="Media ID" value={b.media_id} mono />
          </dl>

          {canEdit && (
            <div className="mt-5 flex items-center gap-2 border-t border-[var(--color-border)] pt-4">
              <span className="text-sm text-gray-600">Change status:</span>
              <Select
                value={b.status}
                disabled={saving}
                onChange={(e) => changeStatus(e.target.value)}
                className="w-40"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-gray-900">
            Today&apos;s report
          </h2>
          <div className="text-center">
            <p className="text-4xl font-semibold text-gray-900">
              {data.plays_today}
            </p>
            <p className="text-sm text-gray-500">
              plays today{target ? ` of ${target} target` : ""}
            </p>
          </div>
          {pct != null && (
            <div className="mt-4">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full brand-gradient"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-1 text-right text-xs text-gray-500">{pct}%</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-gray-50 pb-1.5">
      <dt className="shrink-0 text-gray-500">{label}</dt>
      <dd
        className={`text-right text-gray-900 ${mono ? "font-mono text-xs" : ""} break-all`}
      >
        {value}
      </dd>
    </div>
  );
}
