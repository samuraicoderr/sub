"use client";

import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import {
  InputField,
  InlineAlert,
  PrimaryButton,
  GhostButton,
} from "../../components/AuthUI";
import OnboardingService from "@/lib/api/services/Onboarding.Service";
import { useAuth, getOnboardingRoute } from "@/lib/api/auth/authContext";
import { Routes } from "@/lib/api/FrontendRoutes";
import {
  interpretServerError,
  isInvalidOrExpiredOnboardingTokenError,
} from "@/lib/utils";
import {
  Mail,
  UserPlus,
  RefreshCw,
  Building2,
  Shield,
  Clock,
  Calendar,
  MessageSquare,
  User,
  AtSign,
  Hash,
  ChevronRight,
  Info,
  CheckCircle2,
  X,
  Crown,
  Users,
} from "lucide-react";
import type { OrganizationInvitation } from "@/lib/api/types/organizations.types";
import type { UserType } from "@/lib/api/types/auth";
import { SmartAvatar } from "@/components/ui/SmartAvatar";

// ─── Tooltip System ───────────────────────────────────────────────

interface TooltipProps {
  children: React.ReactNode;
  content: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  delay?: number;
}

function Tooltip({
  children,
  content,
  side = "top",
  delay = 300,
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || !tooltipRef.current) return;
    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const gap = 10;

    let x = 0,
      y = 0;

    switch (side) {
      case "top":
        x = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
        y = triggerRect.top - tooltipRect.height - gap;
        break;
      case "bottom":
        x = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
        y = triggerRect.bottom + gap;
        break;
      case "left":
        x = triggerRect.left - tooltipRect.width - gap;
        y = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
        break;
      case "right":
        x = triggerRect.right + gap;
        y = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
        break;
    }

    // Viewport clamping
    const padding = 12;
    x = Math.max(
      padding,
      Math.min(x, window.innerWidth - tooltipRect.width - padding),
    );
    y = Math.max(
      padding,
      Math.min(y, window.innerHeight - tooltipRect.height - padding),
    );

    setPosition({ x, y });
  }, [side]);

  const show = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
      requestAnimationFrame(updatePosition);
    }, delay);
  }, [delay, updatePosition]);

  const hide = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsVisible(false);
  }, []);

  useEffect(() => {
    if (isVisible) {
      const handleScroll = () => updatePosition();
      const handleResize = () => updatePosition();
      window.addEventListener("scroll", handleScroll, true);
      window.addEventListener("resize", handleResize);
      return () => {
        window.removeEventListener("scroll", handleScroll, true);
        window.removeEventListener("resize", handleResize);
      };
    }
  }, [isVisible, updatePosition]);

  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="inline-flex"
      >
        {children}
      </div>
      {isVisible &&
        typeof document !== "undefined" &&
        (() => {
          const portal = document.getElementById("tooltip-portal");
          if (!portal) return null;
          return ReactDOM.createPortal(
            <div
              ref={tooltipRef}
              className="fixed z-[9999] pointer-events-none"
              style={{ left: position.x, top: position.y }}
            >
              <div className="bg-white rounded-xl border border-gray-100 shadow-xl shadow-black/5 p-0 min-w-[280px] max-w-[360px] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                {content}
              </div>
              {/* Arrow */}
              <div
                className={`absolute w-2.5 h-2.5 bg-white border-gray-100 rotate-45 ${
                  side === "top"
                    ? "bottom-[-5px] left-1/2 -translate-x-1/2 border-b border-r"
                    : side === "bottom"
                      ? "top-[-5px] left-1/2 -translate-x-1/2 border-t border-l"
                      : side === "left"
                        ? "right-[-5px] top-1/2 -translate-y-1/2 border-t border-r"
                        : "left-[-5px] top-1/2 -translate-y-1/2 border-b border-l"
                }`}
              />
            </div>,
            portal,
          );
        })()}
    </>
  );
}

// Need ReactDOM for portal
import ReactDOM from "react-dom";

// ─── Tooltip Content Components ───────────────────────────────────

function CombinedTooltip({ invite }: { invite: OrganizationInvitation }) {
  const org = invite.organization;
  const inviter = invite.invited_by;
  const role = invite.role;

  return (
    <div>
      <div className="px-4 py-3 bg-primary/5 border-b border-gray-50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <div>
            <div className="text-[13px] font-semibold text-primary-bold">
              {org.name}
            </div>
            <div className="text-[10px] text-gray-400 uppercase tracking-wider">
              Organization
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 py-3 space-y-3">
        {org.description && (
          <div className="text-[12px] text-gray-500 leading-relaxed">
            {org.description}
          </div>
        )}

        {inviter && (
          <div className="flex items-center gap-3">
            <SmartAvatar user={inviter as UserType} size={36} />
            <div>
              <div className="text-sm font-semibold text-gray-700">
                {[inviter.first_name, inviter.last_name]
                  .filter(Boolean)
                  .join(" ") || inviter.username}
              </div>
              <div className="text-[12px] text-gray-500">
                Invited by {inviter.email || inviter.username}
              </div>
            </div>
          </div>
        )}

        {role && (
          <div>
            <div className="text-[12px] font-semibold text-gray-700">
              Role: {role.name}
            </div>
            <div className="text-[11px] text-gray-500">
              {role.is_system ? "System role" : "Custom role"}
            </div>
          </div>
        )}

        {invite.message && (
          <div className="text-[12px] text-gray-600 italic">
            "{invite.message}"
          </div>
        )}

        <div className="pt-2 border-t border-gray-50">
          <div className="text-[11px] text-gray-500 flex justify-between">
            <span>Sent</span>
            <span className="font-medium">
              {new Date(invite.created_at).toLocaleDateString()}
            </span>
          </div>
          <div className="text-[11px] text-gray-500 flex justify-between mt-1">
            <span>Expires</span>
            <span
              className={`font-medium ${new Date(invite.expires_at) < new Date() ? "text-red-500" : "text-gray-600"}`}
            >
              {new Date(invite.expires_at).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Invite Card Component ────────────────────────────────────────

function InviteCard({
  invite,
  loading,
  onAccept,
  onDecline,
}: {
  invite: OrganizationInvitation;
  loading: boolean;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
}) {
  const orgName = invite.organization?.name || "Organization";
  const inviterObj = invite.invited_by ?? null;
  const inviter = (() => {
    if (inviterObj) {
      const fullName = (
        inviterObj.first_name ||
        "" ||
        inviterObj.username
      ).trim();
      if (fullName) return fullName;
      if (inviterObj.username) return inviterObj.username;
      if (inviterObj.email) return inviterObj.email;
    }
    return "Someone";
  })();
  const initials = orgName.slice(0, 2).toUpperCase();
  const isExpired = new Date(invite.expires_at) < new Date();

  return (
    <div
      className={`group relative flex items-center gap-4 p-4 rounded-2xl bg-white border transition-all duration-300 ${
        isExpired
          ? "border-gray-100 opacity-60"
          : "border-gray-100 hover:border-primary/20 hover:shadow-lg hover:shadow-primary/5"
      }`}
    >
      {/* Organization Avatar with single consolidated Tooltip */}
      <Tooltip content={<CombinedTooltip invite={invite} />} side="left">
        <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 cursor-help ring-2 ring-transparent hover:ring-primary/20 transition-all duration-200">
          <span className="text-[14px] font-bold text-primary">
            {initials}
          </span>
        </div>
      </Tooltip>

      {/* Info Column */}
      <div className="flex-1 min-w-0">
        {/* Organization name with tooltip trigger indicator */}
        <Tooltip content={<CombinedTooltip invite={invite} />} side="left">
          <div className="flex items-center gap-1.5 w-fit cursor-help">
            <span className="text-[14px] font-semibold text-primary-bold truncate hover:text-primary transition-colors">
              {orgName}
            </span>
            <Info className="w-3 h-3 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </Tooltip>

        {/* Meta row */}
        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
          {/* Inviter with tooltip */}
          {inviterObj && (
            <div className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-gray-600 transition-colors">
              <SmartAvatar
                user={inviterObj as UserType}
                size={16}
                className="w-3 h-3"
              />
              <span>
                Join{" "}
                <span className="text-gray-500 font-medium">{inviter}</span>
              </span>
            </div>
          )}

          {/* Role with tooltip */}
          <div className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-primary transition-colors">
            <Shield className="w-3 h-3" />
            <span className="font-medium">{invite.role_name}</span>
          </div>

          {/* Status indicator */}
          {/* <div
            className={`flex items-center gap-1 text-[11px] font-medium ${
              invite.status === "pending"
                ? "text-amber-500"
                : invite.status === "accepted"
                ? "text-emerald-500"
                : "text-gray-400"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                invite.status === "pending"
                  ? "bg-amber-400 animate-pulse"
                  : invite.status === "accepted"
                  ? "bg-emerald-400"
                  : "bg-gray-300"
              }`}
            />
            {invite.status.charAt(0).toUpperCase() + invite.status.slice(1)}
          </div> */}

          {/* Meta info tooltip trigger */}
          {/* <div className="flex items-center gap-1 text-[11px] text-gray-300 hover:text-primary transition-colors">
            <Clock className="w-3 h-3" />
            <span>Details</span>
          </div> */}
        </div>

        {/* Expiry warning */}
        {isExpired && (
          <div className="flex items-center gap-1 mt-1.5 text-[11px] text-red-400">
            <X className="w-3 h-3" />
            <span>This invitation has expired</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={() => onDecline(invite.id)}
          disabled={loading || isExpired}
          className="px-4 py-2.5 rounded-xl text-[12px] font-medium text-gray-400 hover:text-red-500 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all duration-200 disabled:opacity-30"
        >
          Decline
        </button>
        <button
          onClick={() => onAccept(invite.id)}
          disabled={loading || isExpired}
          className="px-5 py-2.5 rounded-xl bg-primary text-white text-[12px] font-medium shadow-sm hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98] disabled:opacity-30 transition-all duration-300"
        >
          {loading ? (
            <span className="flex items-center gap-1.5">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Processing...
            </span>
          ) : (
            "Accept"
          )}
        </button>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────

export default function OrganizationOnboardingPage() {
  const router = useRouter();
  const {
    onboardingToken,
    partialUser,
    updatePartialUser,
    exchangeOnboardingTokenForAuth,
    setOnboardingToken,
  } = useAuth();

  const token = useMemo(
    () => onboardingToken || partialUser?.onboarding_token || "",
    [onboardingToken, partialUser?.onboarding_token],
  );

  const [activeTab, setActiveTab] = useState<"create" | "accept">("create");
  const [orgName, setOrgName] = useState("");
  const [invites, setInvites] = useState<OrganizationInvitation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectExpiredOnboarding = () => {
    setOnboardingToken(null);
    router.replace(Routes.auth.login);
  };

  useEffect(() => {
    if (!token) {
      router.replace(Routes.auth.login);
      return;
    }

    const fetchData = async () => {
      try {
        const userData = await OnboardingService.getUserData(token);
        updatePartialUser({
          email: userData.email,
          first_name: userData.first_name,
          last_name: userData.last_name,
          username: userData.username,
          profile_picture: userData.profile_picture,
          onboarding_status: userData.onboarding_status,
          onboarding_flow: userData.onboarding_flow,
        });

        const invitesRes =
          await OnboardingService.fetchOrganizationInvites(token);
        const pending = invitesRes.organization_invites || [];
        setInvites(pending);
        if (pending.length > 0) setActiveTab("accept");
      } catch (err) {
        if (isInvalidOrExpiredOnboardingTokenError(err)) {
          redirectExpiredOnboarding();
          return;
        }
        const msgs = interpretServerError(err || {});
        if (msgs.some((m) => m.toLowerCase().includes("onboarding_already_completed"))) {
          try {
            await exchangeOnboardingTokenForAuth(token);
            router.replace(Routes.dashboard);
            return;
          } catch (e) {
            // fall through to show error
          }
        }
      }
    };

    fetchData();
  }, [token, router, updatePartialUser, setOnboardingToken]);

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      router.replace(Routes.auth.login);
      return;
    }

    if (!orgName.trim()) {
      setError("Please provide an organization name.");
      return;
    }

    setLoading(true);
    try {
      const res = await OnboardingService.createOrganization(
        token,
        orgName.trim(),
      );
      updatePartialUser({ onboarding_status: res.onboarding_status });

      if (res.onboarding_status === "completed") {
        await exchangeOnboardingTokenForAuth(token);
        router.replace(Routes.dashboard);
      } else if (res.onboarding_status) {
        router.replace(getOnboardingRoute(res.onboarding_status));
      }
    } catch (err) {
      if (isInvalidOrExpiredOnboardingTokenError(err)) {
        redirectExpiredOnboarding();
        return;
      }
      const msgs = interpretServerError(err || {});
      if (msgs.some((m) => m.toLowerCase().includes("onboarding_already_completed"))) {
        try {
          await exchangeOnboardingTokenForAuth(token);
          router.replace(Routes.dashboard);
          return;
        } catch (e) {
          // continue to show original error
        }
      }
      setError(msgs[0] || "Could not create organization. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleInviteAction = async (
    inviteId: string,
    action: "accept" | "decline",
  ) => {
    setLoading(true);
    setError(null);
    try {
      const res = await OnboardingService.acceptOrRejectOrganizationInvite(
        token,
        inviteId,
        action,
      );
      if (res?.onboarding_status)
        updatePartialUser({ onboarding_status: res.onboarding_status });

      const invitesRes =
        await OnboardingService.fetchOrganizationInvites(token);
      const pending = invitesRes.organization_invites || [];
      setInvites(pending);

      if (res?.onboarding_status === "completed") {
        await exchangeOnboardingTokenForAuth(token);
        router.replace(Routes.dashboard);
      } else if (res?.onboarding_status) {
        router.replace(getOnboardingRoute(res.onboarding_status));
      }
    } catch (err) {
      if (isInvalidOrExpiredOnboardingTokenError(err)) {
        redirectExpiredOnboarding();
        return;
      }
      const msgs = interpretServerError(err || {});
      if (msgs.some((m) => m.toLowerCase().includes("onboarding_already_completed"))) {
        try {
          await exchangeOnboardingTokenForAuth(token);
          router.replace(Routes.dashboard);
          return;
        } catch (e) {
          // continue to show original error
        }
      }
      setError(msgs[0] || "Could not process invite. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Tooltip Portal Mount Point */}
      <div id="tooltip-portal" />

      {error && <InlineAlert message={error} />}

      {/* ─── Tab Bar ─── */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="-mb-px flex gap-8" aria-label="Tabs">
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className={[
              "whitespace-nowrap border-b-2 pb-3 pt-2 text-sm font-medium transition-colors duration-200",
              activeTab === "create"
                ? "border-primary text-primary"
                : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700",
            ].join(" ")}
          >
            <span className="flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Create organization
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("accept")}
            className={[
              "whitespace-nowrap border-b-2 pb-3 pt-2 text-sm font-medium transition-colors duration-200",
              activeTab === "accept"
                ? "border-primary text-primary"
                : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700",
            ].join(" ")}
          >
            <span className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Accept invitations
              {invites.length > 0 && (
                <span
                  className={[
                    "ml-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                    activeTab === "accept"
                      ? "bg-primary text-white"
                      : "bg-gray-100 text-gray-600",
                  ].join(" ")}
                >
                  {invites.length}
                </span>
              )}
            </span>
          </button>
        </nav>
      </div>

      {activeTab === "create" && (
        <form onSubmit={submitCreate} className="space-y-4 max-w-md" noValidate>
          <InputField
            label="Organization name"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="Acme Corp"
            disabled={loading}
          />
          <PrimaryButton
            label="Create"
            type="submit"
            loading={loading}
            disabled={loading}
          />
        </form>
      )}

      {activeTab === "accept" && (
        <div className="space-y-3">
          {invites.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
                <Mail className="w-6 h-6 text-gray-300" />
              </div>
              <h3 className="text-[15px] font-semibold text-primary-bold mb-1">
                No pending invitations
              </h3>
              <p className="text-[13px] text-gray-400 max-w-[260px] leading-relaxed">
                Check back later or create your own organization to get started
              </p>
            </div>
          )}

          {invites.map((inv) => (
            <InviteCard
              key={inv.id}
              invite={inv}
              loading={loading}
              onAccept={(id) => handleInviteAction(id, "accept")}
              onDecline={(id) => handleInviteAction(id, "decline")}
            />
          ))}
        </div>
      )}
    </div>
  );
}
