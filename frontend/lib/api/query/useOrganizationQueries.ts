import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { organizationService } from "@/lib/api/services/OrganizationService";
import type {
  OrganizationAPIKey,
  OrganizationInvitation,
} from "@/lib/api/types/organizations.types";

const keys = {
  apiKeys: ["api-keys"] as const,
  security: ["organization-security"] as const,
};

export function useApiKeys(enabled = true) {
  return useQuery<OrganizationAPIKey[]>({
    queryKey: keys.apiKeys,
    queryFn: () => organizationService.listApiKeys(),
    enabled,
  });
}

export function useMyInvitations(enabled = true) {
  return useQuery<OrganizationInvitation[]>({
    queryKey: ["my-invitations"],
    queryFn: () => organizationService.myInvitations(),
    enabled,
  });
}

export function useCreateOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; slug?: string }) =>
      organizationService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-invitations"] });
    },
  });
}

export function useAcceptMyInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      organizationService.acceptMyInvitation(invitationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-invitations"] });
    },
  });
}

export function useCreateApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      organization: string;
      name: string;
      environment: "live" | "sandbox";
    }) => organizationService.createApiKey(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.apiKeys }),
  });
}

export function useUpdateApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: string; name: string }) =>
      organizationService.updateApiKey(args.id, { name: args.name }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.apiKeys }),
  });
}

export function useDeleteApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => organizationService.deleteApiKey(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.apiKeys }),
  });
}

export function useRotateApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => organizationService.rotateApiKey(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.apiKeys }),
  });
}
