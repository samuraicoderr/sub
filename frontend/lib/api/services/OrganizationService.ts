import { api } from "@/lib/api/ApiClient";
import BackendRoutes from "@/lib/api/BackendRoutes";
import type {
  ActiveOrganizationResponse,
  CreateOrganizationInvitationPayload,
  Organization,
  OrganizationInvitation,
  OrganizationMembership,
  OrganizationRole,
  UpdateOrganizationPayload,
  UserMembershipsResponse,
} from "@/lib/api/types/organizations.types";

type ListResponse<T> = T[] | { results: T[] };

function unwrapList<T>(data: ListResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results;
}

class OrganizationService {
  async list(): Promise<Organization[]> {
    const response = await api.get<ListResponse<Organization>>(BackendRoutes.organizations.base);
    return unwrapList(response.data);
  }

  async memberships(): Promise<UserMembershipsResponse> {
    const response = await api.get<UserMembershipsResponse>(BackendRoutes.auth.memberships);
    return response.data;
  }

  async setActiveOrganization(organizationId: string): Promise<ActiveOrganizationResponse> {
    const response = await api.post<ActiveOrganizationResponse>(
      BackendRoutes.auth.activeOrganization,
      { organization_id: organizationId }
    );
    return response.data;
  }

  async updateOrganization(
    organizationId: string,
    payload: UpdateOrganizationPayload
  ): Promise<Organization> {
    const response = await api.patch<Organization>(
      BackendRoutes.organizations.detail(organizationId),
      payload
    );
    return response.data;
  }

  async organizationMemberships(organizationId: string): Promise<OrganizationMembership[]> {
    const response = await api.get<ListResponse<OrganizationMembership>>(
      BackendRoutes.organizations.memberships(organizationId)
    );
    return unwrapList(response.data);
  }

  async roles(organizationId: string): Promise<OrganizationRole[]> {
    const response = await api.get<ListResponse<OrganizationRole>>(
      BackendRoutes.organizations.roles(organizationId)
    );
    return unwrapList(response.data);
  }

  async invitations(organizationId: string): Promise<OrganizationInvitation[]> {
    const response = await api.get<ListResponse<OrganizationInvitation>>(
      BackendRoutes.organizations.invitations(organizationId),
      { params: { status: "pending" } }
    );
    return unwrapList(response.data);
  }

  async createInvitation(
    organizationId: string,
    payload: CreateOrganizationInvitationPayload
  ): Promise<OrganizationInvitation> {
    const response = await api.post<OrganizationInvitation>(
      BackendRoutes.organizations.invitations(organizationId),
      payload
    );
    return response.data;
  }

  async revokeInvitation(organizationId: string, invitationId: string): Promise<void> {
    await api.post(
      `${BackendRoutes.organizations.invitation(organizationId, invitationId)}revoke/`
    );
  }

  async resendInvitation(organizationId: string, invitationId: string): Promise<void> {
    await api.post(
      `${BackendRoutes.organizations.invitation(organizationId, invitationId)}resend/`
    );
  }

  async updateMembership(
    organizationId: string,
    membershipId: string,
    payload: Partial<{ role: string }>
  ): Promise<OrganizationMembership> {
    const response = await api.patch<OrganizationMembership>(
      `${BackendRoutes.organizations.memberships(organizationId)}${membershipId}/`,
      payload
    );
    return response.data;
  }

  async removeMembership(organizationId: string, membershipId: string): Promise<void> {
    await api.delete(
      `${BackendRoutes.organizations.memberships(organizationId)}${membershipId}/`
    );
  }

  async getInvitations(organizationId: string, status?: string): Promise<OrganizationInvitation[]> {
    const params = status ? { params: { status } } : undefined;
    const response = await api.get<ListResponse<OrganizationInvitation>>(
      BackendRoutes.organizations.invitations(organizationId),
      params
    );
    return unwrapList(response.data);
  }

  async createRole(organizationId: string, payload: Partial<{ name: string; permissions: Record<string, any> }>): Promise<any> {
    const response = await api.post(
      BackendRoutes.organizations.roles(organizationId),
      payload
    );
    return response.data;
  }

  async updateRole(organizationId: string, roleId: string, payload: Partial<{ name: string; permissions: Record<string, any> }>): Promise<any> {
    const response = await api.patch(
      `${BackendRoutes.organizations.roles(organizationId)}${roleId}/`,
      payload
    );
    return response.data;
  }

  async deleteRole(organizationId: string, roleId: string): Promise<void> {
    await api.delete(`${BackendRoutes.organizations.roles(organizationId)}${roleId}/`);
  }

  async getAuditLogs(organizationId: string, query?: Record<string, any>): Promise<any[]> {
    const response = await api.get<ListResponse<any>>(
      `${BackendRoutes.organizations.base}${organizationId}/audit-logs/`,
      { params: query }
    );
    return unwrapList(response.data);
  }
}

export const organizationService = new OrganizationService();
export default OrganizationService;
