import { api } from "@/lib/api/ApiClient";
import BackendRoutes from "@/lib/api/BackendRoutes";
import type {
  AuditLog,
  BankAccountLookupResult,
  BankCode,
  Coupon,
  Customer,
  DashboardSummary,
  DunningAttempt,
  Invoice,
  Payment,
  Plan,
  SettlementBank,
  Subscription,
  WebhookEndpoint,
  WebhookEvent,
  ListResponse,
} from "@/lib/api/types/billing.types";

function unwrapList<T>(data: ListResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results;
}

class BillingService {
  // Dashboard summary
  async summary(organizationId: string): Promise<DashboardSummary> {
    const response = await api.get<DashboardSummary>(
      `${BackendRoutes.dashboard.summary}?organization=${organizationId}`,
    );
    return response.data;
  }

  // Customers
  async listCustomers(organizationId: string): Promise<Customer[]> {
    const response = await api.get<ListResponse<Customer>>(
      `${BackendRoutes.dashboard.customers}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  async getCustomer(organizationId: string, id: string): Promise<Customer> {
    const response = await api.get<Customer>(
      `${BackendRoutes.dashboard.customer(id)}?organization=${organizationId}`,
    );
    return response.data;
  }

  async createCustomer(
    organizationId: string,
    payload: Partial<Customer>,
  ): Promise<Customer> {
    const response = await api.post<Customer>(
      `${BackendRoutes.dashboard.customers}?organization=${organizationId}`,
      payload,
    );
    return response.data;
  }

  async updateCustomer(
    organizationId: string,
    id: string,
    payload: Partial<Customer>,
  ): Promise<Customer> {
    const response = await api.patch<Customer>(
      `${BackendRoutes.dashboard.customer(id)}?organization=${organizationId}`,
      payload,
    );
    return response.data;
  }

  // Plans
  async listPlans(organizationId: string): Promise<Plan[]> {
    const response = await api.get<ListResponse<Plan>>(
      `${BackendRoutes.dashboard.plans}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  async getPlan(organizationId: string, id: string): Promise<Plan> {
    const response = await api.get<Plan>(
      `${BackendRoutes.dashboard.plan(id)}?organization=${organizationId}`,
    );
    return response.data;
  }

  async createPlan(
    organizationId: string,
    payload: Partial<Plan>,
  ): Promise<Plan> {
    const response = await api.post<Plan>(
      `${BackendRoutes.dashboard.plans}?organization=${organizationId}`,
      payload,
    );
    return response.data;
  }

  async updatePlan(
    organizationId: string,
    id: string,
    payload: Partial<Plan>,
  ): Promise<Plan> {
    const response = await api.patch<Plan>(
      `${BackendRoutes.dashboard.plan(id)}?organization=${organizationId}`,
      payload,
    );
    return response.data;
  }

  // Subscriptions
  async listSubscriptions(organizationId: string): Promise<Subscription[]> {
    const response = await api.get<ListResponse<Subscription>>(
      `${BackendRoutes.dashboard.subscriptions}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  async getSubscription(
    organizationId: string,
    id: string,
  ): Promise<Subscription> {
    const response = await api.get<Subscription>(
      `${BackendRoutes.dashboard.subscription(id)}?organization=${organizationId}`,
    );
    return response.data;
  }

  async createSubscription(
    organizationId: string,
    payload: Partial<Subscription>,
  ): Promise<Subscription> {
    const response = await api.post<Subscription>(
      `${BackendRoutes.dashboard.subscriptions}?organization=${organizationId}`,
      payload,
    );
    return response.data;
  }

  async cancelSubscription(
    organizationId: string,
    id: string,
    atPeriodEnd = false,
  ): Promise<Subscription> {
    const response = await api.post<Subscription>(
      `${BackendRoutes.dashboard.subscriptionCancel(id)}?organization=${organizationId}`,
      { at_period_end: atPeriodEnd },
    );
    return response.data;
  }

  async reactivateSubscription(
    organizationId: string,
    id: string,
    paymentMethodId?: string,
  ): Promise<Subscription> {
    const response = await api.post<Subscription>(
      `${BackendRoutes.dashboard.subscriptionReactivate(id)}?organization=${organizationId}`,
      { payment_method: paymentMethodId },
    );
    return response.data;
  }

  async changePlan(
    organizationId: string,
    id: string,
    planId: string,
    prorationMode: "immediate" | "next_cycle" | "none" = "immediate",
  ): Promise<Subscription> {
    const response = await api.post<Subscription>(
      `${BackendRoutes.dashboard.subscriptionChangePlan(id)}?organization=${organizationId}`,
      { plan: planId, proration_mode: prorationMode },
    );
    return response.data;
  }

  // Invoices
  async listInvoices(organizationId: string): Promise<Invoice[]> {
    const response = await api.get<ListResponse<Invoice>>(
      `${BackendRoutes.dashboard.invoices}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  async getInvoice(organizationId: string, id: string): Promise<Invoice> {
    const response = await api.get<Invoice>(
      `${BackendRoutes.dashboard.invoice(id)}?organization=${organizationId}`,
    );
    return response.data;
  }

  async voidInvoice(organizationId: string, id: string): Promise<Invoice> {
    const response = await api.post<Invoice>(
      `${BackendRoutes.dashboard.invoiceVoid(id)}?organization=${organizationId}`,
    );
    return response.data;
  }

  // Payments
  async listPayments(organizationId: string): Promise<Payment[]> {
    const response = await api.get<ListResponse<Payment>>(
      `${BackendRoutes.dashboard.payments}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  // Dunning
  async listDunningAttempts(organizationId: string): Promise<DunningAttempt[]> {
    const response = await api.get<ListResponse<DunningAttempt>>(
      `${BackendRoutes.dashboard.dunningAttempts}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  // Webhooks
  async listWebhookEndpoints(
    organizationId: string,
  ): Promise<WebhookEndpoint[]> {
    const response = await api.get<ListResponse<WebhookEndpoint>>(
      `${BackendRoutes.dashboard.webhooks.endpoints}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  async createWebhookEndpoint(
    organizationId: string,
    payload: Partial<WebhookEndpoint>,
  ): Promise<WebhookEndpoint> {
    const response = await api.post<WebhookEndpoint>(
      `${BackendRoutes.dashboard.webhooks.endpoints}?organization=${organizationId}`,
      payload,
    );
    return response.data;
  }

  async deleteWebhookEndpoint(
    organizationId: string,
    id: string,
  ): Promise<void> {
    await api.delete(
      `${BackendRoutes.dashboard.webhooks.endpoint(id)}?organization=${organizationId}`,
    );
  }

  async listWebhookEvents(organizationId: string): Promise<WebhookEvent[]> {
    const response = await api.get<ListResponse<WebhookEvent>>(
      `${BackendRoutes.dashboard.webhooks.events}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  // Audit logs
  async listAuditLogs(
    organizationId: string,
    query?: Record<string, unknown>,
  ): Promise<AuditLog[]> {
    const response = await api.get<ListResponse<AuditLog>>(
      `${BackendRoutes.dashboard.auditLogs}?organization=${organizationId}`,
      { params: query },
    );
    return unwrapList(response.data);
  }

  // Coupons
  async listCoupons(organizationId: string): Promise<Coupon[]> {
    const response = await api.get<ListResponse<Coupon>>(
      `${BackendRoutes.dashboard.coupons}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  // Settlement banks
  async listSettlementBanks(organizationId: string): Promise<SettlementBank[]> {
    const response = await api.get<ListResponse<SettlementBank>>(
      `${BackendRoutes.dashboard.settlementBanks}?organization=${organizationId}`,
    );
    return unwrapList(response.data);
  }

  async createSettlementBank(
    organizationId: string,
    payload: Partial<SettlementBank>,
  ): Promise<SettlementBank> {
    const response = await api.post<SettlementBank>(
      `${BackendRoutes.dashboard.settlementBanks}?organization=${organizationId}`,
      payload,
    );
    return response.data;
  }

  async updateSettlementBank(
    organizationId: string,
    id: string,
    payload: Partial<SettlementBank>,
  ): Promise<SettlementBank> {
    const response = await api.patch<SettlementBank>(
      `${BackendRoutes.dashboard.settlementBank(id)}?organization=${organizationId}`,
      payload,
    );
    return response.data;
  }

  async deleteSettlementBank(
    organizationId: string,
    id: string,
  ): Promise<void> {
    await api.delete(
      `${BackendRoutes.dashboard.settlementBank(id)}?organization=${organizationId}`,
    );
  }

  // Transfers
  async listBankCodes(organizationId: string): Promise<BankCode[]> {
    const response = await api.get<{ data?: { results?: BankCode[] } }>(
      `${BackendRoutes.transfers.banks}?organization=${organizationId}`,
    );
    return response.data.data?.results ?? [];
  }

  async lookupBankAccount(payload: {
    accountNumber: string;
    bankCode: string;
    organizationId: string;
  }): Promise<BankAccountLookupResult> {
    const response = await api.post<{ data?: BankAccountLookupResult }>(
      `${BackendRoutes.transfers.bankLookup}?organization=${payload.organizationId}`,
      payload,
    );
    return (
      response.data.data ?? {
        accountNumber: payload.accountNumber,
        accountName: "",
      }
    );
  }
}

export const billingService = new BillingService();
export default BillingService;
