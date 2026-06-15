"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  MonitorSmartphone,
  Wifi,
  CalendarClock,
  PlayCircle,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type {
  BookingListItem,
  DashboardStats,
  Screen,
} from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import {
  BookingStatusBadge,
  Card,
  ErrorState,
  LoadingState,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { scheduleTypeLabel, timeAgo } from "@/lib/utils";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [screens, setScreens] = useState<Screen[]>([]);
  const [bookings, setBookings] = useState<BookingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([api.dashboardStats(), api.screens(), api.bookings()])
      .then(([s, sc, bk]) => {
        setStats(s);
        setScreens(sc.screens ?? []);
        setBookings(bk.bookings ?? []);
      })
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Failed to load dashboard."),
      )
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Overview of your signage network" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total screens"
          value={stats?.screens_total ?? 0}
          icon={MonitorSmartphone}
          accent="blue"
        />
        <StatCard
          label="Online now"
          value={stats?.screens_online ?? 0}
          icon={Wifi}
          accent="teal"
          hint={`of ${stats?.screens_total ?? 0} total`}
        />
        <StatCard
          label="Active bookings"
          value={stats?.bookings_active ?? 0}
          icon={CalendarClock}
          accent="green"
        />
        <StatCard
          label="Plays today"
          value={stats?.plays_today ?? 0}
          icon={PlayCircle}
          accent="amber"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
            <h2 className="text-sm font-semibold text-gray-900">Screens</h2>
            <Link href="/screens" className="text-sm text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          {screens.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-gray-500">
              No screens registered yet.
            </p>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Status</Th>
                  <Th>Last seen</Th>
                </tr>
              </thead>
              <tbody>
                {screens.slice(0, 5).map((s) => (
                  <tr key={s.screen_id}>
                    <Td>
                      <Link
                        href={`/screens/${s.screen_id}`}
                        className="font-medium text-gray-900 hover:text-blue-600"
                      >
                        {s.name || s.screen_id}
                      </Link>
                    </Td>
                    <Td>
                      <StatusBadge status={s.status} />
                    </Td>
                    <Td>{timeAgo(s.last_seen_at)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
            <h2 className="text-sm font-semibold text-gray-900">
              Recent bookings
            </h2>
            <Link href="/bookings" className="text-sm text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-gray-500">
              No bookings yet.
            </p>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Schedule</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {bookings.slice(0, 5).map((b) => (
                  <tr key={b.id}>
                    <Td>
                      <Link
                        href={`/bookings/${b.id}`}
                        className="font-medium text-gray-900 hover:text-blue-600"
                      >
                        {b.name}
                      </Link>
                    </Td>
                    <Td>{scheduleTypeLabel(b.schedule_type)}</Td>
                    <Td>
                      <BookingStatusBadge status={b.status} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
