"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Calendar,
  Landmark,
  Plus,
  Save,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import type { Organization } from "@/lib/api/types/organizations.types";

function isValidIpOrCidr(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const cidrRegex =
    /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(\/(\d{1,2}))?$/;
  const match = trimmed.match(cidrRegex);
  if (!match) return false;
  const [, a, b, c, d, , prefix] = match;
  const octets = [a, b, c, d].map(Number);
  if (octets.some((o) => o < 0 || o > 255)) return false;
  if (prefix !== undefined) {
    const p = Number(prefix);
    if (p < 0 || p > 32) return false;
  }
  return true;
}

export default function OrganizationPage() {
  const { activeOrganization, activeOrganizationId, isAdmin, refresh } =
    useOrganization();
  const [inputValue, setInputValue] = useState("");
  const [localIps, setLocalIps] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [settlementSettings, setSettlementSettings] = useState<
    Organization["settlement_settings"]
  >({
    allow_settlement_bank_api_creation: false,
    allow_non_admin_settlement_bank_creation: false,
  });

  useEffect(() => {
    const raw = activeOrganization?.allowed_ips;
    setLocalIps(Array.isArray(raw) ? raw : []);
    setSettlementSettings(
      activeOrganization?.settlement_settings ?? {
        allow_settlement_bank_api_creation: false,
        allow_non_admin_settlement_bank_creation: false,
      },
    );
  }, [activeOrganization]);

  function handleAdd() {
    const trimmed = inputValue.trim();
    setValidationError(null);
    if (!trimmed) return;
    if (!isValidIpOrCidr(trimmed)) {
      setValidationError("Invalid IP address or CIDR range");
      return;
    }
    if (localIps.includes(trimmed)) {
      setValidationError("IP already added");
      return;
    }
    setLocalIps((prev) => [...prev, trimmed]);
    setInputValue("");
  }

  function handleRemove(ip: string) {
    setLocalIps((prev) => prev.filter((i) => i !== ip));
  }

  async function handleSave() {
    if (!activeOrganizationId) return;
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      await organizationService.updateAllowedIps(
        activeOrganizationId,
        localIps,
      );
      await organizationService.update(activeOrganizationId, {
        settlement_settings: settlementSettings,
      });
      setSaveSuccess(true);
      if (refresh) {
        await refresh();
      }
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Failed to save organization settings",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Organization Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your organization settings.
        </p>
      </div>

      {/* Organization details */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Building2 size={18} className="text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Organization details
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Basic information about your workspace.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Name
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {activeOrganization?.name ?? "—"}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Slug
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {activeOrganization?.slug ?? "—"}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Members
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-900">
              <Users size={14} className="text-slate-400" />
              {activeOrganization?.member_count ?? 0}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Created
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-900">
              <Calendar size={14} className="text-slate-400" />
              {activeOrganization?.created_at
                ? new Date(activeOrganization.created_at).toLocaleDateString()
                : "—"}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Shield size={18} className="text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">
            IP Whitelist
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Restrict API access to specific IPs or CIDR ranges. If empty, API
          access is allowed from any IP.
        </p>

        {!isAdmin && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            Only admins can modify the IP whitelist.
          </div>
        )}

        {isAdmin && (
          <div className="mt-4 flex items-start gap-2">
            <div className="flex-1">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAdd();
                  }
                }}
                placeholder="Add IP or CIDR"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#7e91a2] focus:outline-none focus:ring-1 focus:ring-[#7e91a2]"
              />
              {validationError && (
                <p className="mt-1 text-sm text-red-600">{validationError}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleAdd}
              className="flex h-11 items-center gap-2 rounded-full bg-[#7e91a2] px-4 text-sm font-medium text-white shadow-sm transition-all hover:bg-[#6f8292] active:scale-[0.98]"
            >
              <Plus size={16} />
              Add IP
            </button>
          </div>
        )}

        <div className="mt-4">
          <p className="text-sm font-medium text-slate-700">Whitelisted:</p>
          {localIps.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              No IP restrictions. API is accessible from any IP.
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {localIps.map((ip) => (
                <div
                  key={ip}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                >
                  <span>{ip}</span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleRemove(ip)}
                      className="text-slate-400 hover:text-red-600"
                      aria-label={`Remove ${ip}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="mt-6">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 rounded-full bg-[#7e91a2] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[#6f8292] active:scale-[0.98] disabled:opacity-60"
            >
              <Save size={16} />
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}

        {saveError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {saveError}
          </div>
        )}

        {saveSuccess && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            Settings saved
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Landmark size={18} className="text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Settlement bank settings
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Control who can add and manage payout bank accounts.
        </p>

        {!isAdmin && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            Only admins can change settlement bank settings.
          </div>
        )}

        <div className="mt-5 space-y-4">
          <div className="flex items-start gap-3">
            <input
              id="allow-api-creation"
              type="checkbox"
              checked={settlementSettings.allow_settlement_bank_api_creation}
              disabled={!isAdmin}
              onChange={(e) =>
                setSettlementSettings((prev) => ({
                  ...prev,
                  allow_settlement_bank_api_creation: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300"
            />
            <div>
              <label
                htmlFor="allow-api-creation"
                className="text-sm font-medium text-slate-700"
              >
                Allow creating settlement banks via API
              </label>
              <p className="text-xs text-slate-500">
                Lets downstream developers create settlement banks using API
                keys. Required before generating live API keys.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <input
              id="allow-non-admin-creation"
              type="checkbox"
              checked={
                settlementSettings.allow_non_admin_settlement_bank_creation
              }
              disabled={!isAdmin}
              onChange={(e) =>
                setSettlementSettings((prev) => ({
                  ...prev,
                  allow_non_admin_settlement_bank_creation: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300"
            />
            <div>
              <label
                htmlFor="allow-non-admin-creation"
                className="text-sm font-medium text-slate-700"
              >
                Allow non-admins to manage settlement banks
              </label>
              <p className="text-xs text-slate-500">
                Members with billing or developer roles can add and edit
                settlement banks.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <h2 className="text-base font-semibold text-red-800">Danger Zone</h2>
        <p className="mt-1 text-sm text-red-700">
          If you lock yourself out, contact support.
        </p>
      </div>
    </div>
  );
}
