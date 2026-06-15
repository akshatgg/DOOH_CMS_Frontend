"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Copy, Check, KeyRound, AlertTriangle } from "lucide-react";
import { api, API_BASE_URL, ApiError } from "@/lib/api";
import type { ApiKey, CreateApiKeyResponse } from "@/lib/types";
import { canManageApiKeys, useAuth } from "@/context/AuthContext";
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

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-gray-500">{label}</p>
      <div className="flex items-center gap-2">
        <code className="flex-1 break-all rounded-md bg-gray-100 px-3 py-2 font-mono text-sm text-gray-800">
          {value}
        </code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="rounded-md border border-[var(--color-border)] p-2 text-gray-500 hover:bg-gray-50"
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}

export default function ApiKeysPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<CreateApiKeyResponse | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !canManageApiKeys(user)) router.replace("/");
  }, [authLoading, user, router]);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .apiKeys()
      .then((r) => setKeys(r.api_keys ?? []))
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Failed to load API keys."),
      )
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) {
      toast("Enter a label.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await api.createApiKey(label.trim());
      setCreated(res);
      setOpen(false);
      setLabel("");
      load();
      toast("API key created.");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to create key.", "error");
    } finally {
      setSaving(false);
    }
  };

  const revoke = async (k: ApiKey) => {
    if (!confirm(`Revoke API key "${k.label}"? Consumers using it will stop working.`))
      return;
    setBusyId(k.id);
    try {
      await api.deleteApiKey(k.id);
      setKeys((prev) => prev.filter((x) => x.id !== k.id));
      toast("API key revoked.");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Revoke failed.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="API Keys"
        subtitle="Programmatic access to the Mark AI API"
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New key
          </Button>
        }
      />

      <Card className="mb-6 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
            <KeyRound className="h-5 w-5" />
          </div>
          <div className="text-sm text-gray-600">
            <p className="font-medium text-gray-900">How to use the API</p>
            <p className="mt-1">
              Call{" "}
              <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs">
                {API_BASE_URL}
                <span className="text-blue-600">&lt;prefix&gt;</span>
              </code>{" "}
              with the headers{" "}
              <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs">
                X-Api-Key-Id
              </code>{" "}
              and{" "}
              <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs">
                X-Api-Secret
              </code>
              . The prefix for each key is shown in the table below.
            </p>
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : keys.length === 0 ? (
          <EmptyState
            title="No API keys"
            description="Create a key to let external systems read the Mark AI API."
            action={
              <Button onClick={() => setOpen(true)}>
                <Plus className="h-4 w-4" /> New key
              </Button>
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Label</Th>
                <Th>Key ID</Th>
                <Th>Prefix</Th>
                <Th>Status</Th>
                <Th>Created</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.id}>
                  <Td className="font-medium text-gray-900">{k.label}</Td>
                  <Td className="font-mono text-xs">{k.key_id}</Td>
                  <Td className="font-mono text-xs">{k.prefix}</Td>
                  <Td>
                    <Badge tone={k.is_active ? "green" : "red"}>
                      {k.is_active ? "Active" : "Revoked"}
                    </Badge>
                  </Td>
                  <Td>{formatDateTime(k.created_at)}</Td>
                  <Td className="text-right">
                    {k.is_active && (
                      <Button
                        variant="danger"
                        loading={busyId === k.id}
                        onClick={() => revoke(k)}
                        className="px-2 py-1 text-xs"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Revoke
                      </Button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {/* Create modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create API key"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={create} loading={saving}>
              Create
            </Button>
          </>
        }
      >
        <form onSubmit={create}>
          <FormField label="Label" required hint="A human-friendly name, e.g. 'Reporting integration'.">
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Reporting integration"
              autoFocus
            />
          </FormField>
        </form>
      </Modal>

      {/* Secret-shown-once modal */}
      <Modal
        open={created !== null}
        onClose={() => setCreated(null)}
        title="API key created"
        footer={
          <Button onClick={() => setCreated(null)}>
            I&apos;ve saved it
          </Button>
        }
      >
        {created && (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Save the secret now — it will <strong>not</strong> be shown
                again. If you lose it, revoke this key and create a new one.
              </p>
            </div>
            <CopyField label="Key ID" value={created.key_id} />
            <CopyField label="Secret" value={created.secret} />
            <CopyField label="Prefix" value={created.prefix} />
            <CopyField
              label="Base URL + prefix"
              value={`${API_BASE_URL}${created.prefix}`}
            />
            <p className="text-xs text-gray-500">
              Send <code className="font-mono">X-Api-Key-Id</code> and{" "}
              <code className="font-mono">X-Api-Secret</code> headers with each
              request.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
