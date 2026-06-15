"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/lib/types";
import {
  isAdminOrSuper,
  isSuperadmin,
  useAuth,
} from "@/context/AuthContext";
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
  RoleBadge,
  Select,
  Table,
  Td,
  Th,
} from "@/components/ui";

export default function UsersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const superadmin = isSuperadmin(user);

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "user">("user");
  const [canKeys, setCanKeys] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAdminOrSuper(user)) router.replace("/");
  }, [authLoading, user, router]);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .users()
      .then((r) => setUsers(r.users ?? []))
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Failed to load users."),
      )
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || password.length < 4) {
      toast("Username and a password (min 4 chars) are required.", "error");
      return;
    }
    setSaving(true);
    try {
      const created = await api.createUser({
        username: username.trim(),
        password,
        role,
        // can_manage_api_keys is only settable by superadmin
        can_manage_api_keys: superadmin ? canKeys : false,
      });
      setUsers((prev) => [...prev, created]);
      setOpen(false);
      setUsername("");
      setPassword("");
      setRole("user");
      setCanKeys(false);
      toast("User created.");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to create user.", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (u: User) => {
    setBusyId(u.id);
    try {
      const updated = await api.updateUser(u.id, { is_active: !u.is_active });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
      toast(updated.is_active ? "User activated." : "User deactivated.");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Update failed.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const toggleKeys = async (u: User) => {
    setBusyId(u.id);
    try {
      const updated = await api.updateUser(u.id, {
        can_manage_api_keys: !u.can_manage_api_keys,
      });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
      toast("API-key permission updated.");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Update failed.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (u: User) => {
    if (!confirm(`Delete user "${u.username}"? This cannot be undone.`)) return;
    setBusyId(u.id);
    try {
      await api.deleteUser(u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      toast("User deleted.");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Delete failed.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Manage CMS operators"
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New user
          </Button>
        }
      />
      <Card>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : users.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Username</Th>
                <Th>Role</Th>
                <Th>API keys</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const self = u.id === user?.id;
                const busy = busyId === u.id;
                // Superadmin rows are not editable by admins.
                const editable =
                  superadmin || (u.role !== "superadmin" && !self);
                return (
                  <tr key={u.id}>
                    <Td>
                      <span className="font-medium text-gray-900">
                        {u.username}
                      </span>
                      {self && (
                        <span className="ml-2 text-xs text-gray-400">(you)</span>
                      )}
                    </Td>
                    <Td>
                      <RoleBadge role={u.role} />
                    </Td>
                    <Td>
                      {superadmin && u.role === "admin" ? (
                        <button
                          disabled={busy}
                          onClick={() => toggleKeys(u)}
                          className="text-sm text-blue-600 hover:underline disabled:opacity-50"
                        >
                          {u.can_manage_api_keys ? "Allowed" : "Not allowed"}
                        </button>
                      ) : (
                        <Badge tone={u.can_manage_api_keys ? "green" : "gray"}>
                          {u.can_manage_api_keys ? "Allowed" : "—"}
                        </Badge>
                      )}
                    </Td>
                    <Td>
                      <Badge tone={u.is_active ? "green" : "red"}>
                        {u.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </Td>
                    <Td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {editable && u.role !== "superadmin" && (
                          <Button
                            variant="secondary"
                            loading={busy}
                            onClick={() => toggleActive(u)}
                            className="px-2 py-1 text-xs"
                          >
                            {u.is_active ? "Deactivate" : "Activate"}
                          </Button>
                        )}
                        {superadmin && !self && u.role !== "superadmin" && (
                          <Button
                            variant="danger"
                            loading={busy}
                            onClick={() => remove(u)}
                            className="px-2 py-1 text-xs"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create user"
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
        <form onSubmit={create} className="space-y-4">
          <FormField label="Username" required>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="jane"
              autoComplete="off"
            />
          </FormField>
          <FormField label="Password" required hint="Minimum 4 characters.">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </FormField>
          <FormField label="Role" required>
            <Select
              value={role}
              onChange={(e) => setRole(e.target.value as "admin" | "user")}
            >
              <option value="user">user (view-only)</option>
              <option value="admin">admin</option>
            </Select>
          </FormField>
          {superadmin && role === "admin" && (
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={canKeys}
                onChange={(e) => setCanKeys(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              Allow this admin to manage API keys
            </label>
          )}
        </form>
      </Modal>
    </div>
  );
}
