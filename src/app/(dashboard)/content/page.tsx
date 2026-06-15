"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Image as ImageIcon, Video } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Media } from "@/lib/types";
import { isAdminOrSuper, useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";
import { PageHeader } from "@/components/PageHeader";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  Modal,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export default function ContentPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [items, setItems] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAdminOrSuper(user)) router.replace("/");
  }, [authLoading, user, router]);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .content()
      .then((r) => setItems(r ?? []))
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Failed to load content."),
      )
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast("Choose an image or video file to upload.", "error");
      return;
    }
    setSaving(true);
    try {
      const created = await api.uploadMedia(
        file,
        duration.trim() ? Number(duration) : null,
      );
      setItems((prev) => [created, ...prev]);
      setOpen(false);
      setFile(null);
      setDuration("");
      toast("Media uploaded to Cloudinary.");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Upload failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Content"
        subtitle="Media library for your campaigns"
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add media
          </Button>
        }
      />
      <Card>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No media yet"
            description="Add an image or video by URL to use it in bookings."
            action={
              <Button onClick={() => setOpen(true)}>
                <Plus className="h-4 w-4" /> Add media
              </Button>
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Type</Th>
                <Th>File URL</Th>
                <Th>Duration</Th>
                <Th>Added</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id}>
                  <Td>
                    <Badge tone={m.type === "video" ? "purple" : "blue"}>
                      {m.type === "video" ? (
                        <Video className="h-3 w-3" />
                      ) : (
                        <ImageIcon className="h-3 w-3" />
                      )}
                      {m.type}
                    </Badge>
                  </Td>
                  <Td className="max-w-md truncate">
                    <a
                      href={m.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {m.file_url}
                    </a>
                  </Td>
                  <Td>{m.duration_seconds != null ? `${m.duration_seconds}s` : "—"}</Td>
                  <Td>{formatDateTime(m.created_at)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add media"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} loading={saving}>
              Add
            </Button>
          </>
        }
      >
        <form onSubmit={submit} className="space-y-4">
          <FormField
            label="File"
            required
            hint="Image or video. Uploaded to Cloudinary; type is detected automatically."
          >
            <Input
              type="file"
              accept="image/*,video/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file && (
              <p className="mt-1 text-xs text-gray-500">
                {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            )}
          </FormField>
          <FormField
            label="Duration (seconds)"
            hint="Optional. For images, defaults to 5s if blank; ignored for video (uses native length)."
          >
            <Input
              type="number"
              min={1}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="5"
            />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
