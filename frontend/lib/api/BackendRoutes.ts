/**
 * Sub Backend API Routes
 * Keeps the API surface that the frontend actually uses.
 */

const API_VERSION = "/api/v1";

export const BackendRoutes = {
  auth: {
    login: `${API_VERSION}/auth/login/`,
    refresh: `${API_VERSION}/auth/login/refresh_token/`,
    register: `${API_VERSION}/auth/register/`,
    checkUsername: `${API_VERSION}/auth/check_username/`,
    joinWaitlist: `${API_VERSION}/auth/join_waitlist/`,

    me: `${API_VERSION}/users/me/`,
    updateMe: `${API_VERSION}/users/update_me/`,
    deleteMe: `${API_VERSION}/users/delete_me/`,
    memberships: `${API_VERSION}/users/memberships/`,
    activeOrganization: `${API_VERSION}/users/active-org/`,

    changePassword: `${API_VERSION}/security/password/`,
    sendForgotPasswordOtp: `${API_VERSION}/security/password/send_forgot_password_otp/`,
    resetForgotPassword: `${API_VERSION}/security/password/reset_forgot_password/`,
  },

  organizations: {
    base: `${API_VERSION}/organizations/`,
    detail: (id: string) => `${API_VERSION}/organizations/${id}/`,
    memberships: (organizationId: string) => `${API_VERSION}/organizations/${organizationId}/memberships/`,
    roles: (organizationId: string) => `${API_VERSION}/organizations/${organizationId}/roles/`,
    invitations: (organizationId: string) => `${API_VERSION}/organizations/${organizationId}/invitations/`,
    invitation: (organizationId: string, invitationId: string) =>
      `${API_VERSION}/organizations/${organizationId}/invitations/${invitationId}/`,
  },

  dashboard: {
    summary: `${API_VERSION}/dashboard/summary/`,
    customers: `${API_VERSION}/dashboard/customers/`,
    customer: (id: string) => `${API_VERSION}/dashboard/customers/${id}/`,
    plans: `${API_VERSION}/dashboard/plans/`,
    plan: (id: string) => `${API_VERSION}/dashboard/plans/${id}/`,
    subscriptions: `${API_VERSION}/dashboard/subscriptions/`,
    subscription: (id: string) => `${API_VERSION}/dashboard/subscriptions/${id}/`,
    subscriptionCancel: (id: string) => `${API_VERSION}/dashboard/subscriptions/${id}/cancel/`,
    subscriptionReactivate: (id: string) => `${API_VERSION}/dashboard/subscriptions/${id}/reactivate/`,
    subscriptionChangePlan: (id: string) => `${API_VERSION}/dashboard/subscriptions/${id}/change-plan/`,
    invoices: `${API_VERSION}/dashboard/invoices/`,
    invoice: (id: string) => `${API_VERSION}/dashboard/invoices/${id}/`,
    invoiceVoid: (id: string) => `${API_VERSION}/dashboard/invoices/${id}/void/`,
    payments: `${API_VERSION}/dashboard/payments/`,
    payment: (id: string) => `${API_VERSION}/dashboard/payments/${id}/`,
    dunningAttempts: `${API_VERSION}/dashboard/dunning-attempts/`,
    dunningAttempt: (id: string) => `${API_VERSION}/dashboard/dunning-attempts/${id}/`,
    webhooks: {
      endpoints: `${API_VERSION}/dashboard/webhooks/endpoints/`,
      endpoint: (id: string) => `${API_VERSION}/dashboard/webhooks/endpoints/${id}/`,
      events: `${API_VERSION}/dashboard/webhooks/events/`,
      event: (id: string) => `${API_VERSION}/dashboard/webhooks/events/${id}/`,
    },
    apiKeys: `${API_VERSION}/organizations/`, // org detail exposes API keys via dashboard later
    auditLogs: `${API_VERSION}/dashboard/audit-logs/`,
    coupons: `${API_VERSION}/dashboard/coupons/`,
    coupon: (id: string) => `${API_VERSION}/dashboard/coupons/${id}/`,
  },

  notifications: `${API_VERSION}/notifications/`,
  notificationsUnreadCount: `${API_VERSION}/notifications/unread-count/`,
  notificationMarkRead: (id: string) => `${API_VERSION}/notifications/${id}/read/`,
  notificationsMarkAllRead: `${API_VERSION}/notifications/mark-all-read/`,

  me: `${API_VERSION}/users/me/`,
  userMemberships: `${API_VERSION}/users/memberships/`,
  setActiveOrganization: `${API_VERSION}/users/active-org/`,
  updateMe: `${API_VERSION}/users/update_me/`,
  deleteMe: `${API_VERSION}/users/delete_me/`,
  changePassword: `${API_VERSION}/security/password/`,

  oauthAuthorizeCode: (provider: string) => `${API_VERSION}/oauth/${provider}/login-or-register/`,
  oauthLoginOrRegister: (provider: string) => `${API_VERSION}/oauth/${provider}/login-or-register/`,
  oauthGetProviders: `${API_VERSION}/oauth/get_providers/`,
} as const;

export default BackendRoutes;
