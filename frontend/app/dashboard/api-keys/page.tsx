"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import type { OrganizationAPIKey } from "@/lib/api/types/organizations.types";
import { KeyRevealModal } from "@/components/dashboard/api-keys/KeyRevealModal";
import { ConfirmModal } from "@/components/dashboard/api-keys/ConfirmModal";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatMaskedKey(key: OrganizationAPIKey): string {
  const envLabel = key.environment === "sandbox" ? "test" : key.environment;
  return `sk_${envLabel}_${key.key_prefix}…${key.last4}`;
}

function StatusBadge({
  isActive,
  revokedAt,
}: {
  isActive: boolean;
  revokedAt: string | null;
}) {
  if (revokedAt) {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
        Revoked
      </span>
    );
  }
  if (isActive) {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
        Active
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
      Inactive
    </span>
  );
}

export default function ApiKeysPage() {
  const { activeOrganizationId, isAdmin } = useOrganization();
  const [apiKeys, setApiKeys] = useState<OrganizationAPIKey[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create form
  const [createName, setCreateName] = useState("");
  const [createEnv, setCreateEnv] = useState<"live" | "sandbox">("live");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Modals
  const [revealModal, setRevealModal] = useState<{
    open: boolean;
    rawKey: string;
    title: string;
  }>({ open: false, rawKey: "", title: "API Key Created" });

  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: "danger" | "warning";
    onConfirm: () => void;
  } | null>(null);

  // Inline name editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [isSavingName, setIsSavingName] = useState(false);

  const loadKeys = useCallback(async () => {
    if (!activeOrganizationId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await organizationService.listApiKeys();
      setApiKeys(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load API keys.");
    } finally {
      setIsLoading(false);
    }
  }, [activeOrganizationId]);

  useEffect(() => {
    void loadKeys();
  }, [loadKeys]);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!activeOrganizationId) return;
    if (!createName.trim()) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const created = await organizationService.createApiKey({
        organization: activeOrganizationId,
        name: createName.trim(),
        environment: createEnv,
      });
      setApiKeys((prev) => [created, ...prev]);
      setCreateName("");
      setCreateEnv("live");
      if (created.raw_key) {
        setRevealModal({
          open: true,
          rawKey: created.raw_key,
          title: "API Key Created",
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create API key.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function openRevokeConfirm(key: OrganizationAPIKey) {
    setConfirmModal({
      open: true,
      title: "Revoke API Key",
      message: `Are you sure? This cannot be undone. Services using "${key.name}" will immediately lose access.`,
      confirmLabel: "Revoke",
      variant: "danger",
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          await organizationService.deleteApiKey(key.id);
          setApiKeys((prev) =>
            prev.map((k) =>
              k.id === key.id
                ? {
                    ...k,
                    is_active: false,
                    revoked_at: new Date().toISOString(),
                  }
                : k,
            ),
          );
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Could not revoke key.",
          );
        }
      },
    });
  }

  function openRotateConfirm(key: OrganizationAPIKey) {
    setConfirmModal({
      open: true,
      title: "Rotate API Key",
      message: `Rotating invalidates the current key. Services using "${key.name}" will lose access until updated. Continue?`,
      confirmLabel: "Rotate",
      variant: "warning",
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          const rotated = await organizationService.rotateApiKey(key.id);
          setApiKeys((prev) =>
            prev.map((k) => (k.id === key.id ? rotated : k)),
          );
          if (rotated.raw_key) {
            setRevealModal({
              open: true,
              rawKey: rotated.raw_key,
              title: "API Key Rotated",
            });
          }
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Could not rotate key.",
          );
        }
      },
    });
  }

  async function saveName(keyId: string) {
    if (!editingName.trim()) {
      setEditingId(null);
      return;
    }
    setIsSavingName(true);
    try {
      const updated = await organizationService.updateApiKey(keyId, {
        name: editingName.trim(),
      });
      setApiKeys((prev) => prev.map((k) => (k.id === keyId ? updated : k)));
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update name.");
    } finally {
      setIsSavingName(false);
    }
  }

  function startEditing(key: OrganizationAPIKey) {
    setEditingId(key.id);
    setEditingName(key.name);
  }

  function handleNameKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    keyId: string,
  ) {
    if (e.key === "Enter") {
      e.preventDefault();
      void saveName(keyId);
    } else if (e.key === "Escape") {
      setEditingId(null);
    }
  }

  function focusCreateForm(env: "live" | "sandbox") {
    setCreateEnv(env);
    nameInputRef.current?.focus();
  }

  const liveKeys = apiKeys.filter((k) => k.environment === "live");
  const sandboxKeys = apiKeys.filter((k) => k.environment === "sandbox");

  if (!activeOrganizationId && isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">API Keys</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage developer API credentials for your workspace.
          </p>
        </div>
        <div className="flex h-64 items-center justify-center text-sm text-slate-500">
          Loading API keys...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">API Keys</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage developer API credentials for your workspace.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!isAdmin && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>Only organization admins can manage API keys.</p>
        </div>
      )}

      {isAdmin && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Create API Key
          </h2>
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[200px] flex-1">
              <label
                htmlFor="key-name"
                className="block text-[13px] font-medium text-[#7e91a2]"
              >
                Name
              </label>
              <input
                ref={nameInputRef}
                id="key-name"
                type="text"
                required
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g. Production"
                className="form-control mt-1"
              />
            </div>
            <div>
              <span className="block text-[13px] font-medium text-[#7e91a2]">
                Environment
              </span>
              <div className="mt-1 flex h-[44px] items-center gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="radio"
                    name="environment"
                    value="live"
                    checked={createEnv === "live"}
                    onChange={() => setCreateEnv("live")}
                    className="h-4 w-4"
                  />
                  Live
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="radio"
                    name="environment"
                    value="sandbox"
                    checked={createEnv === "sandbox"}
                    onChange={() => setCreateEnv("sandbox")}
                    className="h-4 w-4"
                  />
                  Sandbox
                </label>
              </div>
            </div>
            <button
              type="submit"
              disabled={isSubmitting || !createName.trim()}
              className="ml-auto flex items-center gap-2 rounded-full bg-[#7e91a2] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[#6f8292] active:scale-[0.98] disabled:opacity-60"
            >
              <Plus size={16} />
              {isSubmitting ? "Creating..." : "Create Key"}
            </button>
          </div>
        </form>
      )}

      <ApiKeySection
        title="Live Keys"
        keys={liveKeys}
        env="live"
        isLoading={isLoading}
        isAdmin={isAdmin}
        onAdd={() => focusCreateForm("live")}
        editingId={editingId}
        editingName={editingName}
        isSavingName={isSavingName}
        onStartEdit={startEditing}
        onNameChange={setEditingName}
        onNameSave={saveName}
        onNameKeyDown={handleNameKeyDown}
        onRotate={openRotateConfirm}
        onRevoke={openRevokeConfirm}
      />

      <ApiKeySection
        title="Sandbox Keys"
        keys={sandboxKeys}
        env="sandbox"
        isLoading={isLoading}
        isAdmin={isAdmin}
        onAdd={() => focusCreateForm("sandbox")}
        editingId={editingId}
        editingName={editingName}
        isSavingName={isSavingName}
        onStartEdit={startEditing}
        onNameChange={setEditingName}
        onNameSave={saveName}
        onNameKeyDown={handleNameKeyDown}
        onRotate={openRotateConfirm}
        onRevoke={openRevokeConfirm}
      />

      <KeyRevealModal
        isOpen={revealModal.open}
        rawKey={revealModal.rawKey}
        title={revealModal.title}
        onClose={() => setRevealModal((prev) => ({ ...prev, open: false }))}
      />

      {confirmModal && (
        <ConfirmModal
          isOpen={confirmModal.open}
          title={confirmModal.title}
          message={confirmModal.message}
          confirmLabel={confirmModal.confirmLabel}
          variant={confirmModal.variant}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────

function ApiKeySection({
  title,
  keys,
  env,
  isLoading,
  isAdmin,
  onAdd,
  editingId,
  editingName,
  isSavingName,
  onStartEdit,
  onNameChange,
  onNameSave,
  onNameKeyDown,
  onRotate,
  onRevoke,
}: {
  title: string;
  keys: OrganizationAPIKey[];
  env: "live" | "sandbox";
  isLoading: boolean;
  isAdmin: boolean;
  onAdd: () => void;
  editingId: string | null;
  editingName: string;
  isSavingName: boolean;
  onStartEdit: (key: OrganizationAPIKey) => void;
  onNameChange: (name: string) => void;
  onNameSave: (keyId: string) => Promise<void>;
  onNameKeyDown: (
    e: React.KeyboardEvent<HTMLInputElement>,
    keyId: string,
  ) => void;
  onRotate: (key: OrganizationAPIKey) => void;
  onRevoke: (key: OrganizationAPIKey) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {isAdmin && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Plus size={14} />
            Add
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Name
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Key
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Created
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Status
              </th>
              <th className="px-5 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {isLoading ? (
              <>
                {[1, 2].map((i) => (
                  <tr key={i}>
                    <td className="px-5 py-4">
                      <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-block h-8 w-16 animate-pulse rounded bg-slate-200" />
                    </td>
                  </tr>
                ))}
              </>
            ) : keys.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-8 text-center text-sm text-slate-500"
                >
                  No {env} keys.
                </td>
              </tr>
            ) : (
              keys.map((key) => {
                const isRevoked = !!key.revoked_at;
                const isEditing = editingId === key.id;
                return (
                  <tr
                    key={key.id}
                    className={`${isRevoked ? "bg-slate-50/60 opacity-70" : "hover:bg-slate-50"} transition-colors`}
                  >
                    <td className="whitespace-nowrap px-5 py-3 text-sm">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => onNameChange(e.target.value)}
                          onBlur={() => void onNameSave(key.id)}
                          onKeyDown={(e) => onNameKeyDown(e, key.id)}
                          disabled={isSavingName}
                          autoFocus
                          className="form-control w-48"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => onStartEdit(key)}
                          disabled={!isAdmin || isRevoked}
                          className={`font-medium ${isAdmin && !isRevoked ? "cursor-pointer text-slate-900 hover:text-[#7e91a2]" : "cursor-default text-slate-900"} disabled:text-slate-500`}
                        >
                          {key.name}
                        </button>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-sm font-mono text-slate-600">
                      {formatMaskedKey(key)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-sm text-slate-500">
                      {formatDate(key.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-sm">
                      <StatusBadge
                        isActive={key.is_active}
                        revokedAt={key.revoked_at}
                      />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-sm">
                      {isAdmin && !isRevoked && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onRotate(key)}
                            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#7e91a2]"
                            aria-label="Rotate key"
                            title="Rotate key"
                          >
                            <RefreshCw size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRevoke(key)}
                            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            aria-label="Revoke key"
                            title="Revoke key"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
