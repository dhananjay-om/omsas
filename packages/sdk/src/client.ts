import type {
  AddMediaRequest,
  ApiResponse,
  AuthSessionUser,
  AuthTokens,
  BlogPost,
  Brand,
  Cart,
  Category,
  Collection,
  CreateAddressRequest,
  CreateBlogPostRequest,
  CreateBrandRequest,
  CreateCategoryRequest,
  CreateCollectionRequest,
  CreateCustomerRequest,
  CreateDiscountCodeRequest,
  CreateDomainRequest,
  CreateFulfillmentRequest,
  CreateInvitationRequest,
  CreateLocationRequest,
  CreateOrderRequest,
  CreatePageRequest,
  CreatePaymentIntentRequest,
  CreateProductRequest,
  CreateReturnRequest,
  CreateStoreRequest,
  CreateVariantRequest,
  Customer,
  CustomerAddress,
  CustomerOrderSummary,
  DiscountCode,
  Domain,
  Fulfillment,
  Invoice,
  ForgotPasswordRequest,
  Invitation,
  Location,
  LoginRequest,
  LoginResponse,
  Menu,
  MenuItem,
  MfaEnrollResponse,
  MfaVerifyRequest,
  Order,
  OrderEvent,
  OrderListItem,
  OrderReturn,
  Page,
  PaymentIntent,
  Product,
  ProductMedia,
  ProductOption,
  ProductOptionValue,
  ProductVariant,
  RefreshTokenRequest,
  ResetPasswordRequest,
  SignupRequest,
  Store,
  Subscription,
  SubscriptionPlan,
  Tenant,
  TenantMembershipRole,
  StoredThemeSettings,
  ThemeBanner,
  StoreThemeConfig,
  UpdateBlogPostRequest,
  UpdateBrandRequest,
  UpdateCategoryRequest,
  UpdateCollectionRequest,
  UpdateCustomerRequest,
  UpdatePageRequest,
  UpdateProductRequest,
  UpdateStoreRequest,
  UpdateUserRequest,
  UpdateVariantRequest,
  User,
  VerifyEmailRequest,
  // Phase 7–10 types
  SalesReport,
  OrdersReport,
  ProductsReport,
  CustomersReport,
  WebhookEndpoint,
  WebhookDelivery,
  CreateWebhookEndpoint,
  UpdateWebhookEndpoint,
  ShippingZone,
  CreateShippingZone,
  ShippingRate,
  CreateShippingRate,
  ShippingCalculationResult,
  EmailCampaign,
  CreateEmailCampaign,
  OnboardingChecklist,
  OnboardingStep,
  SupportTicket,
  CreateSupportTicket,
  Theme,
  StoreTheme,
  ThemeCustomizations,
  CreateTheme,
  Discount,
  CreateDiscountRequest,
  UpdateDiscountRequest,
  // Phase 17 types
  TaxConfig,
  TaxRate,
  IndianState,
  CreateTaxRateRequest,
  UpdateTaxConfigRequest,
  TaxPreviewResult,
} from '@omsaas/shared-types';

import { OmsaasApiError } from './errors';

export interface OmsaasClientOptions {
  baseUrl: string;
  accessToken?: string | (() => string | undefined);
  storeId?: string;
  fetch?: typeof fetch;
}

export interface RequestOptions {
  signal?: AbortSignal;
  idempotencyKey?: string;
  headers?: Record<string, string>;
}

export class OmsaasClient {
  private readonly baseUrl: string;
  private readonly tokenProvider: () => string | undefined;
  private readonly storeId: string | undefined;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: OmsaasClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, '');
    this.storeId = opts.storeId;
    this.fetchImpl = opts.fetch ?? globalThis.fetch.bind(globalThis);
    this.tokenProvider =
      typeof opts.accessToken === 'function'
        ? opts.accessToken
        : () => (typeof opts.accessToken === 'string' ? opts.accessToken : undefined);
  }

  // ---- Auth ----
  signup(body: SignupRequest, opts?: RequestOptions) {
    return this.request<{ user: AuthSessionUser; tokens: AuthTokens }>('POST', '/api/v1/auth/signup', body, opts);
  }

  login(body: LoginRequest, opts?: RequestOptions) {
    return this.request<LoginResponse>('POST', '/api/v1/auth/login', body, opts);
  }

  verifyEmail(body: VerifyEmailRequest, opts?: RequestOptions) {
    return this.request<{ verified: true }>('POST', '/api/v1/auth/verify-email', body, opts);
  }

  forgotPassword(body: ForgotPasswordRequest, opts?: RequestOptions) {
    return this.request<{ sent: true }>('POST', '/api/v1/auth/forgot-password', body, opts);
  }

  resetPassword(body: ResetPasswordRequest, opts?: RequestOptions) {
    return this.request<{ reset: true }>('POST', '/api/v1/auth/reset-password', body, opts);
  }

  refresh(body: RefreshTokenRequest, opts?: RequestOptions) {
    return this.request<AuthTokens>('POST', '/api/v1/auth/refresh', body, opts);
  }

  mfaEnroll(opts?: RequestOptions) {
    return this.request<MfaEnrollResponse>('POST', '/api/v1/auth/mfa/enroll', undefined, opts);
  }

  mfaVerify(body: MfaVerifyRequest, opts?: RequestOptions) {
    return this.request<{ enabled: true }>('POST', '/api/v1/auth/mfa/verify', body, opts);
  }

  // ---- Me ----
  me(opts?: RequestOptions) {
    return this.request<User>('GET', '/api/v1/me', undefined, opts);
  }

  updateMe(body: UpdateUserRequest, opts?: RequestOptions) {
    return this.request<User>('PATCH', '/api/v1/me', body, opts);
  }

  // ---- Tenants & Stores ----
  listMyTenants(opts?: RequestOptions) {
    return this.request<Tenant[]>('GET', '/api/v1/tenants', undefined, opts);
  }

  listStores(opts?: RequestOptions) {
    return this.request<Store[]>('GET', '/api/v1/stores', undefined, opts);
  }

  getDashboardStats(opts?: RequestOptions) {
    return this.request<{ revenue_this_month: number; orders_today: number; total_customers: number }>(
      'GET',
      '/api/v1/dashboard/stats',
      undefined,
      opts,
    );
  }

  // ---- Stores (full CRUD) ----
  createStore(body: CreateStoreRequest, opts?: RequestOptions) {
    return this.request<Store>('POST', '/api/v1/stores', body, opts);
  }

  getStore(storeId: string, opts?: RequestOptions) {
    return this.request<Store>('GET', `/api/v1/stores/${storeId}`, undefined, opts);
  }

  updateStore(storeId: string, body: UpdateStoreRequest, opts?: RequestOptions) {
    return this.request<Store>('PATCH', `/api/v1/stores/${storeId}`, body, opts);
  }

  deleteStore(storeId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}`, undefined, opts);
  }

  // ---- Domains ----
  listDomains(storeId: string, opts?: RequestOptions) {
    return this.request<Domain[]>('GET', `/api/v1/stores/${storeId}/domains`, undefined, opts);
  }

  createDomain(storeId: string, body: CreateDomainRequest, opts?: RequestOptions) {
    return this.request<Domain>('POST', `/api/v1/stores/${storeId}/domains`, body, opts);
  }

  deleteDomain(storeId: string, domainId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/domains/${domainId}`, undefined, opts);
  }

  // ---- Invitations ----
  inviteTeamMember(body: CreateInvitationRequest, opts?: RequestOptions) {
    return this.request<Invitation>('POST', '/api/v1/invitations', body, opts);
  }

  listInvitations(opts?: RequestOptions) {
    return this.request<Invitation[]>('GET', '/api/v1/invitations', undefined, opts);
  }

  acceptInvitation(token: string, opts?: RequestOptions) {
    return this.request<{ accepted: true; tenant_id: string; role: TenantMembershipRole }>('POST', '/api/v1/invitations/accept', { token }, opts);
  }

  cancelInvitation(invitationId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/invitations/${invitationId}`, undefined, opts);
  }

  // ---- Categories ----
  listCategories(storeId: string, opts?: RequestOptions) {
    return this.request<Category[]>('GET', `/api/v1/stores/${storeId}/categories`, undefined, opts);
  }

  createCategory(storeId: string, body: CreateCategoryRequest, opts?: RequestOptions) {
    return this.request<Category>('POST', `/api/v1/stores/${storeId}/categories`, body, opts);
  }

  getCategory(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Category>('GET', `/api/v1/stores/${storeId}/categories/${id}`, undefined, opts);
  }

  updateCategory(storeId: string, id: string, body: UpdateCategoryRequest, opts?: RequestOptions) {
    return this.request<Category>('PATCH', `/api/v1/stores/${storeId}/categories/${id}`, body, opts);
  }

  deleteCategory(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/categories/${id}`, undefined, opts);
  }

  // ---- Brands ----
  listBrands(storeId: string, opts?: RequestOptions) {
    return this.request<Brand[]>('GET', `/api/v1/stores/${storeId}/brands`, undefined, opts);
  }

  createBrand(storeId: string, body: CreateBrandRequest, opts?: RequestOptions) {
    return this.request<Brand>('POST', `/api/v1/stores/${storeId}/brands`, body, opts);
  }

  getBrand(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Brand>('GET', `/api/v1/stores/${storeId}/brands/${id}`, undefined, opts);
  }

  updateBrand(storeId: string, id: string, body: UpdateBrandRequest, opts?: RequestOptions) {
    return this.request<Brand>('PATCH', `/api/v1/stores/${storeId}/brands/${id}`, body, opts);
  }

  deleteBrand(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/brands/${id}`, undefined, opts);
  }

  // ---- Products ----
  listProducts(
    storeId: string,
    query?: { search?: string; status?: string; page?: number; limit?: number },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.search) params.set('search', query.search);
    if (query?.status) params.set('status', query.status);
    if (query?.page) params.set('page', String(query.page));
    if (query?.limit) params.set('limit', String(query.limit));
    const qs = params.toString();
    return this.request<{ data: Product[]; meta: { total: number; page: number; limit: number } }>(
      'GET',
      `/api/v1/stores/${storeId}/products${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  createProduct(storeId: string, body: CreateProductRequest, opts?: RequestOptions) {
    return this.request<Product>('POST', `/api/v1/stores/${storeId}/products`, body, opts);
  }

  getProduct(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Product>('GET', `/api/v1/stores/${storeId}/products/${id}`, undefined, opts);
  }

  updateProduct(storeId: string, id: string, body: UpdateProductRequest, opts?: RequestOptions) {
    return this.request<Product>('PATCH', `/api/v1/stores/${storeId}/products/${id}`, body, opts);
  }

  deleteProduct(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/products/${id}`, undefined, opts);
  }

  // ---- Variants ----
  listVariants(storeId: string, productId: string, opts?: RequestOptions) {
    return this.request<ProductVariant[]>('GET', `/api/v1/stores/${storeId}/products/${productId}/variants`, undefined, opts);
  }

  createVariant(storeId: string, productId: string, body: CreateVariantRequest, opts?: RequestOptions) {
    return this.request<ProductVariant>('POST', `/api/v1/stores/${storeId}/products/${productId}/variants`, body, opts);
  }

  updateVariant(storeId: string, productId: string, variantId: string, body: UpdateVariantRequest, opts?: RequestOptions) {
    return this.request<ProductVariant>('PATCH', `/api/v1/stores/${storeId}/products/${productId}/variants/${variantId}`, body, opts);
  }

  deleteVariant(storeId: string, productId: string, variantId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/products/${productId}/variants/${variantId}`, undefined, opts);
  }

  // ---- Product Media ----
  listProductMedia(storeId: string, productId: string, opts?: RequestOptions) {
    return this.request<ProductMedia[]>('GET', `/api/v1/stores/${storeId}/products/${productId}/media`, undefined, opts);
  }

  async uploadFile(storeId: string, file: File, folder: 'products' | 'variants' | 'collections' | 'brands' | 'categories' | 'banners' = 'products', opts: RequestOptions = {}): Promise<{ key: string; url: string }> {
    const headers: Record<string, string> = { Accept: 'application/json', ...opts.headers };
    const token = this.tokenProvider();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (this.storeId) headers['X-Store-Id'] = this.storeId;
    const formData = new FormData();
    formData.append('file', file);
    const res = await this.fetchImpl(`${this.baseUrl}/api/v1/stores/${storeId}/upload?folder=${folder}`, {
      method: 'POST',
      headers,
      body: formData,
      signal: opts.signal,
    });
    const json = (await res.json().catch(() => null)) as ApiResponse<{ key: string; url: string }> | null;
    if (!res.ok || (json && json.errors && json.errors.length > 0)) {
      throw new OmsaasApiError(res.status, json?.errors ?? [{ code: 'UNKNOWN', message: res.statusText }], json?.meta?.request_id);
    }
    return (json as ApiResponse<{ key: string; url: string }>).data as { key: string; url: string };
  }

  addProductMedia(storeId: string, productId: string, body: AddMediaRequest, opts?: RequestOptions) {
    return this.request<ProductMedia>('POST', `/api/v1/stores/${storeId}/products/${productId}/media`, body, opts);
  }

  deleteProductMedia(storeId: string, productId: string, mediaId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/products/${productId}/media/${mediaId}`, undefined, opts);
  }

  setProductThumbnail(storeId: string, productId: string, mediaId: string, opts?: RequestOptions) {
    return this.request<ProductMedia[]>('PATCH', `/api/v1/stores/${storeId}/products/${productId}/media/thumbnail`, { mediaId }, opts);
  }

  // ---- Collections ----
  listCollections(storeId: string, opts?: RequestOptions) {
    return this.request<Collection[]>('GET', `/api/v1/stores/${storeId}/collections`, undefined, opts);
  }

  createCollection(storeId: string, body: CreateCollectionRequest, opts?: RequestOptions) {
    return this.request<Collection>('POST', `/api/v1/stores/${storeId}/collections`, body, opts);
  }

  getCollection(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Collection>('GET', `/api/v1/stores/${storeId}/collections/${id}`, undefined, opts);
  }

  updateCollection(storeId: string, id: string, body: UpdateCollectionRequest, opts?: RequestOptions) {
    return this.request<Collection>('PATCH', `/api/v1/stores/${storeId}/collections/${id}`, body, opts);
  }

  deleteCollection(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/collections/${id}`, undefined, opts);
  }

  listCollectionProducts(storeId: string, collectionId: string, opts?: RequestOptions) {
    return this.request<Product[]>('GET', `/api/v1/stores/${storeId}/collections/${collectionId}/products`, undefined, opts);
  }

  addProductToCollection(storeId: string, collectionId: string, productId: string, opts?: RequestOptions) {
    return this.request<void>('POST', `/api/v1/stores/${storeId}/collections/${collectionId}/products/${productId}`, undefined, opts);
  }

  removeProductFromCollection(storeId: string, collectionId: string, productId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/collections/${collectionId}/products/${productId}`, undefined, opts);
  }

  // ---- Customers ----
  listCustomers(
    storeId: string,
    query?: { search?: string; page?: number; limit?: number },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.search) params.set('search', query.search);
    if (query?.page) params.set('page', String(query.page));
    if (query?.limit) params.set('limit', String(query.limit));
    const qs = params.toString();
    return this.request<{ data: Customer[]; meta: { total: number; page: number; limit: number } }>(
      'GET',
      `/api/v1/stores/${storeId}/customers${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  createCustomer(storeId: string, body: CreateCustomerRequest, opts?: RequestOptions) {
    return this.request<Customer>('POST', `/api/v1/stores/${storeId}/customers`, body, opts);
  }

  getCustomer(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Customer>('GET', `/api/v1/stores/${storeId}/customers/${id}`, undefined, opts);
  }

  updateCustomer(storeId: string, id: string, body: UpdateCustomerRequest, opts?: RequestOptions) {
    return this.request<Customer>('PATCH', `/api/v1/stores/${storeId}/customers/${id}`, body, opts);
  }

  deleteCustomer(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/customers/${id}`, undefined, opts);
  }

  // ---- Customer Addresses ----
  listAddresses(storeId: string, customerId: string, opts?: RequestOptions) {
    return this.request<CustomerAddress[]>('GET', `/api/v1/stores/${storeId}/customers/${customerId}/addresses`, undefined, opts);
  }

  createAddress(storeId: string, customerId: string, body: CreateAddressRequest, opts?: RequestOptions) {
    return this.request<CustomerAddress>('POST', `/api/v1/stores/${storeId}/customers/${customerId}/addresses`, body, opts);
  }

  deleteAddress(storeId: string, customerId: string, addressId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/customers/${customerId}/addresses/${addressId}`, undefined, opts);
  }

  updateAddress(storeId: string, customerId: string, addressId: string, body: Partial<CreateAddressRequest>, opts?: RequestOptions) {
    return this.request<CustomerAddress>('PATCH', `/api/v1/stores/${storeId}/customers/${customerId}/addresses/${addressId}`, body, opts);
  }

  listCustomerOrders(storeId: string, customerId: string, opts?: RequestOptions) {
    return this.request<CustomerOrderSummary[]>('GET', `/api/v1/stores/${storeId}/customers/${customerId}/orders`, undefined, opts);
  }

  // ---- Discount Codes ----
  listDiscountCodes(storeId: string, opts?: RequestOptions) {
    return this.request<DiscountCode[]>('GET', `/api/v1/stores/${storeId}/discount-codes`, undefined, opts);
  }

  createDiscountCode(storeId: string, body: CreateDiscountCodeRequest, opts?: RequestOptions) {
    return this.request<DiscountCode>('POST', `/api/v1/stores/${storeId}/discount-codes`, body, opts);
  }

  deleteDiscountCode(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/discount-codes/${id}`, undefined, opts);
  }

  // ---- Orders ----
  listOrders(
    storeId: string,
    query?: { status?: string; search?: string; customer_id?: string; page?: number; limit?: number },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.search) params.set('search', query.search);
    if (query?.customer_id) params.set('customer_id', query.customer_id);
    if (query?.page) params.set('page', String(query.page));
    if (query?.limit) params.set('limit', String(query.limit));
    const qs = params.toString();
    return this.request<{ data: OrderListItem[]; meta: { total: number; page: number; limit: number } }>(
      'GET',
      `/api/v1/stores/${storeId}/orders${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  createOrder(storeId: string, body: CreateOrderRequest, opts?: RequestOptions) {
    return this.request<Order>('POST', `/api/v1/stores/${storeId}/orders`, body, opts);
  }

  getOrder(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Order>('GET', `/api/v1/stores/${storeId}/orders/${id}`, undefined, opts);
  }

  authorizeOrder(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Order>('POST', `/api/v1/stores/${storeId}/orders/${id}/authorize`, undefined, opts);
  }

  captureOrder(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Order>('POST', `/api/v1/stores/${storeId}/orders/${id}/capture`, undefined, opts);
  }

  cancelOrder(storeId: string, id: string, body?: { reason?: string }, opts?: RequestOptions) {
    return this.request<Order>('POST', `/api/v1/stores/${storeId}/orders/${id}/cancel`, body ?? {}, opts);
  }

  markOrderFulfilled(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Order>('POST', `/api/v1/stores/${storeId}/orders/${id}/mark-fulfilled`, undefined, opts);
  }

  markOrderDelivered(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Order>('POST', `/api/v1/stores/${storeId}/orders/${id}/mark-delivered`, undefined, opts);
  }

  refundOrder(storeId: string, id: string, body?: { reason?: string }, opts?: RequestOptions) {
    return this.request<Order>('POST', `/api/v1/stores/${storeId}/orders/${id}/refund`, body ?? {}, opts);
  }

  updateOrder(storeId: string, orderId: string, body: { status?: string }, opts?: RequestOptions) {
    return this.request<Order>('PATCH', `/api/v1/stores/${storeId}/orders/${orderId}`, body, opts);
  }

  addOrderNote(storeId: string, id: string, body: { body: string }, opts?: RequestOptions) {
    return this.request<OrderEvent>('POST', `/api/v1/stores/${storeId}/orders/${id}/notes`, body, opts);
  }

  /** @deprecated Use markOrderFulfilled instead */
  fulfillOrder(storeId: string, id: string, opts?: RequestOptions) {
    return this.markOrderFulfilled(storeId, id, opts);
  }

  /** @deprecated Use markOrderDelivered instead */
  markDelivered(storeId: string, id: string, opts?: RequestOptions) {
    return this.markOrderDelivered(storeId, id, opts);
  }

  // ---- Fulfillments ----
  listFulfillments(storeId: string, orderId: string, opts?: RequestOptions) {
    return this.request<Fulfillment[]>('GET', `/api/v1/stores/${storeId}/orders/${orderId}/fulfillments`, undefined, opts);
  }

  createFulfillment(storeId: string, orderId: string, body: CreateFulfillmentRequest, opts?: RequestOptions) {
    return this.request<Fulfillment>('POST', `/api/v1/stores/${storeId}/orders/${orderId}/fulfillments`, body, opts);
  }

  markFulfillmentShipped(
    storeId: string,
    orderId: string,
    fulfillmentId: string,
    body?: { tracking_company?: string; tracking_number?: string; tracking_url?: string; estimated_delivery_date?: string },
    opts?: RequestOptions,
  ) {
    return this.request<Fulfillment>(
      'POST',
      `/api/v1/stores/${storeId}/orders/${orderId}/fulfillments/${fulfillmentId}/mark-shipped`,
      body ?? {},
      opts,
    );
  }

  markFulfillmentDelivered(storeId: string, orderId: string, fulfillmentId: string, opts?: RequestOptions) {
    return this.request<Fulfillment>(
      'POST',
      `/api/v1/stores/${storeId}/orders/${orderId}/fulfillments/${fulfillmentId}/mark-delivered`,
      undefined,
      opts,
    );
  }

  // ---- Invoices ----
  generateInvoice(storeId: string, orderId: string, opts?: RequestOptions) {
    return this.request<Invoice>('POST', `/api/v1/stores/${storeId}/orders/${orderId}/invoices`, undefined, opts);
  }

  listInvoices(storeId: string, orderId: string, opts?: RequestOptions) {
    return this.request<Invoice[]>('GET', `/api/v1/stores/${storeId}/orders/${orderId}/invoices`, undefined, opts);
  }

  voidInvoice(storeId: string, orderId: string, invoiceId: string, opts?: RequestOptions) {
    return this.request<Invoice>(
      'POST',
      `/api/v1/stores/${storeId}/orders/${orderId}/invoices/${invoiceId}/void`,
      undefined,
      opts,
    );
  }

  getInvoiceHtml(storeId: string, orderId: string, invoiceId: string, opts?: RequestOptions) {
    return this.request<{ html: string }>(
      'GET',
      `/api/v1/stores/${storeId}/orders/${orderId}/invoices/${invoiceId}/html`,
      undefined,
      opts,
    );
  }

  // ---- Returns ----
  listReturns(storeId: string, orderId: string, opts?: RequestOptions) {
    return this.request<OrderReturn[]>('GET', `/api/v1/stores/${storeId}/orders/${orderId}/returns`, undefined, opts);
  }

  createReturn(storeId: string, orderId: string, body: CreateReturnRequest, opts?: RequestOptions) {
    return this.request<OrderReturn>('POST', `/api/v1/stores/${storeId}/orders/${orderId}/returns`, body, opts);
  }

  // ---- Locations ----
  listLocations(storeId: string, opts?: RequestOptions) {
    return this.request<Location[]>('GET', `/api/v1/stores/${storeId}/locations`, undefined, opts);
  }

  createLocation(storeId: string, body: CreateLocationRequest, opts?: RequestOptions) {
    return this.request<Location>('POST', `/api/v1/stores/${storeId}/locations`, body, opts);
  }

  deleteLocation(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/locations/${id}`, undefined, opts);
  }

  // ---- Payments ----
  createPaymentIntent(body: CreatePaymentIntentRequest, opts?: RequestOptions) {
    return this.request<PaymentIntent>('POST', '/api/v1/payments/intents', body, opts);
  }

  capturePaymentIntent(id: string, opts?: RequestOptions) {
    return this.request<PaymentIntent>('POST', `/api/v1/payments/intents/${id}/capture`, undefined, opts);
  }

  refundPaymentIntent(id: string, opts?: RequestOptions) {
    return this.request<PaymentIntent>('POST', `/api/v1/payments/intents/${id}/refund`, undefined, opts);
  }

  // ---- Billing ----
  listPlans(opts?: RequestOptions) {
    return this.request<SubscriptionPlan[]>('GET', '/api/v1/billing/plans', undefined, opts);
  }

  getMySubscription(opts?: RequestOptions) {
    return this.request<Subscription>('GET', '/api/v1/billing/subscription', undefined, opts);
  }

  subscribe(body: { plan_id: string; billing_interval: string }, opts?: RequestOptions) {
    return this.request<Subscription>('POST', '/api/v1/billing/subscribe', body, opts);
  }

  cancelSubscription(opts?: RequestOptions) {
    return this.request<void>('POST', '/api/v1/billing/cancel', undefined, opts);
  }

  // ---- CMS — Pages ----
  listPages(storeId: string, opts?: RequestOptions) {
    return this.request<Page[]>('GET', `/api/v1/stores/${storeId}/pages`, undefined, opts);
  }

  createPage(storeId: string, body: CreatePageRequest, opts?: RequestOptions) {
    return this.request<Page>('POST', `/api/v1/stores/${storeId}/pages`, body, opts);
  }

  getPage(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Page>('GET', `/api/v1/stores/${storeId}/pages/${id}`, undefined, opts);
  }

  updatePage(storeId: string, id: string, body: UpdatePageRequest, opts?: RequestOptions) {
    return this.request<Page>('PATCH', `/api/v1/stores/${storeId}/pages/${id}`, body, opts);
  }

  deletePage(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/pages/${id}`, undefined, opts);
  }

  // ---- CMS — Blog Posts ----
  listBlogPosts(
    storeId: string,
    query?: { status?: string; page?: number; limit?: number },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.page) params.set('page', String(query.page));
    if (query?.limit) params.set('limit', String(query.limit));
    const qs = params.toString();
    return this.request<{ data: BlogPost[]; meta: { total: number; page: number; limit: number } }>(
      'GET',
      `/api/v1/stores/${storeId}/blog-posts${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  createBlogPost(storeId: string, body: CreateBlogPostRequest, opts?: RequestOptions) {
    return this.request<BlogPost>('POST', `/api/v1/stores/${storeId}/blog-posts`, body, opts);
  }

  getBlogPost(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<BlogPost>('GET', `/api/v1/stores/${storeId}/blog-posts/${id}`, undefined, opts);
  }

  updateBlogPost(storeId: string, id: string, body: UpdateBlogPostRequest, opts?: RequestOptions) {
    return this.request<BlogPost>('PATCH', `/api/v1/stores/${storeId}/blog-posts/${id}`, body, opts);
  }

  deleteBlogPost(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/blog-posts/${id}`, undefined, opts);
  }

  // ---- CMS — Menus ----
  listMenus(storeId: string, opts?: RequestOptions) {
    return this.request<Menu[]>('GET', `/api/v1/stores/${storeId}/menus`, undefined, opts);
  }

  createMenu(storeId: string, body: { title: string; handle: string }, opts?: RequestOptions) {
    return this.request<Menu>('POST', `/api/v1/stores/${storeId}/menus`, body, opts);
  }

  getMenu(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Menu>('GET', `/api/v1/stores/${storeId}/menus/${id}`, undefined, opts);
  }

  deleteMenu(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/menus/${id}`, undefined, opts);
  }

  addMenuItem(
    storeId: string,
    menuId: string,
    body: { title: string; link_type?: string; link_value?: string; parent_id?: string; position?: number },
    opts?: RequestOptions,
  ) {
    return this.request<MenuItem>('POST', `/api/v1/stores/${storeId}/menus/${menuId}/items`, body, opts);
  }

  removeMenuItem(storeId: string, menuId: string, itemId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/menus/${menuId}/items/${itemId}`, undefined, opts);
  }

  // ---- Theme (legacy Phase 11 settings record) ----
  getStoredThemeSettings(storeId: string, opts?: RequestOptions) {
    return this.request<StoredThemeSettings>('GET', `/api/v1/stores/${storeId}/theme`, undefined, opts);
  }

  updateStoredThemeSettings(
    storeId: string,
    body: { theme_id?: string; settings?: Record<string, unknown> },
    opts?: RequestOptions,
  ) {
    return this.request<StoredThemeSettings>('PATCH', `/api/v1/stores/${storeId}/theme`, body, opts);
  }

  // ---- Theme (Phase 18) ----
  getThemeLibrary(storeId: string, opts?: RequestOptions) {
    return this.request<unknown[]>('GET', `/api/v1/stores/${storeId}/theme/library`, undefined, opts);
  }

  getThemeSettings(storeId: string, opts?: RequestOptions) {
    return this.request<Record<string, unknown>>('GET', `/api/v1/stores/${storeId}/theme/settings`, undefined, opts);
  }

  updateThemeSettings(storeId: string, body: Record<string, unknown>, opts?: RequestOptions) {
    return this.request<Record<string, unknown>>('PUT', `/api/v1/stores/${storeId}/theme/settings`, body, opts);
  }

  getThemeSections(storeId: string, opts?: RequestOptions) {
    return this.request<Record<string, unknown[]>>('GET', `/api/v1/stores/${storeId}/theme/sections`, undefined, opts);
  }

  updateThemeSections(storeId: string, page: string, body: { sections: unknown[] }, opts?: RequestOptions) {
    return this.request<unknown>('PUT', `/api/v1/stores/${storeId}/theme/sections/${page}`, body, opts);
  }

  publishTheme(storeId: string, opts?: RequestOptions) {
    return this.request<unknown>('POST', `/api/v1/stores/${storeId}/theme/publish`, undefined, opts);
  }

  discardThemeChanges(storeId: string, opts?: RequestOptions) {
    return this.request<unknown>('POST', `/api/v1/stores/${storeId}/theme/discard`, undefined, opts);
  }

  getThemeCss(storeId: string, opts?: RequestOptions) {
    return this.request<{ css: string }>('GET', `/api/v1/stores/${storeId}/theme/css`, undefined, opts);
  }

  updateThemeCss(storeId: string, css: string, opts?: RequestOptions) {
    return this.request<unknown>('PUT', `/api/v1/stores/${storeId}/theme/css`, { css }, opts);
  }

  listThemeBanners(storeId: string, opts?: RequestOptions) {
    return this.request<ThemeBanner[]>('GET', `/api/v1/stores/${storeId}/theme/banners`, undefined, opts);
  }

  createThemeBanner(storeId: string, body: Partial<ThemeBanner>, opts?: RequestOptions) {
    return this.request<ThemeBanner>('POST', `/api/v1/stores/${storeId}/theme/banners`, body, opts);
  }

  updateThemeBanner(storeId: string, bannerId: string, body: Partial<ThemeBanner>, opts?: RequestOptions) {
    return this.request<ThemeBanner>('PUT', `/api/v1/stores/${storeId}/theme/banners/${bannerId}`, body, opts);
  }

  reorderThemeBanners(storeId: string, ids: string[], opts?: RequestOptions) {
    return this.request<unknown>('PATCH', `/api/v1/stores/${storeId}/theme/banners/reorder`, { ids }, opts);
  }

  deleteThemeBanner(storeId: string, bannerId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/theme/banners/${bannerId}`, undefined, opts);
  }

  getStoreThemeConfig(storeId: string, opts?: RequestOptions) {
    return this.request<StoreThemeConfig>('GET', `/api/v1/stores/${storeId}/theme/config`, undefined, opts);
  }

  // ---- Reports ----
  getSalesReport(
    storeId: string,
    query?: { start_date?: string; end_date?: string; granularity?: string },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.start_date) params.set('start_date', query.start_date);
    if (query?.end_date) params.set('end_date', query.end_date);
    if (query?.granularity) params.set('granularity', query.granularity);
    const qs = params.toString();
    return this.request<SalesReport>(
      'GET',
      `/api/v1/stores/${storeId}/reports/sales${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  getOrdersReport(
    storeId: string,
    query?: { start_date?: string; end_date?: string },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.start_date) params.set('start_date', query.start_date);
    if (query?.end_date) params.set('end_date', query.end_date);
    const qs = params.toString();
    return this.request<OrdersReport>(
      'GET',
      `/api/v1/stores/${storeId}/reports/orders${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  getProductsReport(
    storeId: string,
    query?: { start_date?: string; end_date?: string },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.start_date) params.set('start_date', query.start_date);
    if (query?.end_date) params.set('end_date', query.end_date);
    const qs = params.toString();
    return this.request<ProductsReport>(
      'GET',
      `/api/v1/stores/${storeId}/reports/products${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  getCustomersReport(
    storeId: string,
    query?: { start_date?: string; end_date?: string },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.start_date) params.set('start_date', query.start_date);
    if (query?.end_date) params.set('end_date', query.end_date);
    const qs = params.toString();
    return this.request<CustomersReport>(
      'GET',
      `/api/v1/stores/${storeId}/reports/customers${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  // ---- Webhooks ----
  listWebhooks(storeId: string, opts?: RequestOptions) {
    return this.request<WebhookEndpoint[]>('GET', `/api/v1/stores/${storeId}/webhooks`, undefined, opts);
  }

  createWebhook(storeId: string, body: CreateWebhookEndpoint, opts?: RequestOptions) {
    return this.request<WebhookEndpoint>('POST', `/api/v1/stores/${storeId}/webhooks`, body, opts);
  }

  updateWebhook(storeId: string, id: string, body: UpdateWebhookEndpoint, opts?: RequestOptions) {
    return this.request<WebhookEndpoint>('PATCH', `/api/v1/stores/${storeId}/webhooks/${id}`, body, opts);
  }

  deleteWebhook(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/webhooks/${id}`, undefined, opts);
  }

  listWebhookDeliveries(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<WebhookDelivery[]>('GET', `/api/v1/stores/${storeId}/webhooks/${id}/deliveries`, undefined, opts);
  }

  testWebhook(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<{ message: string }>('POST', `/api/v1/stores/${storeId}/webhooks/${id}/test`, undefined, opts);
  }

  // ---- Shipping ----
  listShippingZones(storeId: string, opts?: RequestOptions) {
    return this.request<ShippingZone[]>('GET', `/api/v1/stores/${storeId}/shipping/zones`, undefined, opts);
  }

  createShippingZone(storeId: string, body: CreateShippingZone, opts?: RequestOptions) {
    return this.request<ShippingZone>('POST', `/api/v1/stores/${storeId}/shipping/zones`, body, opts);
  }

  updateShippingZone(storeId: string, id: string, body: Partial<CreateShippingZone>, opts?: RequestOptions) {
    return this.request<ShippingZone>('PATCH', `/api/v1/stores/${storeId}/shipping/zones/${id}`, body, opts);
  }

  deleteShippingZone(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/shipping/zones/${id}`, undefined, opts);
  }

  listShippingRates(storeId: string, zoneId: string, opts?: RequestOptions) {
    return this.request<ShippingRate[]>('GET', `/api/v1/stores/${storeId}/shipping/zones/${zoneId}/rates`, undefined, opts);
  }

  createShippingRate(storeId: string, zoneId: string, body: CreateShippingRate, opts?: RequestOptions) {
    return this.request<ShippingRate>('POST', `/api/v1/stores/${storeId}/shipping/zones/${zoneId}/rates`, body, opts);
  }

  deleteShippingRate(storeId: string, zoneId: string, rateId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/shipping/zones/${zoneId}/rates/${rateId}`, undefined, opts);
  }

  calculateShipping(
    storeId: string,
    body: { country: string; weight?: number; order_amount: number },
    opts?: RequestOptions,
  ) {
    return this.request<ShippingCalculationResult>('POST', `/api/v1/stores/${storeId}/shipping/calculate`, body, opts);
  }

  // ---- Campaigns ----
  listCampaigns(
    storeId: string,
    query?: { page?: number; limit?: number; status?: string },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.page) params.set('page', String(query.page));
    if (query?.limit) params.set('limit', String(query.limit));
    const qs = params.toString();
    return this.request<{ data: EmailCampaign[]; meta: { total: number; page: number; limit: number } }>(
      'GET',
      `/api/v1/stores/${storeId}/campaigns${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  createCampaign(storeId: string, body: CreateEmailCampaign, opts?: RequestOptions) {
    return this.request<EmailCampaign>('POST', `/api/v1/stores/${storeId}/campaigns`, body, opts);
  }

  getCampaign(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<EmailCampaign>('GET', `/api/v1/stores/${storeId}/campaigns/${id}`, undefined, opts);
  }

  updateCampaign(storeId: string, id: string, body: Partial<CreateEmailCampaign>, opts?: RequestOptions) {
    return this.request<EmailCampaign>('PATCH', `/api/v1/stores/${storeId}/campaigns/${id}`, body, opts);
  }

  deleteCampaign(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/campaigns/${id}`, undefined, opts);
  }

  sendCampaign(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<EmailCampaign>('POST', `/api/v1/stores/${storeId}/campaigns/${id}/send`, undefined, opts);
  }

  // ---- Onboarding ----
  getOnboardingChecklist(opts?: RequestOptions) {
    return this.request<OnboardingChecklist>('GET', '/api/v1/onboarding/steps', undefined, opts);
  }

  completeOnboardingStep(stepKey: string, opts?: RequestOptions) {
    return this.request<OnboardingStep>('POST', `/api/v1/onboarding/steps/${stepKey}/complete`, undefined, opts);
  }

  // ---- Support ----
  listSupportTickets(
    query?: { page?: number; limit?: number; status?: string },
    opts?: RequestOptions,
  ) {
    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.page) params.set('page', String(query.page));
    if (query?.limit) params.set('limit', String(query.limit));
    const qs = params.toString();
    return this.request<{ data: SupportTicket[]; meta: { total: number; page: number; limit: number } }>(
      'GET',
      `/api/v1/support/tickets${qs ? '?' + qs : ''}`,
      undefined,
      opts,
    );
  }

  createSupportTicket(body: CreateSupportTicket, opts?: RequestOptions) {
    return this.request<SupportTicket>('POST', '/api/v1/support/tickets', body, opts);
  }

  getSupportTicket(id: string, opts?: RequestOptions) {
    return this.request<SupportTicket>('GET', `/api/v1/support/tickets/${id}`, undefined, opts);
  }

  // ---- Theme Marketplace ----
  listThemes(opts?: RequestOptions) {
    return this.request<Theme[]>('GET', '/api/v1/themes', undefined, opts);
  }

  getTheme(id: string, opts?: RequestOptions) {
    return this.request<Theme>('GET', `/api/v1/themes/${id}`, undefined, opts);
  }

  listStoreThemes(storeId: string, opts?: RequestOptions) {
    return this.request<StoreTheme[]>('GET', `/api/v1/stores/${storeId}/themes`, undefined, opts);
  }

  installTheme(storeId: string, themeId: string, opts?: RequestOptions) {
    return this.request<StoreTheme>('POST', `/api/v1/stores/${storeId}/themes/${themeId}/install`, undefined, opts);
  }

  activateTheme(storeId: string, themeId: string, opts?: RequestOptions) {
    return this.request<StoreTheme>('POST', `/api/v1/stores/${storeId}/themes/${themeId}/activate`, undefined, opts);
  }

  getActiveTheme(storeId: string, opts?: RequestOptions) {
    return this.request<StoreTheme>('GET', `/api/v1/stores/${storeId}/themes/active`, undefined, opts);
  }

  saveThemeCustomizations(storeId: string, customizations: ThemeCustomizations, opts?: RequestOptions) {
    return this.request<StoreTheme>('PATCH', `/api/v1/stores/${storeId}/themes/active/customize`, customizations, opts);
  }

  publishThemeCustomizations(storeId: string, opts?: RequestOptions) {
    return this.request<StoreTheme>('POST', `/api/v1/stores/${storeId}/themes/active/publish`, undefined, opts);
  }

  uninstallTheme(storeId: string, themeId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/themes/${themeId}`, undefined, opts);
  }

  // ---- Discounts (Phase 16) ----
  listDiscounts(storeId: string, opts?: RequestOptions) {
    return this.request<Discount[]>('GET', `/api/v1/stores/${storeId}/discounts`, undefined, opts);
  }

  createDiscount(storeId: string, body: CreateDiscountRequest, opts?: RequestOptions) {
    return this.request<Discount>('POST', `/api/v1/stores/${storeId}/discounts`, body, opts);
  }

  getDiscount(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<Discount>('GET', `/api/v1/stores/${storeId}/discounts/${id}`, undefined, opts);
  }

  updateDiscount(storeId: string, id: string, body: UpdateDiscountRequest, opts?: RequestOptions) {
    return this.request<Discount>('PATCH', `/api/v1/stores/${storeId}/discounts/${id}`, body, opts);
  }

  deleteDiscount(storeId: string, id: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/discounts/${id}`, undefined, opts);
  }

  addDiscountProducts(storeId: string, id: string, body: { product_ids: string[] }, opts?: RequestOptions) {
    return this.request<Discount>('POST', `/api/v1/stores/${storeId}/discounts/${id}/products`, body, opts);
  }

  removeDiscountProduct(storeId: string, id: string, productId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/discounts/${id}/products/${productId}`, undefined, opts);
  }

  addDiscountCollections(storeId: string, id: string, body: { collection_ids: string[] }, opts?: RequestOptions) {
    return this.request<Discount>('POST', `/api/v1/stores/${storeId}/discounts/${id}/collections`, body, opts);
  }

  removeDiscountCollection(storeId: string, id: string, collectionId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/discounts/${id}/collections/${collectionId}`, undefined, opts);
  }

  // ---- Tax (Phase 17) ----
  getTaxConfig(storeId: string, opts?: RequestOptions) {
    return this.request<TaxConfig | null>('GET', `/api/v1/stores/${storeId}/tax/config`, undefined, opts);
  }

  upsertTaxConfig(storeId: string, body: UpdateTaxConfigRequest, opts?: RequestOptions) {
    return this.request<TaxConfig>('PUT', `/api/v1/stores/${storeId}/tax/config`, body, opts);
  }

  listTaxRates(storeId: string, opts?: RequestOptions) {
    return this.request<TaxRate[]>('GET', `/api/v1/stores/${storeId}/tax/rates`, undefined, opts);
  }

  createTaxRate(storeId: string, body: CreateTaxRateRequest, opts?: RequestOptions) {
    return this.request<TaxRate>('POST', `/api/v1/stores/${storeId}/tax/rates`, body, opts);
  }

  updateTaxRate(storeId: string, rateId: string, body: Partial<CreateTaxRateRequest>, opts?: RequestOptions) {
    return this.request<TaxRate>('PATCH', `/api/v1/stores/${storeId}/tax/rates/${rateId}`, body, opts);
  }

  deleteTaxRate(storeId: string, rateId: string, opts?: RequestOptions) {
    return this.request<void>('DELETE', `/api/v1/stores/${storeId}/tax/rates/${rateId}`, undefined, opts);
  }

  listIndianStates(opts?: RequestOptions) {
    return this.request<IndianState[]>('GET', `/api/v1/tax/states`, undefined, opts);
  }

  previewTax(
    storeId: string,
    body: { customer_state_code: string; amount: number; tax_rate_id?: string },
    opts?: RequestOptions,
  ) {
    return this.request<TaxPreviewResult>('POST', `/api/v1/stores/${storeId}/tax/preview`, body, opts);
  }

  // ---- Core ----
  private async request<T>(
    method: string,
    path: string,
    body: unknown,
    opts: RequestOptions = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...opts.headers,
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const token = this.tokenProvider();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (this.storeId) headers['X-Store-Id'] = this.storeId;
    if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;

    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: opts.signal,
    });

    const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;

    if (!res.ok || (json && json.errors && json.errors.length > 0)) {
      throw new OmsaasApiError(res.status, json?.errors ?? [{ code: 'UNKNOWN', message: res.statusText }], json?.meta?.request_id);
    }

    if (!json) {
      throw new OmsaasApiError(res.status, [{ code: 'INVALID_RESPONSE', message: 'Empty or invalid JSON' }]);
    }

    return json.data as T;
  }
}
