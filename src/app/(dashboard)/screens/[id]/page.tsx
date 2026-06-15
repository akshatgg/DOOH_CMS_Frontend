"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { ProofOfPlayResponse, Screen } from "@/lib/types";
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
import { formatDateTime, timeAgo } from "@/lib/utils";

function renderValue(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export default function ScreenDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [screen, setScreen] = useState<Screen | null>(null);
  const [pop, setPop] = useState<ProofOfPlayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([api.screens(), api.proofOfPlay(id)])
      .then(([list, popRes]) => {
        const found =
          list.screens?.find((s) => s.screen_id === id) ?? null;
        setScreen(found);
        setPop(popRes);
        if (!found) setError("Screen not found.");
      })
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Failed to load screen."),
      )
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!screen) return <ErrorState message="Screen not found." />;

  const deviceInfo = screen.device_info ?? {};
  const deviceKeys = Object.keys(deviceInfo);

  return (
    <div>
      <Link
        href="/screens"
        className="mb-3 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to screens
      </Link>
      <PageHeader
        title={screen.name || screen.screen_id}
        subtitle={screen.location || undefined}
        actions={<StatusBadge status={screen.status} />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <h2 className="mb-3 text-sm font-semibold text-gray-900">Overview</h2>
          <dl className="space-y-2 text-sm">
            <Row label="Screen ID" value={screen.screen_id} mono />
            <Row label="Resolution" value={screen.resolution || "—"} />
            <Row label="Manufacturer" value={screen.manufacturer || "—"} />
            <Row label="Model" value={screen.model || "—"} />
            <Row label="Android" value={screen.android_version || "—"} />
            <Row label="Now playing" value={screen.now_playing_media_id || "—"} mono />
            <Row label="Last seen" value={timeAgo(screen.last_seen_at)} />
            <Row label="Registered" value={formatDateTime(screen.registered_at)} />
          </dl>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold text-gray-900">
            Device info
          </h2>
          {deviceKeys.length === 0 ? (
            <p className="text-sm text-gray-500">No device info reported.</p>
          ) : (
            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {deviceKeys.map((k) => (
                <Row key={k} label={k} value={renderValue(deviceInfo[k])} />
              ))}
            </dl>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <div className="border-b border-[var(--color-border)] px-5 py-4">
          <h2 className="text-sm font-semibold text-gray-900">
            Proof of play
          </h2>
        </div>
        {!pop || pop.plays.length === 0 ? (
          <EmptyState
            title="No plays recorded"
            description="Playback events from this screen will show here."
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Media ID</Th>
                <Th>Played at</Th>
                <Th>Duration</Th>
                <Th>Count</Th>
              </tr>
            </thead>
            <tbody>
              {pop.plays.map((p) => (
                <tr key={p.id}>
                  <Td className="font-mono text-xs">{p.media_id}</Td>
                  <Td>{formatDateTime(p.played_at)}</Td>
                  <Td>{p.duration_seconds != null ? `${p.duration_seconds}s` : "—"}</Td>
                  <Td>{p.play_count ?? 1}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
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
