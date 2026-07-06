"use client";

import { useEffect, useState } from "react";
import type { SettlementBank } from "@/lib/api/types/billing.types";
import { useBankCodes, useBankAccountLookup } from "@/lib/api/query";

interface SettlementBankFormProps {
  organizationId: string;
  bank?: SettlementBank | null;
  onSubmit: (payload: Partial<SettlementBank>) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  isReadOnly?: boolean;
}

export function SettlementBankForm({
  organizationId,
  bank,
  onSubmit,
  onCancel,
  isSubmitting,
  isReadOnly,
}: SettlementBankFormProps) {
  const isEditing = Boolean(bank);
  const [name, setName] = useState(bank?.name ?? "");
  const [bankCode, setBankCode] = useState(bank?.bank_code ?? "");
  const [accountNumber, setAccountNumber] = useState(
    bank?.account_number ?? "",
  );
  const [accountName, setAccountName] = useState(bank?.account_name ?? "");
  const [isDefault, setIsDefault] = useState(bank?.is_default ?? false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const { data: bankCodes = [], isLoading: isLoadingBanks } =
    useBankCodes(organizationId);
  const lookup = useBankAccountLookup();

  const selectedBank = bankCodes.find((b) => b.code === bankCode);

  useEffect(() => {
    if (bank) {
      setName(bank.name);
      setBankCode(bank.bank_code);
      setAccountNumber(bank.account_number);
      setAccountName(bank.account_name);
      setIsDefault(bank.is_default);
    }
  }, [bank]);

  async function handleLookup() {
    if (!bankCode || accountNumber.length !== 10) return;
    setLookupError(null);
    try {
      const result = await lookup.mutateAsync({
        accountNumber,
        bankCode,
        organizationId,
      });
      setAccountName(result.accountName);
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : "Could not resolve account name",
      );
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    onSubmit({
      name,
      bank_code: bankCode,
      account_number: accountNumber,
      account_name: accountName,
      is_default: isDefault,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="sb-name"
          className="block text-sm font-medium text-slate-700"
        >
          Display name
        </label>
        <input
          id="sb-name"
          type="text"
          required
          value={name}
          disabled={isReadOnly}
          onChange={(e) => setName(e.target.value)}
          className="form-control mt-1"
          placeholder="Primary settlement account"
        />
      </div>

      <div>
        <label
          htmlFor="sb-bank"
          className="block text-sm font-medium text-slate-700"
        >
          Bank
        </label>
        <select
          id="sb-bank"
          required
          value={bankCode}
          disabled={isReadOnly || isLoadingBanks}
          onChange={(e) => {
            setBankCode(e.target.value);
            setAccountName("");
          }}
          className="form-control mt-1"
        >
          <option value="">Select a bank</option>
          {bankCodes.map((b) => (
            <option key={b.code} value={b.code}>
              {b.name}
            </option>
          ))}
        </select>
        {isLoadingBanks && (
          <p className="mt-1 text-xs text-slate-500">Loading banks...</p>
        )}
      </div>

      <div>
        <label
          htmlFor="sb-account-number"
          className="block text-sm font-medium text-slate-700"
        >
          Account number
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="sb-account-number"
            type="text"
            inputMode="numeric"
            required
            maxLength={10}
            minLength={10}
            value={accountNumber}
            disabled={isReadOnly}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, "");
              setAccountNumber(value);
              setAccountName("");
            }}
            className="form-control flex-1"
            placeholder="0000000000"
          />
          {!isReadOnly && (
            <button
              type="button"
              onClick={handleLookup}
              disabled={
                !bankCode || accountNumber.length !== 10 || lookup.isPending
              }
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {lookup.isPending ? "Resolving..." : "Resolve"}
            </button>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="sb-account-name"
          className="block text-sm font-medium text-slate-700"
        >
          Account name
        </label>
        <input
          id="sb-account-name"
          type="text"
          required
          value={accountName}
          disabled={isReadOnly}
          onChange={(e) => setAccountName(e.target.value)}
          className="form-control mt-1"
          placeholder="Account holder name"
        />
        {selectedBank && accountNumber.length === 10 && (
          <p className="mt-1 text-xs text-slate-500">
            {selectedBank.name} • {accountNumber}
          </p>
        )}
      </div>

      {(lookupError || lookup.error) && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {lookupError ??
            (lookup.error instanceof Error
              ? lookup.error.message
              : "Account lookup failed")}
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          id="sb-is-default"
          type="checkbox"
          checked={isDefault}
          disabled={isReadOnly}
          onChange={(e) => setIsDefault(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300"
        />
        <label
          htmlFor="sb-is-default"
          className="text-sm font-medium text-slate-700"
        >
          Set as default settlement bank
        </label>
      </div>

      {!isReadOnly && (
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {isSubmitting
              ? "Saving..."
              : isEditing
                ? "Update bank"
                : "Add bank"}
          </button>
        </div>
      )}
    </form>
  );
}
