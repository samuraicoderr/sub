/**
 * Sub Backend API Routes
 * Mirrors the actual Django backend URL structure at api/v1/.
 * All routes are prefixed with /api/v1.
 */

const API_VERSION = "/api/v1";

export const BackendRoutes = {
  // ── Auth (AuthRouterViewSet + SecurityViewSet) ─────────────
  auth: {
    login: `${API_VERSION}/auth/login/`,
    refresh: `${API_VERSION}/auth/login/refresh_token/`,
    register: `${API_VERSION}/auth/register/`,
    checkUsername: `${API_VERSION}/auth/check_username/`,
    joinWaitlist: `${API_VERSION}/auth/join_waitlist/`,
  },

  // ── Users (UserViewSet) ────────────────────────────────────
  users: {
    me: `${API_VERSION}/users/me/`,
    updateMe: `${API_VERSION}/users/update_me/`,
    deleteMe: `${API_VERSION}/users/delete_me/`,
  },

  // ── Security (SecurityViewSet) ─────────────────────────────
  security: {
    changePassword: `${API_VERSION}/security/password/`,
    sendForgotPasswordOtp: `${API_VERSION}/security/password/send_forgot_password_otp/`,
    resetForgotPassword: `${API_VERSION}/security/password/reset_forgot_password/`,
  },

  // ── Onboarding (AuthRouterViewSet actions) ─────────────────
  getOnboardingToken: `${API_VERSION}/auth/onboarding/get_onboarding_token/`,
  onboardingGetUserData: `${API_VERSION}/auth/onboarding/get_user_data/`,
  onboardingExchangeTokens: `${API_VERSION}/auth/onboarding/exchange_onboarding_tokens_for_login_tokens/`,
  onboardingSetUserBasicInfo: `${API_VERSION}/auth/onboarding/set_user_basic_info/`,
  onboardingSetPassword: `${API_VERSION}/auth/onboarding/set_password/`,
  onboardingSetUsername: `${API_VERSION}/auth/onboarding/set_username/`,
  onboardingSetProfilePicture: `${API_VERSION}/auth/onboarding/set_profile_picture/`,
  onboardingSendEmailOtp: `${API_VERSION}/auth/onboarding/email/send_email_verification_otp/`,
  onboardingCheckEmailOtp: `${API_VERSION}/auth/onboarding/email/check_email_verification_otp/`,
  onboardingCreateOrganization: `${API_VERSION}/auth/onboarding/organization/create_organization/`,
  onboardingFetchOrganizationInvites: `${API_VERSION}/auth/onboarding/organization/fetch_organization_invites/`,
  onboardingAcceptOrRejectOrganizationInvite: `${API_VERSION}/auth/onboarding/organization/accept_or_reject_organization_invite/`,

  // ── OAuth (OAuthViewSet) ───────────────────────────────────
  oauthGetProviders: `${API_VERSION}/oauth/get_providers/`,
  oauthAuthorizeCode: (provider: string) =>
    `${API_VERSION}/oauth/${provider}/login-or-register/`,
  oauthLoginOrRegister: (provider: string) =>
    `${API_VERSION}/oauth/${provider}/login-or-register/`,

  // ── Organizations (OrganizationViewSet) ────────────────────
  organizations: {
    base: `${API_VERSION}/organizations/`,
    detail: (id: string) => `${API_VERSION}/organizations/${id}/`,
    mine: `${API_VERSION}/organizations/mine/`,
    rotateWebhookSecret: (id: string) =>
      `${API_VERSION}/organizations/${id}/rotate_webhook_secret/`,
  },

  // ── Org Memberships (OrganizationMembershipViewSet) ────────
  orgMemberships: {
    base: `${API_VERSION}/organization-memberships/`,
    detail: (id: string) => `${API_VERSION}/organization-memberships/${id}/`,
  },

  // ── Org Invitations (OrganizationInvitationViewSet) ────────
  orgInvitations: {
    base: `${API_VERSION}/organization-invitations/`,
    detail: (id: string) => `${API_VERSION}/organization-invitations/${id}/`,
    accept: `${API_VERSION}/organization-invitations/accept/`,
    resend: (id: string) =>
      `${API_VERSION}/organization-invitations/${id}/resend/`,
  },

  // ── Org API Keys (OrganizationAPIKeyViewSet) ───────────────
  orgApiKeys: {
    base: `${API_VERSION}/organization-api-keys/`,
    detail: (id: string) => `${API_VERSION}/organization-api-keys/${id}/`,
    rotate: (id: string) =>
      `${API_VERSION}/organization-api-keys/${id}/rotate/`,
  },

  // ── Developer Dashboard (session auth, mounted at /api/v1/dashboard/)─
  // The internal Next.js dashboard frontend only ever talks to this surface.
  // The developer_api surface (at /api/v1/) is for downstream developers' apps
  // and uses API-key auth — never use it from the dashboard frontend.
  dashboard: {
    summary: `${API_VERSION}/dashboard/summary/`,
    organizationSecurity: `${API_VERSION}/dashboard/organization/security/`,
    organizationSecurityAllowedIps: `${API_VERSION}/dashboard/organization/security/allowed-ips/`,
    customers: `${API_VERSION}/dashboard/customers/`,
    customer: (id: string) => `${API_VERSION}/dashboard/customers/${id}/`,
    plans: `${API_VERSION}/dashboard/plans/`,
    plan: (id: string) => `${API_VERSION}/dashboard/plans/${id}/`,
    subscriptions: `${API_VERSION}/dashboard/subscriptions/`,
    subscription: (id: string) =>
      `${API_VERSION}/dashboard/subscriptions/${id}/`,
    subscriptionCancel: (id: string) =>
      `${API_VERSION}/dashboard/subscriptions/${id}/cancel/`,
    subscriptionReactivate: (id: string) =>
      `${API_VERSION}/dashboard/subscriptions/${id}/reactivate/`,
    subscriptionChangePlan: (id: string) =>
      `${API_VERSION}/dashboard/subscriptions/${id}/change-plan/`,
    invoices: `${API_VERSION}/dashboard/invoices/`,
    invoice: (id: string) => `${API_VERSION}/dashboard/invoices/${id}/`,
    invoiceVoid: (id: string) =>
      `${API_VERSION}/dashboard/invoices/${id}/void/`,
    payments: `${API_VERSION}/dashboard/payments/`,
    payment: (id: string) => `${API_VERSION}/dashboard/payments/${id}/`,
    dunningAttempts: `${API_VERSION}/dashboard/dunning-attempts/`,
    dunningAttempt: (id: string) =>
      `${API_VERSION}/dashboard/dunning-attempts/${id}/`,
    webhooks: {
      endpoints: `${API_VERSION}/dashboard/webhooks/endpoints/`,
      endpoint: (id: string) =>
        `${API_VERSION}/dashboard/webhooks/endpoints/${id}/`,
      events: `${API_VERSION}/dashboard/webhooks/events/`,
      event: (id: string) => `${API_VERSION}/dashboard/webhooks/events/${id}/`,
    },
    auditLogs: `${API_VERSION}/dashboard/audit-logs/`,
    coupons: `${API_VERSION}/dashboard/coupons/`,
    coupon: (id: string) => `${API_VERSION}/dashboard/coupons/${id}/`,
    settlementBanks: `${API_VERSION}/dashboard/settlement-banks/`,
    settlementBank: (id: string) =>
      `${API_VERSION}/dashboard/settlement-banks/${id}/`,
  },

  // ── Transfers (bank codes / account lookup) ──────────────────
  // Proxied through the dashboard surface so session-authenticated users
  // can resolve banks without needing an API key.
  transfers: {
    banks: `${API_VERSION}/dashboard/transfers/banks/`,
    bankLookup: `${API_VERSION}/dashboard/transfers/bank/lookup/`,
  },

  // ── Notifications (NotificationViewSet) ────────────────────
  notifications: `${API_VERSION}/notifications/`,
  notificationsUnreadCount: `${API_VERSION}/notifications/unread-count/`,
  notificationMarkRead: (id: string) =>
    `${API_VERSION}/notifications/${id}/read/`,
  notificationsMarkAllRead: `${API_VERSION}/notifications/mark-all-read/`,

  // ── Top-level aliases (used by service files) ──────────────
  checkUsername: `${API_VERSION}/auth/check_username/`,
  me: `${API_VERSION}/users/me/`,
} as const;

export default BackendRoutes;
