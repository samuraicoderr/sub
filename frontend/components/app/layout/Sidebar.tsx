"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ChevronDown,
  Check,
  LogOut,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import appConfig from "@/lib/appconfig";
import { useRequiredAuth } from "@/lib/api/auth/authContext";
import { FrontendRoutes } from "@/lib/api/FrontendRoutes";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import { cn } from "@/lib/utils";
import { SmartAvatar } from "@/components/ui/SmartAvatar";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  permission?: "payments" | "members" | "settings";
};

type SidebarProps = {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  navItems: NavItem[];
};

export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  navItems,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useRequiredAuth();
  const {
    activeOrganization,
    activeOrganizationId,
    organizations,
    memberships,
    roleType,
    isLoading: organizationLoading,
    canManageMembers,
    canManagePayments,
    canManageSettings,
    setActiveOrganization,
  } = useOrganization();

  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [workspaceSwitchError, setWorkspaceSwitchError] = useState<
    string | null
  >(null);

  const userName =
    user?.username ||
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
    "Operator";

  const roleLabel = roleType ? roleType.replace("_", " ") : "No role";

  const organizationName =
    activeOrganization?.name ??
    (organizationLoading ? "Loading workspace" : "No workspace selected");

  const visibleNavItems = navItems.filter((item) => {
    if (item.permission === "payments") return canManagePayments;
    if (item.permission === "members") return canManageMembers;
    if (item.permission === "settings") return canManageSettings;
    return true;
  });

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-50 flex h-full w-[292px] flex-col border-r border-[#e5e7eb] bg-white transition-transform duration-300 lg:relative lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full",
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-5">
        <Link
          href="/dashboard"
          className="flex items-center gap-3"
          onClick={() => setSidebarOpen(false)}
        >
          <Image
            src={appConfig.logos.hue}
            alt={appConfig.appName}
            width={40}
            height={40}
            className="h-10 w-10"
            priority
          />
          <span className="cook-font text-[25px] leading-none">Sub</span>
        </Link>
        <button
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="rounded-full p-2 text-[#6b6b6b] hover:bg-[#f9fafb] lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* User + Workspace */}
      <div className="relative mx-4 border border-[#e5e7eb] bg-[#f9fafb] p-4">
        <div className="flex items-center gap-3">
          <SmartAvatar useSignedInUser size={40} charsToUseFromName={2} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-primary-bold">
              {userName}
            </p>
            <p className="capitalize text-xs text-[#6b6b6b]">{roleLabel}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setWorkspaceMenuOpen((open) => !open)}
          className="mt-4 flex min-h-10 w-full items-center justify-between gap-2 border border-[#e5e7eb] bg-white px-3 text-left text-xs text-[#6b6b6b] transition hover:bg-[#f9fafb]"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Building2 size={15} className="shrink-0 text-primary" />
            <span className="truncate">{organizationName}</span>
          </span>
          <ChevronDown
            size={15}
            className={cn(
              "shrink-0 transition duration-300",
              workspaceMenuOpen && "rotate-180",
            )}
          />
        </button>

        {workspaceMenuOpen && (
          <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 border border-[#e5e7eb] bg-white p-2 shadow-sm">
            {memberships.map((membership) => {
              const selected = membership.organization === activeOrganizationId;
              return (
                <button
                  key={membership.id}
                  onClick={async () => {
                    try {
                      setWorkspaceSwitchError(null);
                      await setActiveOrganization(membership.organization);
                      setWorkspaceMenuOpen(false);
                      setSidebarOpen(false);
                    } catch (error) {
                      setWorkspaceSwitchError(
                        error instanceof Error
                          ? error.message
                          : "Could not switch workspace.",
                      );
                    }
                  }}
                  className={cn(
                    "flex w-full items-center justify-between px-3 py-2 text-sm transition",
                    selected ? "bg-primary text-white" : "hover:bg-[#f9fafb]",
                  )}
                >
                  <span>
                    {organizations.find(
                      (org) => org.id === membership.organization,
                    )?.name ?? membership.organization}
                  </span>
                  {selected && <Check size={16} />}
                </button>
              );
            })}

            {workspaceSwitchError && (
              <p className="border-t border-[#e5e7eb] px-3 py-2 text-xs text-red-600">
                {workspaceSwitchError}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 text-sm font-medium transition",
                active
                  ? "bg-primary text-white"
                  : "text-[#6b6b6b] hover:bg-[#f9fafb] hover:text-primary-bold",
              )}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-[#e5e7eb] p-4">
        <Link
          href="/dashboard/customers/new"
          onClick={() => setSidebarOpen(false)}
          className="mb-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white"
        >
          <Users size={16} />
          Add customer
        </Link>
        <button
          onClick={async () => {
            await logout();
            router.push(FrontendRoutes.auth.login);
          }}
          className="flex h-11 w-full items-center justify-center gap-2 border border-[#e5e7eb] bg-white px-4 text-sm font-semibold text-[#6b6b6b] hover:bg-[#f9fafb]"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
