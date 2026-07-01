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
  setActiveOrganization: (organizationId: string) => Promise<void>;
  hasPermission: (permission: string) => boolean;
  loadOrganizations: () => Promise<void>;
  refresh: () => Promise<void>;
};

const OrganizationContext = createContext<OrganizationContextValue | undefined>(undefined);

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

function pickInitialOrganizationId(
  memberships: OrganizationMembership[],
  serverOrganizationId: string | null
) {
  const validIds = new Set(memberships.map((membership) => membership.organization.id));
  const storedOrganizationId = readStoredOrganizationId();

  if (serverOrganizationId && validIds.has(serverOrganizationId)) return serverOrganizationId;
  if (storedOrganizationId && validIds.has(storedOrganizationId)) return storedOrganizationId;
  return memberships[0]?.organization.id ?? null;
}

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [memberships, setMemberships] = useState<OrganizationMembership[]>([]);
  const [activeOrganizationId, setActiveOrganizationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrganizations = useCallback(async () => {
    if (!isAuthenticated) {
      setMemberships([]);
      setActiveOrganizationId(null);
      storeOrganizationId(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await organizationService.memberships();
      const nextActiveId = pickInitialOrganizationId(
        response.memberships,
        response.active_organization_id
      );

      setMemberships(response.memberships);
      setActiveOrganizationId(nextActiveId);
      storeOrganizationId(nextActiveId);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load workspaces.");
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
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
      return;
    }

    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<{ type?: string; organizationId?: string }>) => {
      if (event.data?.type === "ORG_SWITCH" && event.data.organizationId) {
        setActiveOrganizationId(event.data.organizationId);
        storeOrganizationId(event.data.organizationId);
      }
    };

    return () => channel.close();
  }, []);

  const setActiveOrganization = useCallback(
    async (organizationId: string) => {
      const membership = memberships.find(
        (item) => item.organization.id === organizationId
      );
      if (!membership) {
        throw new Error("You do not have access to that workspace.");
      }

      const previousOrganizationId = activeOrganizationId;
      setActiveOrganizationId(organizationId);
      storeOrganizationId(organizationId);
      setError(null);

      try {
        await organizationService.setActiveOrganization(organizationId);
        if (typeof window !== "undefined" && typeof BroadcastChannel !== "undefined") {
          const channel = new BroadcastChannel(CHANNEL_NAME);
          channel.postMessage({ type: "ORG_SWITCH", organizationId });
          channel.close();
        }
      } catch (switchError) {
        setActiveOrganizationId(previousOrganizationId);
        storeOrganizationId(previousOrganizationId);
        const message =
          switchError instanceof Error ? switchError.message : "Could not switch workspace.";
        setError(message);
        throw new Error(message);
      }
    },
    [activeOrganizationId, memberships]
  );

  const activeMembership = useMemo(
    () =>
      memberships.find((membership) => membership.organization.id === activeOrganizationId) ??
      null,
    [activeOrganizationId, memberships]
  );

  const hasPermission = useCallback(
    (permission: string) => {
      if (!activeMembership) return false;
      if (activeMembership.role.role_type === "owner") return true;
      return Boolean(activeMembership.role.permissions?.[permission]);
    },
    [activeMembership]
  );

  const roleType = activeMembership?.role.role_type ?? null;
  const isOwner = roleType === "owner";
  const isAdmin = roleType === "admin" || isOwner;

  const value = useMemo<OrganizationContextValue>(
    () => ({
      organizations: memberships.map((membership) => membership.organization),
      memberships,
      activeOrganization: activeMembership?.organization ?? null,
      activeMembership,
      activeOrganizationId,
      roleType,
      isLoading: isLoading || authLoading,
      error,
      isOwner,
      isAdmin,
      canManageMembers: isAdmin || hasPermission("manage_members"),
      canManageSettings: isAdmin || hasPermission("manage_settings"),
      canManagePayments:
        isAdmin || hasPermission("manage_payments") || hasPermission("payments.manage"),
      setActiveOrganization,
      hasPermission,
      loadOrganizations,
      refresh: loadOrganizations,
    }),
    [
      activeMembership,
      activeOrganizationId,
      authLoading,
      error,
      hasPermission,
      isAdmin,
      isLoading,
      isOwner,
      loadOrganizations,
      memberships,
      roleType,
      setActiveOrganization,
    ]
  );

  return <OrganizationContext.Provider value={value}>{children}</OrganizationContext.Provider>;
}

export function useOrganization() {
  const context = useContext(OrganizationContext);
  if (!context) {
    throw new Error("useOrganization must be used within an OrganizationProvider");
  }
  return context;
}

// Convenience permission hooks
export function useIsOwner() {
  const { isOwner } = useOrganization();
  return isOwner;
}

export function useIsAdmin() {
  const { isAdmin } = useOrganization();
  return isAdmin;
}

export function useCanManageRoles() {
  const { isAdmin, hasPermission } = useOrganization();
  return isAdmin || hasPermission("manage_roles");
}

export function useCanManageInvitations() {
  const { isAdmin, hasPermission } = useOrganization();
  return isAdmin || hasPermission("manage_invitations");
}

export function useCanViewAuditLogs() {
  const { isAdmin, hasPermission } = useOrganization();
  return isAdmin || hasPermission("view_audit_logs");
}
