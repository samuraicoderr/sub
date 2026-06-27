'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronRight,
  Users,
  Mail,
  KeyRound,
  History,
  type LucideIcon,
} from 'lucide-react';
import FrontendRoutes from "@/lib/api/FrontendRoutes";
import type { ReactNode } from 'react';

// ── Route items ─────────────────────────────────────────────

type QuickActionItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const items: QuickActionItem[] = [
  {
    href: FrontendRoutes.dashboardRoutes.teams,
    label: 'Teams',
    icon: Users,
  },
  {
    href: FrontendRoutes.dashboardRoutes.invitations,
    label: 'Invitations',
    icon: Mail,
  },
  {
    href: FrontendRoutes.dashboardRoutes.roles,
    label: 'Roles & Permissions',
    icon: KeyRound,
  },
  {
    href: FrontendRoutes.dashboardRoutes.auditLogs,
    label: 'Activities',
    icon: History,
  },
];

// ── Helpers ─────────────────────────────────────────────────

function normalize(path: string) {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

function isActive(pathname: string, href: string) {
  const current = normalize(pathname);
  const target = normalize(href);
  return current === target || current.startsWith(`${target}/`);
}

// ── Component ───────────────────────────────────────────────

export default function SettingsQuickActions({ children }: { children?: ReactNode }) {
  const pathname = usePathname();

  const base =
    'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-[13px] font-medium transition-all duration-300';

  const inactive =
    'bg-white border-gray-100 text-primary-bold hover:border-primary/30 hover:shadow-sm hover:text-primary';

  const active =
    'bg-gray-100 border-gray-200 text-gray-400 cursor-default pointer-events-none';

  return (
    <div className="flex items-center gap-3 mb-4">
      {items.map(({ href, label, icon: Icon }) => {
        const current = isActive(pathname, href);

        if (current) {
          return (
            <div
              key={href}
              aria-current="page"
              className={`${base} ${active}`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden md:inline-flex">{label}</span>
              <ChevronRight className="w-3 h-3 text-gray-300 hidden md:inline-flex" />
            </div>
          );
        }

        return (
          <Link key={href} href={href} className={`${base} ${inactive}`}>
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden md:inline-flex">{label}</span>
            <ChevronRight className="w-3 h-3 text-gray-300 hidden md:inline-flex" />
          </Link>
        );
      })}

      {children}
    </div>
  );
}