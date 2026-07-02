"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardList,
  CreditCard,
  HandCoins,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  Users,
  ChevronDown,
  Trophy,
} from "lucide-react";
import { ProtectedRoute } from "@/lib/api/auth/authContext";
import { FrontendRoutes } from "@/lib/api/FrontendRoutes";
import Sidebar from "@/components/app/layout/Sidebar";
import appConfig from "@/lib/appconfig";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Projects", href: "/projects", icon: BookOpen },
  { label: "Chapters", href: "/chapters", icon: ClipboardList },
  { label: "Daily Logs", href: "/logs", icon: CalendarDays },
  { label: "Payments", href: "/payments", icon: CreditCard, permission: "payments" },
  { label: "Payouts", href: "/payouts/queue", icon: HandCoins, permission: "payments" },
  { label: "Reports", href: "/reports/productivity", icon: BarChart3 },
  { label: "Leaderboard", href: "/team", icon: Trophy, permission: "members" },
  { label: "Team", href: FrontendRoutes.dashboardRoutes.teams, icon: Users, permission: "members" },
  { label: "Settings", href: "/settings", icon: Settings, permission: "settings" },
];

const pageTitles: Array<[string, string]> = [
  ["/projects", "Projects"],
  ["/chapters", "Chapters"],
  ["/logs/new", "New daily log"],
  ["/logs", "Daily logs"],
  ["/payments", "Payments"],
  ["/payouts/queue", "Payout queue"],
  ["/payouts/batches", "Payout batches"],
  ["/reports/productivity", "Productivity report"],
  ["/reports/financial", "Financial report"],
  ["/team", "Leaderboard"],
  [FrontendRoutes.dashboardRoutes.teams, "Team"],
  ["/settings", "Settings"],
  ["/dashboard", "Dashboard"],
];

function getTitle(pathname: string) {
  return (
    pageTitles.find(
      ([path]) => pathname === path || pathname.startsWith(`${path}/`)
    )?.[1] ?? "Workspace"
  );
}

function OperationsChrome({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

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
        navItems={navItems}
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
                Operations workspace
              </p>
              <h1 className="truncate text-base font-semibold text-primary-bold md:text-lg">
                {getTitle(pathname)}
              </h1>
            </div>
          </div>

          <div className="hidden min-w-0 items-center gap-3 md:flex">
            <div className="flex h-10 w-[280px] items-center gap-2 border border-[#e5e7eb] bg-white px-3 text-sm text-[#9ca3af]">
              <Search size={16} />
              <span className="truncate">
                Search projects, chapters, people
              </span>
            </div>
            <button className="flex h-10 items-center gap-2 border border-[#e5e7eb] bg-white px-3 text-sm font-medium text-[#6b6b6b] transition hover:bg-[#f9fafb]">
              This week
              <ChevronDown size={16} />
            </button>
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

export default function OperationsShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute
      fallback={
        <div className="flex min-h-screen min-h-screen items-center justify-center bg-[#f9fafb] text-sm text-[#6b6b6b]">
          {/* make the loader image animate fade and unfade  */}
          <div className="flex animate-pulse items-center gap-2 px-4 py-2">
            <img src={appConfig.logos.hue} className="m-auto h-12 w-12 " />
          </div>
        </div>
      }
    >
      <OperationsChrome>{children}</OperationsChrome>
    </ProtectedRoute>
  );
}