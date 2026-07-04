import { api } from "@/lib/api/ApiClient";
import BackendRoutes from "@/lib/api/BackendRoutes";
import type {
  Organization,
  OrganizationAPIKey,
  OrganizationInvitation,
  OrganizationInvitationCreatePayload,
  OrganizationMembership,
  UpdateOrganizationPayload,
} from "@/lib/api/types/organizations.types";

type ListResponse<T> = T[] | { results: T[] };

function unwrapList<T>(data: ListResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results;
}

class OrganizationService {
  async list(): Promise<Organization[]> {
    const response = await api.get<ListResponse<Organization>>(
      BackendRoutes.organizations.base,
    );
    return unwrapList(response.data);
  }

  async get(organizationId: string): Promise<Organization> {
    const response = await api.get<Organization>(
      BackendRoutes.organizations.detail(organizationId),
    );
    return response.data;
  }

  async listMine(): Promise<Organization[]> {
    const response = await api.get<ListResponse<Organization>>(
      BackendRoutes.organizations.mine,
    );
    return unwrapList(response.data);
  }

  async create(payload: {
    name: string;
    slug?: string;
  }): Promise<Organization> {
    const response = await api.post<Organization>(
      BackendRoutes.organizations.base,
      payload,
    );
    return response.data;
  }

  async update(
    organizationId: string,
    payload: UpdateOrganizationPayload,
  ): Promise<Organization> {
    const response = await api.patch<Organization>(
      BackendRoutes.organizations.detail(organizationId),
      payload,
    );
    return response.data;
  }

  async rotateWebhookSecret(
    organizationId: string,
  ): Promise<{ webhook_secret: string }> {
    const response = await api.post<{ webhook_secret: string }>(
      BackendRoutes.organizations.rotateWebhookSecret(organizationId),
    );
    return response.data;
  }

  async memberships(): Promise<OrganizationMembership[]> {
    const response = await api.get<ListResponse<OrganizationMembership>>(
      BackendRoutes.orgMemberships.base,
    );
    return unwrapList(response.data);
  }

  async updateMembership(
    membershipId: string,
    payload: { role: string },
  ): Promise<OrganizationMembership> {
    const response = await api.patch<OrganizationMembership>(
      BackendRoutes.orgMemberships.detail(membershipId),
      payload,
    );
    return response.data;
  }

  async removeMembership(membershipId: string): Promise<void> {
    await api.delete(BackendRoutes.orgMemberships.detail(membershipId));
  }

  async invitations(
    organizationId?: string,
  ): Promise<OrganizationInvitation[]> {
    const url = organizationId
      ? `${BackendRoutes.orgInvitations.base}?organization=${organizationId}`
      : BackendRoutes.orgInvitations.base;
    const response = await api.get<ListResponse<OrganizationInvitation>>(url);
    return unwrapList(response.data);
  }

  async myInvitations(): Promise<OrganizationInvitation[]> {
    const response = await api.get<OrganizationInvitation[]>(
      `${BackendRoutes.orgInvitations.base}my_invitations/`,
    );
    return Array.isArray(response.data) ? response.data : [];
  }

  async acceptMyInvitation(
    invitationId: string,
  ): Promise<OrganizationInvitation> {
    const response = await api.post<OrganizationInvitation>(
      `${BackendRoutes.orgInvitations.base}accept_my_invitation/`,
      { invitation_id: invitationId },
    );
    return response.data;
  }

  async createInvitation(
    payload: OrganizationInvitationCreatePayload,
  ): Promise<OrganizationInvitation> {
    const response = await api.post<OrganizationInvitation>(
      BackendRoutes.orgInvitations.base,
      payload,
    );
    return response.data;
  }

  async revokeInvitation(invitationId: string): Promise<void> {
    await api.delete(BackendRoutes.orgInvitations.detail(invitationId));
  }

  async resendInvitation(invitationId: string): Promise<void> {
    await api.post(BackendRoutes.orgInvitations.resend(invitationId));
  }

  async listApiKeys(): Promise<OrganizationAPIKey[]> {
    const response = await api.get<ListResponse<OrganizationAPIKey>>(
      BackendRoutes.orgApiKeys.base,
    );
    return unwrapList(response.data);
  }

  async createApiKey(payload: {
    organization: string;
    name: string;
    environment: string;
  }): Promise<OrganizationAPIKey> {
    const response = await api.post<OrganizationAPIKey>(
      BackendRoutes.orgApiKeys.base,
      payload,
    );
    return response.data;
  }

  async deleteApiKey(keyId: string): Promise<void> {
    await api.delete(BackendRoutes.orgApiKeys.detail(keyId));
  }

  async updateApiKey(
    keyId: string,
    payload: { name: string },
  ): Promise<OrganizationAPIKey> {
    const response = await api.patch<OrganizationAPIKey>(
      BackendRoutes.orgApiKeys.detail(keyId),
      payload,
    );
    return response.data;
  }

  async rotateApiKey(keyId: string): Promise<OrganizationAPIKey> {
    const response = await api.post<OrganizationAPIKey>(
      BackendRoutes.orgApiKeys.rotate(keyId),
    );
    return response.data;
  }

  async updateAllowedIps(
    organizationId: string,
    allowed_ips: string[],
  ): Promise<{ allowed_ips: string[] }> {
    const response = await api.put<{ allowed_ips: string[] }>(
      `${BackendRoutes.dashboard.organizationSecurityAllowedIps}?organization=${organizationId}`,
      { allowed_ips },
    );
    return response.data;
  }
}

export const organizationService = new OrganizationService();
export default OrganizationService;
