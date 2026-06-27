"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Mail,
  UserPlus,
  Link as LinkIcon,
  AlertCircle,
  Crown,
} from "lucide-react";

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  teamName: string;
  onSendInvites: (emails: string[]) => Promise<void>;
  onCopyLink: () => Promise<void>;
}

type InviteMethod = "manual" | "microsoft" | "google" | "slack";

interface EmailChip {
  id: string;
  email: string;
  isValid: boolean;
}

const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const generateId = (): string =>
  `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export const InviteModal: React.FC<InviteModalProps> = ({
  isOpen,
  onClose,
  teamName,
  onSendInvites,
  onCopyLink,
}) => {
  const [activeTab, setActiveTab] = useState<InviteMethod>("manual");
  const [emails, setEmails] = useState<EmailChip[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setEmails([]);
      setInputValue("");
      setError(null);
      setCopied(false);
      setActiveTab("manual");
    }
  }, [isOpen]);

  const addEmail = useCallback(
    (email: string) => {
      const trimmed = email.trim();
      if (!trimmed) return;

      if (emails.some((e) => e.email.toLowerCase() === trimmed.toLowerCase())) {
        setError("This email has already been added");
        return;
      }

      const newChip: EmailChip = {
        id: generateId(),
        email: trimmed,
        isValid: isValidEmail(trimmed),
      };

      setEmails((prev) => [...prev, newChip]);
      setInputValue("");
      setError(null);
    },
    [emails]
  );

  const removeEmail = useCallback((id: string) => {
    setEmails((prev) => prev.filter((e) => e.id !== id));
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" || e.key === "," || e.key === " ") {
        e.preventDefault();
        if (inputValue.trim()) addEmail(inputValue);
      } else if (e.key === "Backspace" && !inputValue && emails.length > 0) {
        removeEmail(emails[emails.length - 1].id);
      }
    },
    [inputValue, emails, addEmail, removeEmail]
  );

  const handleSendInvites = async () => {
    const validEmails = emails.filter((e) => e.isValid).map((e) => e.email);

    if (validEmails.length === 0) {
      setError("Please add at least one valid email address");
      return;
    }

    setIsLoading(true);
    try {
      await onSendInvites(validEmails);
      onClose();
    } catch {
      setError("Failed to send invitations. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await onCopyLink();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Failed to copy link");
    }
  };

  if (!isOpen) return null;

  const validCount = emails.filter((e) => e.isValid).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        ref={modalRef}
        className="relative w-full max-w-[520px] bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200">
          <h2 className="text-[18px] font-medium text-primary-bold">
            Invite to {teamName}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-primary/10 transition-all duration-300"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 border-b border-gray-200">
          <div className="flex gap-6 text-[14px]">
            {["manual", "microsoft", "google", "slack"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as InviteMethod)}
                className={`py-3 border-b-2 transition-all duration-300 ${
                  activeTab === tab
                    ? "border-primary text-primary"
                    : "border-transparent text-[#6b6b6b] hover:text-primary-bold"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-5">
          {activeTab === "manual" ? (
            <>
              <div>
                <label className="block text-[13px] text-primary mb-2">
                  Invite by email
                </label>

                <div
                  className="flex flex-wrap gap-2 border-0 border-b border-gray-300 focus-within:border-primary transition-all duration-300 py-2"
                  onClick={() => inputRef.current?.focus()}
                >
                  {emails.map((chip) => (
                    <div
                      key={chip.id}
                      className={`flex items-center gap-1 px-3 py-1 rounded-full text-[13px] ${
                        chip.isValid
                          ? "bg-gray-100 text-primary-bold"
                          : "bg-red-100 text-red-600"
                      }`}
                    >
                      {chip.email}
                      <button onClick={() => removeEmail(chip.id)}>
                        <X size={14} />
                      </button>
                    </div>
                  ))}

                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={() =>
                      inputValue.trim() && addEmail(inputValue)
                    }
                    placeholder="Enter email addresses"
                    className="flex-1 bg-transparent outline-none text-[16px] h-11"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 mt-2 text-sm text-red-600">
                    <AlertCircle size={16} />
                    {error}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4">
                <button
                  onClick={handleSendInvites}
                  disabled={isLoading || validCount === 0}
                  className={`h-[48px] px-6 rounded-full text-[15px] font-medium text-white shadow-sm transition-all duration-300 ${
                    isLoading || validCount === 0
                      ? "bg-primary/60 cursor-not-allowed"
                      : "bg-primary hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98]"
                  }`}
                >
                  {isLoading
                    ? "Sending..."
                    : `Send ${
                        validCount || ""
                      } invitation${validCount !== 1 ? "s" : ""}`}
                </button>

                <button
                  onClick={handleCopyLink}
                  className="h-[44px] px-4 rounded-lg border border-gray-200 bg-white text-[14px] flex items-center gap-2 hover:bg-gray-50 transition-all duration-300"
                >
                  <LinkIcon size={18} />
                  {copied ? "Copied!" : "Copy invite link"}
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-10 text-[#6b6b6b]">
              <Mail size={28} className="mx-auto mb-3 text-primary" />
              Connect your {activeTab} account to invite teammates.
              <div className="mt-5">
                <button className="h-[48px] px-6 rounded-full bg-primary text-white text-[15px] font-medium shadow-sm hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] transition-all duration-300">
                  Continue with {activeTab}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-[#f9fafb] text-sm text-[#6b6b6b] flex items-center gap-3">
          <Crown size={16} className="text-primary" />
          <span>
            <button className="text-primary hover:underline font-medium">
              Upgrade
            </button>{" "}
            to invite Guests and collaborate securely.
          </span>
        </div>
      </div>
    </div>
  );
};

export default InviteModal;