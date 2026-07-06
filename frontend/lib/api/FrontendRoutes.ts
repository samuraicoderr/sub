/**
 * Frontend Route Definitions
 * Centralized route management for Sub
 */

export const FrontendRoutes = {
  home: "/",
  dashboard: "/dashboard",

  dashboardRoutes: {
    main: "/dashboard",
    overview: "/dashboard",
    customers: "/dashboard/customers",
    customerDetail: (id: string) => `/dashboard/customers/${id}`,
    plans: "/dashboard/plans",
    planDetail: (id: string) => `/dashboard/plans/${id}`,
    subscriptions: "/dashboard/subscriptions",
    subscriptionDetail: (id: string) => `/dashboard/subscriptions/${id}`,
    invoices: "/dashboard/invoices",
    invoiceDetail: (id: string) => `/dashboard/invoices/${id}`,
    payments: "/dashboard/payments",
    dunning: "/dashboard/dunning",
    webhooks: "/dashboard/webhooks",
    apiKeys: "/dashboard/api-keys",
    notifications: "/dashboard/notifications",
    settings: "/dashboard/settings",
    profileSettings: "/dashboard/settings/profile",
    passwordSecurity: "/dashboard/settings/security",
    notificationPreferences: "/dashboard/settings/notifications",
    teams: "/dashboard/team",
    roles: "/dashboard/settings/roles",
    invitations: "/dashboard/settings/invitations",
    auditLogs: "/dashboard/settings/audit-logs",
    organization: "/dashboard/organization",
    settlementBanks: "/dashboard/settlement-banks",
    settlementBankDetail: (id: string) => `/dashboard/settlement-banks/${id}`,
    profile: "/dashboard/profile",
  },

  // Auth routes
  auth: {
    login: "/auth/login",
    mfa: "/auth/login/mfa",
    register: "/auth/register",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
    oauthCallback: (provider: string) => `/auth/oauth/callback/${provider}`,
    onboarding: {
      root: "/auth/onboarding",
      basicInfo: "/auth/onboarding/basic-info",
      password: "/auth/onboarding/password",
      verifyEmail: "/auth/onboarding/verify-email",
      verifyPhone: "/auth/onboarding/phone-verification",
      username: "/auth/onboarding/username",
      profilePicture: "/auth/onboarding/profile-picture",
      complete: "/auth/onboarding/complete",
      organization: "/auth/onboarding/organization",
    },
  },

  organization: "/dashboard/organization",
} as const;

export const Routes = FrontendRoutes;

export default FrontendRoutes;
