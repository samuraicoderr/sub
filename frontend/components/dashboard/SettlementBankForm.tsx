"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Loader2,
  Search,
  AlertCircle,
  RotateCcw,
  X,
  Building2,
} from "lucide-react";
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

  const {
    data: bankCodes = [],
    isLoading: isLoadingBanks,
    error: banksError,
    refetch: refetchBanks,
  } = useBankCodes(organizationId);
  const lookup = useBankAccountLookup();

  const selectedBank = useMemo(
    () => bankCodes.find((b) => b.code === bankCode),
    [bankCodes, bankCode],
  );

  // Debounced auto-lookup when account number is complete.
  useEffect(() => {
    if (isReadOnly || !bankCode || accountNumber.length !== 10) return;
    const timer = setTimeout(() => {
      runLookup();
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountNumber, bankCode, isReadOnly]);

  async function runLookup() {
    if (!bankCode || accountNumber.length !== 10) return;
    setLookupError(null);
    setAccountName("");
    try {
      const result = await lookup.mutateAsync({
        accountNumber,
        bankCode,
        organizationId,
      });
      setAccountName(result.accountName);
    } catch (err) {
      setAccountName("");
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

  const canSubmit =
    name.trim() &&
    bankCode &&
    accountNumber.length === 10 &&
    accountName.trim() &&
    !isSubmitting &&
    !lookup.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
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

      <BankSelector
        bankCodes={bankCodes}
        selectedCode={bankCode}
        onSelect={(code) => {
          setBankCode(code);
          setAccountName("");
          setLookupError(null);
        }}
        isLoading={isLoadingBanks}
        error={banksError}
        onRetry={refetchBanks}
        disabled={isReadOnly}
      />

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
              if (value !== accountNumber) {
                setAccountName("");
                setLookupError(null);
              }
            }}
            className="form-control flex-1"
            placeholder="0000000000"
          />
          {!isReadOnly && (
            <button
              type="button"
              onClick={runLookup}
              disabled={
                !bankCode || accountNumber.length !== 10 || lookup.isPending
              }
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {lookup.isPending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Building2 size={16} />
              )}
              {lookup.isPending ? "Resolving" : "Resolve"}
            </button>
          )}
        </div>
        {selectedBank &&
          accountNumber.length > 0 &&
          accountNumber.length < 10 && (
            <p className="mt-1.5 text-xs text-slate-500">
              Enter all 10 digits to resolve the account name with{" "}
              {selectedBank.name}.
            </p>
          )}
      </div>

      <div>
        <label
          htmlFor="sb-account-name"
          className="block text-sm font-medium text-slate-700"
        >
          Account name
        </label>
        <div className="relative mt-1">
          <input
            id="sb-account-name"
            type="text"
            required
            value={accountName}
            disabled={isReadOnly || lookup.isPending}
            onChange={(e) => setAccountName(e.target.value)}
            className={`form-control w-full ${
              accountName && !lookup.isPending
                ? "border-emerald-300 pr-10 focus:border-emerald-400 focus:shadow-[0_0_0_3px_rgba(16,185,129,0.16)]"
                : ""
            }`}
            placeholder={
              lookup.isPending
                ? "Resolving account name..."
                : "Account holder name"
            }
          />
          {accountName && !lookup.isPending && (
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600">
              <Check size={18} />
            </span>
          )}
        </div>
        {selectedBank && accountNumber.length === 10 && accountName && (
          <p className="mt-1.5 text-xs text-emerald-600">
            Account verified with {selectedBank.name}.
          </p>
        )}
      </div>

      {(lookupError || lookup.error) && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>
            {lookupError ??
              (lookup.error instanceof Error
                ? lookup.error.message
                : "Account lookup failed")}
          </span>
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
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 size={16} className="animate-spin" />}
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

// -----------------------------------------------------------------------------
// Searchable bank selector
// -----------------------------------------------------------------------------

interface BankSelectorProps {
  bankCodes: { code: string; name: string; logo?: string }[];
  selectedCode: string;
  onSelect: (code: string) => void;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  disabled?: boolean;
}

function BankSelector({
  bankCodes,
  selectedCode,
  onSelect,
  isLoading,
  error,
  onRetry,
  disabled,
}: BankSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedBank = useMemo(
    () => bankCodes.find((b) => b.code === selectedCode),
    [bankCodes, selectedCode],
  );

  const filteredBanks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bankCodes;
    return bankCodes.filter(
      (b) =>
        b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q),
    );
  }, [bankCodes, query]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSelect(code: string) {
    onSelect(code);
    setIsOpen(false);
  }

  function handleClear(event: React.MouseEvent) {
    event.stopPropagation();
    onSelect("");
    setQuery("");
  }

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor="sb-bank-trigger"
        className="block text-sm font-medium text-slate-700"
      >
        Bank
      </label>
      <button
        id="sb-bank-trigger"
        type="button"
        disabled={disabled || isLoading}
        onClick={() => {
          setQuery("");
          setIsOpen((prev) => !prev);
        }}
        className="form-control mt-1 flex items-center justify-between gap-2 text-left disabled:opacity-60"
      >
        <span className="flex items-center gap-2 truncate">
          {selectedBank?.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selectedBank.logo}
              alt=""
              className="h-5 w-5 shrink-0 rounded object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : selectedBank ? (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-[10px] font-bold text-slate-500">
              {selectedBank.name.slice(0, 1).toUpperCase()}
            </span>
          ) : null}
          <span className={selectedBank ? "text-slate-900" : "text-slate-400"}>
            {selectedBank ? selectedBank.name : "Select a bank"}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {selectedBank && !disabled && (
            <span
              onClick={handleClear}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X size={14} />
            </span>
          )}
          {isLoading ? (
            <Loader2 size={16} className="animate-spin text-slate-400" />
          ) : (
            <ChevronDown
              size={16}
              className={`shrink-0 text-slate-400 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          )}
        </span>
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 p-2">
            <div className="flex items-center gap-2 rounded-md bg-slate-50 px-2 py-1.5">
              <Search size={16} className="text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search banks..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-1">
            {error ? (
              <div className="px-3 py-4 text-center">
                <p className="text-sm text-red-600">Could not load banks.</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw size={14} />
                  Retry
                </button>
              </div>
            ) : filteredBanks.length === 0 ? (
              <div className="px-3 py-4 text-center text-sm text-slate-500">
                {query ? "No banks match your search." : "No banks available."}
              </div>
            ) : (
              filteredBanks.map((bank) => (
                <button
                  key={bank.code}
                  type="button"
                  onClick={() => handleSelect(bank.code)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-slate-50 ${
                    bank.code === selectedCode ? "bg-slate-50 font-medium" : ""
                  }`}
                >
                  {bank.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={bank.logo}
                      alt=""
                      className="h-6 w-6 shrink-0 rounded object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 text-xs font-bold text-slate-500">
                      {bank.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="flex-1 truncate">{bank.name}</span>
                  <span className="text-xs text-slate-400">{bank.code}</span>
                  {bank.code === selectedCode && (
                    <Check size={16} className="text-emerald-600" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
