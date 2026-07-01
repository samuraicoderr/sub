export type OrganizationRoleType = "owner" | "admin" | "member" | "custom";
export type OrganizationStatus = "active" | "inactive";
export type OrganizationMembershipStatus = "active" | "inactive";

export type Organization = {
  id: string;
  name: string;
  description?: string;
  logo?: string | null;
  status: OrganizationStatus;
  settings: Record<string, unknown>;
};

export type OrganizationRole = {
  id: string;
  name: string;
  role_type: OrganizationRoleType;
  permissions: Record<string, unknown>;
  is_system: boolean;
};

export type OrganizationMembership = {
  id: string;
  status: OrganizationMembershipStatus;
  organization: Organization;
  user?: {
    id: string;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  role: OrganizationRole;
  role_detail?: OrganizationRole;
  invited_by?: string | null;
  joined_at?: string;
  updated_at?: string;
};

export type OrganizationMembershipSummary = {
  id: string;
  status: OrganizationMembershipStatus;
  organization: Organization;
  role: OrganizationRole;
};

export type UserMembershipsResponse = {
  active_organization_id: string | null;
  memberships: OrganizationMembershipSummary[];
};

export type ActiveOrganizationResponse = {
  active_organization_id: string;
};

export type OrganizationInvitationStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "revoked"
  | "expired";

export type OrganizationInvitation = {
  id: string;
  organization: Organization;
  email: string;
  invited_user?: {
    id: string;
    username: string;
    email: string;
    first_name?: string;
    last_name?: string;
  } | null;
  role: OrganizationRole;
  role_name: string;
  status: OrganizationInvitationStatus;
  message: string;
  invited_by?: {
    id: string;
    username: string;
    email: string;
    first_name?: string;
    last_name?: string;
  } | null;
  responded_by?: {
    id: string;
    username: string;
    email: string;
  } | null;
  expires_at: string;
  responded_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type CreateOrganizationInvitationPayload = {
  email: string;
  role_id: string;
  message?: string;
};

export type UpdateOrganizationPayload = Partial<
  Pick<Organization, "name" | "description" | "status" | "settings">
>;
