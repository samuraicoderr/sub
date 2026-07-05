"use client";

import { useEffect, useState } from "react";
import { Copy, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import { billingService } from "@/lib/api/services/BillingService";
import type { WebhookEndpoint } from "@/lib/api/types/billing.types";
import { ConfirmModal } from "./api-keys/ConfirmModal";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function maskWebhookSecret(_secret: string): string {
  return "whsec_••••••••••••••••";
}

export function WebhooksManager() {
  const { activeOrganization, activeOrganizationId, isAdmin, refresh } =
    useOrganization();
  const [endpoints, setEndpoints] = useState<WebhookEndpoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});

  // Webhook signing secret state
  const [showSecret, setShowSecret] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [rotatedSecret, setRotatedSecret] = useState<string | null>(null);
  const [rotateError, setRotateError] = useState<string | null>(null);

  const webhookSecret = activeOrganization?.webhook_secret;

  useEffect(() => {
    if (!activeOrganizationId) return;

    let cancelled = false;

    async function loadEndpoints() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await billingService.listWebhookEndpoints(
          activeOrganizationId!,
        );
        if (!cancelled) setEndpoints(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load webhooks",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadEndpoints();
    return () => {
      cancelled = true;
    };
  }, [activeOrganizationId]);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!activeOrganizationId) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const created = await billingService.createWebhookEndpoint(
        activeOrganizationId,
        {
          url,
          description,
        },
      );
      setEndpoints((prev) => [created, ...prev]);
      setUrl("");
      setDescription("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create webhook.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!activeOrganizationId) return;
    if (!window.confirm("Delete this webhook endpoint?")) return;

    try {
      await billingService.deleteWebhookEndpoint(activeOrganizationId, id);
      setEndpoints((prev) => prev.filter((endpoint) => endpoint.id !== id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete webhook.",
      );
    }
  }

  function toggleSecret(id: string) {
    setShowSecrets((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function copySecret(secret: string) {
    await navigator.clipboard.writeText(secret);
  }

  async function handleRotate() {
    if (!activeOrganizationId) return;
    setIsRotating(true);
    setRotateError(null);
    setRotatedSecret(null);
    try {
      const result =
        await organizationService.rotateWebhookSecret(activeOrganizationId);
      setRotatedSecret(result.webhook_secret);
      setShowSecret(true);
      setConfirmOpen(false);
      if (refresh) {
        await refresh();
      }
    } catch (err) {
      setRotateError(
        err instanceof Error ? err.message : "Failed to rotate secret",
      );
    } finally {
      setIsRotating(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading webhooks...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Webhooks</h1>
        <p className="mt-1 text-sm text-slate-500">
          Receive real-time subscription and invoice events.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Webhook Signing Secret */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Webhook Signing Secret
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Used to verify webhook payloads are sent by Sub.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <code className="font-mono text-sm text-slate-900">
              {rotatedSecret
                ? rotatedSecret
                : showSecret
                  ? webhookSecret || "—"
                  : maskWebhookSecret(webhookSecret || "")}
            </code>
            <button
              type="button"
              onClick={() => setShowSecret((s) => !s)}
              className="text-slate-400 hover:text-slate-600"
              aria-label={
                showSecret || rotatedSecret ? "Hide secret" : "Show secret"
              }
            >
              {showSecret || rotatedSecret ? (
                <EyeOff size={16} />
              ) : (
                <Eye size={16} />
              )}
            </button>
            {(showSecret || rotatedSecret) && (
              <button
                type="button"
                onClick={() => copySecret(rotatedSecret || webhookSecret || "")}
                className="text-slate-400 hover:text-slate-600"
                aria-label="Copy secret"
              >
                <Copy size={16} />
              </button>
            )}
          </div>

          {rotatedSecret && (
            <button
              type="button"
              onClick={() => copySecret(rotatedSecret)}
              className="flex items-center gap-2 rounded-full bg-[#7e91a2] px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-[#6f8292] active:scale-[0.98]"
            >
              <Copy size={16} />
              Copy secret
            </button>
          )}

          {isAdmin && !rotatedSecret && (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={isRotating}
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60"
            >
              {isRotating ? "Rotating..." : "Rotate Secret"}
            </button>
          )}
        </div>

        {rotateError && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {rotateError}
          </div>
        )}
      </div>

      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-base font-semibold text-slate-900">Add endpoint</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="url"
              className="block text-sm font-medium text-slate-700"
            >
              URL
            </label>
            <input
              id="url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="form-control mt-1"
              placeholder="https://example.com/webhooks"
            />
          </div>
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-slate-700"
            >
              Description
            </label>
            <input
              id="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="form-control mt-1"
              placeholder="Production listener"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Plus size={16} />
            {isSubmitting ? "Adding..." : "Add endpoint"}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                URL
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Description
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Secret
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Created
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {endpoints.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  No webhook endpoints configured.
                </td>
              </tr>
            )}
            {endpoints.map((endpoint) => {
              const showEndpointSecret = showSecrets[endpoint.id];
              return (
                <tr key={endpoint.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                    {endpoint.url}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                    {endpoint.description || "—"}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <span className="font-mono">
                        {showEndpointSecret ? endpoint.secret : "••••••••"}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSecret(endpoint.id)}
                        className="text-slate-400 hover:text-slate-600"
                        aria-label={
                          showEndpointSecret ? "Hide secret" : "Show secret"
                        }
                      >
                        {showEndpointSecret ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                      {showEndpointSecret && (
                        <button
                          type="button"
                          onClick={() => copySecret(endpoint.secret)}
                          className="text-slate-400 hover:text-slate-600"
                          aria-label="Copy secret"
                        >
                          <Copy size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {formatDate(endpoint.created_at)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
                    <button
                      type="button"
                      onClick={() => handleDelete(endpoint.id)}
                      className="text-red-600 hover:text-red-800"
                      aria-label="Delete endpoint"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        isOpen={confirmOpen}
        title="Rotate Webhook Secret?"
        message="Rotating invalidates the current secret. Webhook verification using the old secret will fail until endpoints are updated. Continue?"
        confirmLabel="Rotate"
        cancelLabel="Cancel"
        variant="warning"
        onConfirm={handleRotate}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
