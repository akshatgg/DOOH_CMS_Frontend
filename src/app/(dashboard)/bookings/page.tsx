"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ChevronRight } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { BookingListItem } from "@/lib/types";
import { isAdminOrSuper, useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/PageHeader";
import {
  BookingStatusBadge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { formatDate, scheduleTypeLabel } from "@/lib/utils";

export default function BookingsPage() {
  const { user } = useAuth();
  const canCreate = isAdminOrSuper(user);
  const [bookings, setBookings] = useState<BookingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .bookings()
      .then((r) => setBookings(r.bookings ?? []))
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Failed to load bookings."),
      )
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  return (
    <div>
      <PageHeader
        title="Bookings"
        subtitle="Ad campaigns scheduled on your screens"
        actions={
          canCreate ? (
            <Link href="/bookings/new">
              <Button>
                <Plus className="h-4 w-4" /> New booking
              </Button>
            </Link>
          ) : undefined
        }
      />
      <Card>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description={
              canCreate
                ? "Create a booking to schedule media on a screen."
                : "Bookings created by admins will appear here."
            }
            action={
              canCreate ? (
                <Link href="/bookings/new">
                  <Button>
                    <Plus className="h-4 w-4" /> New booking
                  </Button>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Screen</Th>
                <Th>Media</Th>
                <Th>Schedule</Th>
                <Th>Window</Th>
                <Th>Status</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="group hover:bg-gray-50">
                  <Td>
                    <Link
                      href={`/bookings/${b.id}`}
                      className="font-medium text-gray-900 hover:text-blue-600"
                    >
                      {b.name}
                    </Link>
                  </Td>
                  <Td>{b.screen_name || b.screen_id}</Td>
                  <Td>
                    <span className="text-xs text-gray-500">
                      {b.media_type || "media"}
                    </span>
                  </Td>
                  <Td>{scheduleTypeLabel(b.schedule_type)}</Td>
                  <Td className="text-xs text-gray-500">
                    {formatDate(b.start_at)} → {formatDate(b.end_at)}
                  </Td>
                  <Td>
                    <BookingStatusBadge status={b.status} />
                  </Td>
                  <Td>
                    <Link
                      href={`/bookings/${b.id}`}
                      className="text-gray-300 group-hover:text-blue-500"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
