"use client";

import React, { useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Bell,
  Building,
  CreditCard,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Menu,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  User,
  Users,
  Webhook,
  Zap,
} from "lucide-react";
import { ProtectedRoute } from "@/lib/api/auth/authContext";
import { FrontendRoutes } from "@/lib/api/FrontendRoutes";
import { useOrganization } from "@/lib/api/contexts/OrganizationContext";
import Sidebar from "@/components/app/layout/Sidebar";
import NotificationBell from "@/components/app/fragments/NotificationBell";
import EmptyOrgShell from "@/components/app/layout/EmptyOrgShell";
import appConfig from "@/lib/appconfig";

export const dashboardNavItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    account: false,
  },
  {
    label: "Customers",
    href: "/dashboard/customers",
    icon: Users,
    account: false,
  },
  { label: "Plans", href: "/dashboard/plans", icon: Zap, account: false },
  {
    label: "Subscriptions",
    href: "/dashboard/subscriptions",
    icon: RotateCcw,
    account: false,
  },
  {
    label: "Invoices",
    href: "/dashboard/invoices",
    icon: Receipt,
    account: false,
  },
  {
    label: "Payments",
    href: "/dashboard/payments",
    icon: CreditCard,
    permission: "payments" as const,
    account: false,
  },
  {
    label: "Dunning",
    href: "/dashboard/dunning",
    icon: Bell,
    permission: "payments" as const,
    account: false,
  },
  {
    label: "Webhooks",
    href: "/dashboard/webhooks",
    icon: Webhook,
    permission: "settings" as const,
    account: false,
  },
  {
    label: "API Keys",
    href: "/dashboard/api-keys",
    icon: KeyRound,
    permission: "settings" as const,
    account: false,
  },
  {
    label: "Organization",
    href: "/dashboard/organization",
    icon: Building,
    permission: "settings" as const,
    account: false,
  },
  {
    label: "Settlement Banks",
    href: "/dashboard/settlement-banks",
    icon: Landmark,
    permission: "settings" as const,
    account: false,
  },
  {
    label: "Team",
    href: FrontendRoutes.dashboardRoutes.teams,
    icon: Users,
    permission: "members" as const,
    account: false,
  },
  {
    label: "Notifications",
    href: FrontendRoutes.dashboardRoutes.notifications,
    icon: Bell,
    account: true,
  },
  {
    label: "Profile",
    href: FrontendRoutes.dashboardRoutes.profile,
    icon: User,
    account: true,
  },
  {
    label: "Settings",
    href: FrontendRoutes.dashboardRoutes.settings,
    icon: Settings,
    account: true,
  },
];

const pageTitles: Array<[string, string]> = [
  ["/dashboard/customers", "Customers"],
  ["/dashboard/plans", "Plans"],
  ["/dashboard/subscriptions", "Subscriptions"],
  ["/dashboard/invoices", "Invoices"],
  ["/dashboard/payments", "Payments"],
  ["/dashboard/dunning", "Dunning"],
  ["/dashboard/webhooks", "Webhooks"],
  ["/dashboard/api-keys", "API Keys"],
  ["/dashboard/team", "Team"],
  ["/dashboard/settings", "Settings"],
  ["/dashboard/organization", "Organization"],
  ["/dashboard/settlement-banks", "Settlement Banks"],
  ["/dashboard/profile", "Profile"],
  ["/dashboard/notifications", "Notifications"],
  ["/dashboard", "Dashboard"],
];

function getTitle(pathname: string) {
  return (
    pageTitles.find(
      ([path]) => pathname === path || pathname.startsWith(`${path}/`),
    )?.[1] ?? "Workspace"
  );
}

function DashboardChrome({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { isOrgless, refresh } = useOrganization();

  // Without an organization, show the onboarding shell. It renders the
  // create/join-org experience on /dashboard and the actual page content
  // (Profile, Settings, Notifications) on account routes so the UI still
  // changes when navigating.
  if (isOrgless) {
    return (
      <EmptyOrgShell onOrganizationCreated={refresh}>{children}</EmptyOrgShell>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f9fafb] font-sans text-primary-bold">
      {sidebarOpen && (
        <button
          aria-label="Close navigation overlay"
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        navItems={dashboardNavItems}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 flex-shrink-0 items-center justify-between gap-3 border-b border-[#e5e7eb] bg-white/90 px-4 backdrop-blur md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
              className="rounded-full p-2 text-[#6b6b6b] transition hover:bg-[#f9fafb] lg:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#9ca3af]">
                {appConfig.appName} workspace
              </p>
              <h1 className="truncate text-base font-semibold text-primary-bold md:text-lg">
                {getTitle(pathname)}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden h-10 w-[280px] items-center gap-2 border border-[#e5e7eb] bg-white px-3 text-sm text-[#9ca3af] md:flex">
              <Search size={16} />
              <span className="truncate">
                Search customers, subscriptions, invoices
              </span>
            </div>
            <NotificationBell />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto scrollbar-hide">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f9fafb] text-sm text-[#6b6b6b]">
          <div className="flex animate-pulse items-center gap-2 px-4 py-2">
            <Image
              src={appConfig.logos.hue}
              alt=""
              width={48}
              height={48}
              className="m-auto h-12 w-12"
            />
          </div>
        </div>
      }
    >
      <DashboardChrome>{children}</DashboardChrome>
    </ProtectedRoute>
  );
}
