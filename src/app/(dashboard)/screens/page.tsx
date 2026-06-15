"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import type { Screen } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import {
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { timeAgo } from "@/lib/utils";
import { ChevronRight } from "lucide-react";

export default function ScreensPage() {
  const [screens, setScreens] = useState<Screen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .screens()
      .then((r) => setScreens(r.screens ?? []))
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Failed to load screens."),
      )
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  return (
    <div>
      <PageHeader
        title="Screens"
        subtitle="Registered signage players"
      />
      <Card>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : screens.length === 0 ? (
          <EmptyState
            title="No screens registered"
            description="Players self-register when they connect to the backend. Once a device comes online it will appear here."
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Status</Th>
                <Th>Resolution</Th>
                <Th>Location</Th>
                <Th>Last seen</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {screens.map((s) => (
                <tr key={s.screen_id} className="group hover:bg-gray-50">
                  <Td>
                    <Link
                      href={`/screens/${s.screen_id}`}
                      className="font-medium text-gray-900 hover:text-blue-600"
                    >
                      {s.name || s.screen_id}
                    </Link>
                    {s.model && (
                      <p className="text-xs text-gray-400">
                        {s.manufacturer} {s.model}
                      </p>
                    )}
                  </Td>
                  <Td>
                    <StatusBadge status={s.status} />
                  </Td>
                  <Td>{s.resolution || "—"}</Td>
                  <Td>{s.location || "—"}</Td>
                  <Td>{timeAgo(s.last_seen_at)}</Td>
                  <Td>
                    <Link
                      href={`/screens/${s.screen_id}`}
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
