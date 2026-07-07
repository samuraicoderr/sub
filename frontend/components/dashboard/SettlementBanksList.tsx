"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import {
  useSettlementBanks,
  useCreateSettlementBank,
  useUpdateSettlementBank,
  useDeleteSettlementBank,
  useBankCodes,
} from "@/lib/api/query";
import type { SettlementBank } from "@/lib/api/types/billing.types";
import { SettlementBankForm } from "./SettlementBankForm";

function formatDate(dateString: string | null): string {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function SettlementBanksList() {
  const { activeOrganizationId, activeOrganization, isAdmin } =
    useOrganization();
  const settlementSettings = activeOrganization?.settlement_settings ?? {
    allow_settlement_bank_api_creation: false,
    allow_non_admin_settlement_bank_creation: false,
  };

  const canManage =
    settlementSettings.allow_settlement_bank_api_creation &&
    (isAdmin || settlementSettings.allow_non_admin_settlement_bank_creation);

  const {
    data: banks = [],
    isLoading,
    error: loadError,
  } = useSettlementBanks(activeOrganizationId);
  const { data: bankCodes = [] } = useBankCodes(activeOrganizationId);

  const bankNameByCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const bank of bankCodes) {
      map.set(bank.code, bank.name);
    }
    return map;
  }, [bankCodes]);

  const createBank = useCreateSettlementBank();
  const updateBank = useUpdateSettlementBank();
  const deleteBank = useDeleteSettlementBank();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<SettlementBank | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function openCreate() {
    setEditingBank(null);
    setFormError(null);
    setIsModalOpen(true);
  }

  function openEdit(bank: SettlementBank) {
    setEditingBank(bank);
    setFormError(null);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingBank(null);
    setFormError(null);
  }

  async function handleSubmit(payload: Partial<SettlementBank>) {
    if (!activeOrganizationId) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      if (editingBank) {
        await updateBank.mutateAsync({
          organizationId: activeOrganizationId,
          id: editingBank.id,
          payload,
        });
      } else {
        await createBank.mutateAsync({
          organizationId: activeOrganizationId,
          payload,
        });
      }
      closeModal();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save settlement bank",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!activeOrganizationId) return;
    if (!confirm("Are you sure you want to delete this settlement bank?"))
      return;
    setDeletingId(id);
    try {
      await deleteBank.mutateAsync({
        organizationId: activeOrganizationId,
        id,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not delete bank");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Settlement Banks
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Bank accounts that receive subscription payouts.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Plus size={16} />
            Add bank
          </button>
        )}
      </div>

      {!canManage && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Settlement bank management is disabled for this workspace. An admin
          can enable it in Organization settings.
        </div>
      )}

      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError instanceof Error
            ? loadError.message
            : "Failed to load settlement banks"}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Bank
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Account
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Default
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Added
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {isLoading && (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  Loading settlement banks...
                </td>
              </tr>
            )}
            {!isLoading && banks.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  No settlement banks found.
                  {canManage && (
                    <>
                      {" "}
                      <button
                        type="button"
                        onClick={openCreate}
                        className="font-medium text-slate-900 underline"
                      >
                        Add one
                      </button>{" "}
                      to enable live API keys and payouts.
                    </>
                  )}
                </td>
              </tr>
            )}
            {banks.map((bank) => (
              <tr key={bank.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                  {bank.name}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {bankNameByCode.get(bank.bank_code) ?? bank.bank_code}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  <span className="font-medium">{bank.account_number}</span>
                  <span className="block text-xs text-slate-500">
                    {bank.account_name}
                  </span>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {bank.is_default ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      Default
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  {formatDate(bank.created_at)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
                  <div className="flex items-center justify-end gap-2">
                    {canManage && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(bank)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          aria-label={`Edit ${bank.name}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(bank.id)}
                          disabled={deletingId === bank.id}
                          className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                          aria-label={`Delete ${bank.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && activeOrganizationId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingBank ? "Edit settlement bank" : "Add settlement bank"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingBank
                ? "Update the bank account that receives payouts."
                : "Link a bank account to receive subscription payouts."}
            </p>

            {formError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {formError}
              </div>
            )}

            <div className="mt-4">
              <SettlementBankForm
                key={editingBank?.id ?? "create"}
                organizationId={activeOrganizationId}
                bank={editingBank}
                onSubmit={handleSubmit}
                onCancel={closeModal}
                isSubmitting={isSubmitting}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
