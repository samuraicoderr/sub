"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/lib/api/auth/authContext";
import { organizationService } from "@/lib/api/services/OrganizationService";
import type {
  Organization,
  OrganizationMembership,
  OrganizationRoleType,
} from "@/lib/api/types/organizations.types";

const STORAGE_KEY = "sub.activeOrganizationId";
const CHANNEL_NAME = "sub.organization";

type OrganizationContextValue = {
  organizations: Organization[];
  memberships: OrganizationMembership[];
  activeOrganization: Organization | null;
  activeMembership: OrganizationMembership | null;
  activeOrganizationId: string | null;
  roleType: OrganizationRoleType | null;
  isLoading: boolean;
  error: string | null;
  isOwner: boolean;
  isAdmin: boolean;
  canManageMembers: boolean;
  canManageSettings: boolean;
  canManagePayments: boolean;
  /** True when the user has no organization memberships at all. */
  isOrgless: boolean;
  setActiveOrganization: (organizationId: string) => Promise<void>;
  hasPermission: () => boolean;
  loadOrganizations: () => Promise<void>;
  refresh: () => Promise<void>;
};

const OrganizationContext = createContext<OrganizationContextValue | undefined>(
  undefined,
);

function readStoredOrganizationId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

function storeOrganizationId(organizationId: string | null) {
  if (typeof window === "undefined") return;
  if (organizationId) {
    window.localStorage.setItem(STORAGE_KEY, organizationId);
  } else {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

function pickInitialOrganizationId(memberships: OrganizationMembership[]) {
  const validIds = new Set(memberships.map((m) => m.organization));
  const stored = readStoredOrganizationId();
  if (stored && validIds.has(stored)) return stored;
  return memberships[0]?.organization ?? null;
}

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [memberships, setMemberships] = useState<OrganizationMembership[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrganizationId, setActiveOrganizationId] = useState<
    string | null
  >(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrganizations = useCallback(async () => {
    if (!isAuthenticated) {
      setMemberships([]);
      setOrganizations([]);
      setActiveOrganizationId(null);
      storeOrganizationId(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [orgList, membershipList] = await Promise.all([
        organizationService.list(),
        organizationService.memberships(),
      ]);

      const nextActiveId = pickInitialOrganizationId(membershipList);

      setOrganizations(orgList);
      setMemberships(membershipList);
      setActiveOrganizationId(nextActiveId);
      storeOrganizationId(nextActiveId);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load workspaces.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading) {
      void loadOrganizations();
    }
  }, [authLoading, loadOrganizations, user?.id]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof BroadcastChannel === "undefined"
    ) {
      return;
    }

    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (
      event: MessageEvent<{ type?: string; organizationId?: string }>,
    ) => {
      if (event.data?.type === "ORG_SWITCH" && event.data.organizationId) {
        setActiveOrganizationId(event.data.organizationId);
        storeOrganizationId(event.data.organizationId);
      }
    };

    return () => channel.close();
  }, []);

  const setActiveOrganization = useCallback(
    async (organizationId: string) => {
      const hasAccess = memberships.some(
        (m) => m.organization === organizationId,
      );
      if (!hasAccess) {
        throw new Error("You do not have access to that workspace.");
      }

      setActiveOrganizationId(organizationId);
      storeOrganizationId(organizationId);
      setError(null);

      if (
        typeof window !== "undefined" &&
        typeof BroadcastChannel !== "undefined"
      ) {
        const channel = new BroadcastChannel(CHANNEL_NAME);
        channel.postMessage({ type: "ORG_SWITCH", organizationId });
        channel.close();
      }
    },
    [memberships],
  );

  const activeOrganization = useMemo(
    () => organizations.find((org) => org.id === activeOrganizationId) ?? null,
    [activeOrganizationId, organizations],
  );

  const activeMembership = useMemo(
    () =>
      memberships.find((m) => m.organization === activeOrganizationId) ?? null,
    [activeOrganizationId, memberships],
  );

  const hasPermission = useCallback(() => {
    if (!activeMembership) return false;
    const role = activeMembership.role;
    return role === "owner" || role === "admin";
  }, [activeMembership]);

  const roleType = activeMembership?.role ?? null;
  const isOwner = roleType === "owner";
  const isAdmin = roleType === "admin" || isOwner;

  const isOrgless = !authLoading && !isLoading && memberships.length === 0;

  const value = useMemo<OrganizationContextValue>(
    () => ({
      organizations,
      memberships,
      activeOrganization,
      activeMembership,
      activeOrganizationId,
      roleType,
      isLoading: isLoading || authLoading,
      error,
      isOwner,
      isAdmin,
      canManageMembers: isAdmin,
      canManageSettings: isAdmin,
      canManagePayments: isAdmin,
      isOrgless,
      setActiveOrganization,
      hasPermission,
      loadOrganizations,
      refresh: loadOrganizations,
    }),
    [
      activeOrganization,
      activeMembership,
      activeOrganizationId,
      authLoading,
      error,
      hasPermission,
      isAdmin,
      isLoading,
      isOrgless,
      isOwner,
      loadOrganizations,
      memberships,
      organizations,
      roleType,
      setActiveOrganization,
    ],
  );

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganization() {
  const context = useContext(OrganizationContext);
  if (!context) {
    throw new Error(
      "useOrganization must be used within an OrganizationProvider",
    );
  }
  return context;
}

export function useIsOwner() {
  const { isOwner } = useOrganization();
  return isOwner;
}

export function useIsAdmin() {
  const { isAdmin } = useOrganization();
  return isAdmin;
}

export function useCanManageRoles() {
  const { isAdmin } = useOrganization();
  return isAdmin;
}

export function useCanManageInvitations() {
  const { isAdmin } = useOrganization();
  return isAdmin;
}

export function useCanViewAuditLogs() {
  const { isAdmin } = useOrganization();
  return isAdmin;
}
