"use client";

import { useState } from "react";
import { Copy, KeyRound, X } from "lucide-react";

interface KeyRevealModalProps {
  isOpen: boolean;
  rawKey: string;
  title?: string;
  onClose: () => void;
}

export function KeyRevealModal({
  isOpen,
  rawKey,
  title = "API Key Created",
  onClose,
}: KeyRevealModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may fail in insecure contexts
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          This key will not be shown again. Store it securely.
        </p>
        <div className="mt-4 flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <KeyRound size={18} className="shrink-0 text-slate-400" />
          <code className="flex-1 truncate text-sm font-mono text-slate-900">
            {rawKey}
          </code>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#7e91a2] py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[#6f8292] active:scale-[0.98]"
        >
          <Copy size={16} />
          {copied ? "Copied!" : "Copy key"}
        </button>
      </div>
    </div>
  );
}
