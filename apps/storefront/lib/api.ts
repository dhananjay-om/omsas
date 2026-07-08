const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

async function get<T>(path: string, revalidate = 60): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    next: { revalidate, tags: [path] },
  });
  if (!res.ok) {
    if (res.status === 404) throw new Error('NOT_FOUND');
    throw new Error(`API error ${res.status}`);
  }
  const json = (await res.json()) as { data: T };
  return json.data;
}

export interface StorefrontProduct {
  id: string;
  name: string;
  handle: string;
  description: string | null;
  status: string;
  price_range?: { min: string; max: string };
  compare_at_price_range?: { min: string; max: string } | null;
  brand?: string | null;
  media: Array<{ url: string; alt?: string }>;
  variants_count?: number;
}

export interface StorefrontProductOption {
  name: string;
  values: string[];
}

export interface StorefrontVariant {
  id: string;
  sku: string | null;
  price: string;
  compare_at_price: string | null;
  options: {
    option1: string | null;
    option2: string | null;
    option3: string | null;
  };
  inventory_quantity: number;
  track_inventory: boolean;
  continue_selling_when_out: boolean;
}

export interface StorefrontProductDetail extends StorefrontProduct {
  options: StorefrontProductOption[];
  variants: StorefrontVariant[];
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface StorefrontCollection {
  id: string;
  name: string;
  handle: string;
  description: string | null;
  image_url: string | null;
  products_count?: number;
}

export interface StorefrontPage {
  id: string;
  title: string;
  handle: string;
  body_html: string | null;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
}

export interface StorefrontBlogPost {
  id: string;
  title: string;
  handle: string;
  excerpt: string | null;
  author: string;
  tags: string[];
  cover_image_url: string | null;
  published_at: string | null;
  created_at: string;
}

export interface StoreThemeData {
  slug: string;
  name: string;
  customizations: {
    colors?: Record<string, string>;
    typography?: {
      heading_font?: string;
      body_font?: string;
      base_size?: string;
    };
    layout?: {
      max_width?: string;
      header_style?: string;
      product_grid_columns?: string;
      show_breadcrumbs?: boolean;
    };
    content?: {
      hero_title?: string;
      hero_subtitle?: string;
      hero_button_text?: string;
    };
  };
}

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number };
}

export interface PublicShippingRate {
  id: string;
  name: string;
  price: string;
  estimated_days: number | null;
  carrier: string;
}

export interface CheckoutRequest {
  customer: { name: string; email: string; phone?: string };
  shipping_address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country_code: string;
  };
  line_items: Array<{ variant_id: string; quantity: number }>;
  shipping_rate_id?: string;
  payment_method: 'cod' | 'card';
  discount_code?: string;
  customer_state_code?: string;
  buyer_gstin?: string;
}

export interface ValidateDiscountResult {
  discount_id: string;
  title: string;
  code: string | null;
  amount_saved: number;
}

export interface AutoDiscount {
  id: string;
  title: string;
  type: string;
  value: number;
  application: string;
}

export interface IndianState {
  code: string;
  name: string;
  gstin_prefix: string;
}

export interface TaxPreview {
  tax_type: 'CGST_SGST' | 'IGST' | 'EXEMPT';
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  tax_total: number;
}

export interface CheckoutResponse {
  order_id: string;
  order_number: number;
  total: string;
  payment_method: 'cod' | 'card';
  client_secret: null;
}

export interface StorefrontOrder {
  id: string;
  order_number: number;
  status: string;
  payment_method: string;
  total: string;
  currency: string;
  shipping_name: string | null;
  shipping_address1: string | null;
  shipping_city: string | null;
  shipping_country_code: string | null;
  created_at: string;
  line_items: Array<{
    title: string;
    variant_title: string | null;
    quantity: number;
    price: string;
    image_url: string | null;
  }>;
}

export interface CustomerProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  accepts_marketing: boolean;
  created_at: string;
}

export interface CustomerOrder {
  id: string;
  order_number: number;
  status: string;
  payment_method: string;
  total: string;
  currency: string;
  created_at: string;
  line_items: Array<{ title: string; quantity: number; price: string }>;
}

export interface CustomerOrderDetail extends CustomerOrder {
  shipping_name: string | null;
  shipping_address1: string | null;
  shipping_city: string | null;
  shipping_country_code: string | null;
  fulfillments: Array<{
    id: string;
    status: string;
    tracking_company: string | null;
    tracking_number: string | null;
    tracking_url: string | null;
    shipped_at: string | null;
    delivered_at: string | null;
    estimated_delivery_date: string | null;
  }>;
}

export interface CustomerAddress {
  id: string;
  first_name: string | null;
  last_name: string | null;
  address1: string;
  address2: string | null;
  city: string;
  province: string | null;
  zip: string | null;
  country_code: string;
  phone: string | null;
  is_default: boolean;
}

export interface PublicFulfillmentTracking {
  id: string;
  status: string;
  tracking_company: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  estimated_delivery_date: string | null;
}

export interface PublicTrackingResult {
  order_number: number;
  status: string;
  payment_method: string;
  total: string;
  currency: string;
  created_at: string;
  shipping_name: string | null;
  shipping_address: string | null;
  line_items: Array<{
    title: string;
    variant_title: string | null;
    quantity: number;
    price: string;
  }>;
  fulfillments: PublicFulfillmentTracking[];
}

export const storefrontApi = {
  getTheme: (handle: string) =>
    get<StoreThemeData>(`/api/storefront/v1/${handle}/theme`, 300).catch(
      () => null,
    ),

  listProducts: (
    handle: string,
    params?: { page?: number; limit?: number; collection_handle?: string },
  ) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.collection_handle)
      qs.set('collection_handle', params.collection_handle);
    const q = qs.toString();
    return get<Paginated<StorefrontProduct>>(
      `/api/storefront/v1/${handle}/products${q ? '?' + q : ''}`,
      60,
    );
  },

  getProduct: (handle: string, productHandle: string) =>
    get<StorefrontProductDetail>(
      `/api/storefront/v1/${handle}/products/${productHandle}`,
      60,
    ),

  listCollections: (handle: string) =>
    get<StorefrontCollection[]>(
      `/api/storefront/v1/${handle}/collections`,
      120,
    ),

  listCollectionProducts: (
    handle: string,
    collectionHandle: string,
    params?: { page?: number; limit?: number },
  ) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return get<Paginated<StorefrontProduct>>(
      `/api/storefront/v1/${handle}/collections/${collectionHandle}/products${q ? '?' + q : ''}`,
      60,
    );
  },

  listPages: (handle: string) =>
    get<StorefrontPage[]>(`/api/storefront/v1/${handle}/pages`, 300),

  listBlogPosts: (
    handle: string,
    params?: { page?: number; limit?: number },
  ) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return get<Paginated<StorefrontBlogPost>>(
      `/api/storefront/v1/${handle}/blog-posts${q ? '?' + q : ''}`,
      120,
    );
  },

  getBlogPost: (handle: string, postHandle: string) =>
    get<StorefrontBlogPost>(
      `/api/storefront/v1/${handle}/blog-posts/${postHandle}`,
      120,
    ),

  getPage: (handle: string, pageHandle: string) =>
    get<StorefrontPage>(
      `/api/storefront/v1/${handle}/pages/${pageHandle}`,
      300,
    ),

  getCollection: (handle: string, collectionHandle: string) =>
    get<StorefrontCollection>(
      `/api/storefront/v1/${handle}/collections/${collectionHandle}`,
      120,
    ),

  listShippingRates: (handle: string, countryCode: string) =>
    get<PublicShippingRate[]>(
      `/api/storefront/v1/${handle}/shipping-rates?country=${encodeURIComponent(countryCode)}`,
      0,
    ),

  checkout: async (handle: string, body: CheckoutRequest): Promise<CheckoutResponse> => {
    const res = await fetch(`${API}/api/storefront/v1/${handle}/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const json = (await res.json()) as { errors?: Array<{ message: string }> };
      throw new Error(json.errors?.[0]?.message ?? 'Checkout failed');
    }
    const json = (await res.json()) as { data: CheckoutResponse };
    return json.data;
  },

  getOrder: (handle: string, orderId: string) =>
    get<StorefrontOrder>(
      `/api/storefront/v1/${handle}/orders/${orderId}`,
      0,
    ),

  customerRegister: async (
    handle: string,
    body: {
      email: string;
      password: string;
      first_name?: string;
      last_name?: string;
      accepts_marketing?: boolean;
    },
  ): Promise<{ access_token: string; customer: CustomerProfile }> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/register`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    const json = (await res.json()) as {
      data?: { access_token: string; customer: CustomerProfile };
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Registration failed');
    }
    return json.data!;
  },

  customerLogin: async (
    handle: string,
    body: { email: string; password: string },
  ): Promise<{ access_token: string; customer: CustomerProfile }> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    const json = (await res.json()) as {
      data?: { access_token: string; customer: CustomerProfile };
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Login failed');
    }
    return json.data!;
  },

  forgotPassword: async (
    handle: string,
    email: string,
  ): Promise<{ message: string }> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/forgot-password`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      },
    );
    const json = (await res.json()) as {
      data?: { message: string };
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Request failed');
    }
    return json.data!;
  },

  resetPassword: async (
    handle: string,
    body: { token: string; new_password: string },
  ): Promise<{ message: string }> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/reset-password`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    const json = (await res.json()) as {
      data?: { message: string };
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Password reset failed');
    }
    return json.data!;
  },

  getCustomerProfile: async (
    handle: string,
    token: string,
  ): Promise<CustomerProfile> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/profile`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      },
    );
    const json = (await res.json()) as {
      data?: CustomerProfile;
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Failed to load profile');
    }
    return json.data!;
  },

  updateCustomerProfile: async (
    handle: string,
    token: string,
    body: Partial<CustomerProfile>,
  ): Promise<CustomerProfile> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/profile`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      },
    );
    const json = (await res.json()) as {
      data?: CustomerProfile;
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Failed to update profile');
    }
    return json.data!;
  },

  changePassword: async (
    handle: string,
    token: string,
    body: { current_password: string; new_password: string },
  ): Promise<void> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/change-password`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) {
      const json = (await res.json()) as {
        errors?: Array<{ message: string }>;
      };
      throw new Error(json.errors?.[0]?.message ?? 'Failed to change password');
    }
  },

  getCustomerOrders: async (
    handle: string,
    token: string,
  ): Promise<CustomerOrder[]> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/orders`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      },
    );
    const json = (await res.json()) as {
      data?: { data: CustomerOrder[] } | CustomerOrder[];
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Failed to load orders');
    }
    const payload = json.data!;
    return Array.isArray(payload) ? payload : (payload as { data: CustomerOrder[] }).data ?? [];
  },

  getCustomerOrderDetail: async (
    handle: string,
    token: string,
    orderId: string,
  ): Promise<CustomerOrderDetail> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/orders/${orderId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      },
    );
    const json = (await res.json()) as {
      data?: CustomerOrderDetail;
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Failed to load order');
    }
    return json.data!;
  },

  cancelCustomerOrder: async (
    handle: string,
    token: string,
    orderId: string,
    reason?: string,
  ): Promise<{ id: string; status: string }> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/orders/${orderId}/cancel`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
        cache: 'no-store',
      },
    );
    const json = (await res.json()) as { data?: { id: string; status: string }; errors?: Array<{ message: string }> };
    if (!res.ok) throw new Error(json.errors?.[0]?.message ?? 'Failed to cancel order');
    return json.data!;
  },

  getCustomerAddresses: async (
    handle: string,
    token: string,
  ): Promise<CustomerAddress[]> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/addresses`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      },
    );
    const json = (await res.json()) as {
      data?: CustomerAddress[];
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Failed to load addresses');
    }
    return json.data!;
  },

  createCustomerAddress: async (
    handle: string,
    token: string,
    body: Partial<CustomerAddress>,
  ): Promise<CustomerAddress> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/addresses`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      },
    );
    const json = (await res.json()) as {
      data?: CustomerAddress;
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Failed to create address');
    }
    return json.data!;
  },

  updateCustomerAddress: async (
    handle: string,
    token: string,
    addressId: string,
    body: Partial<CustomerAddress>,
  ): Promise<CustomerAddress> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/addresses/${addressId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      },
    );
    const json = (await res.json()) as {
      data?: CustomerAddress;
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Failed to update address');
    }
    return json.data!;
  },

  deleteCustomerAddress: async (
    handle: string,
    token: string,
    addressId: string,
  ): Promise<void> => {
    const res = await fetch(
      `${API}/api/storefront/v1/${handle}/account/addresses/${addressId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    if (!res.ok) {
      const json = (await res.json()) as {
        errors?: Array<{ message: string }>;
      };
      throw new Error(json.errors?.[0]?.message ?? 'Failed to delete address');
    }
  },

  trackOrder: async (
    handle: string,
    orderNumber: string,
    email: string,
  ): Promise<PublicTrackingResult> => {
    const url = `${API}/api/storefront/v1/${handle}/track?order=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`;
    const res = await fetch(url, { cache: 'no-store' });
    const json = (await res.json()) as {
      data?: PublicTrackingResult;
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) {
      throw new Error(json.errors?.[0]?.message ?? 'Order not found');
    }
    return json.data as PublicTrackingResult;
  },

  validateDiscount: async (
    handle: string,
    body: { code: string; line_items: Array<{ variant_id: string; quantity: number; price: number }>; customer_id?: string },
  ): Promise<ValidateDiscountResult> => {
    const res = await fetch(`${API}/api/storefront/v1/${handle}/discounts/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as {
      data?: ValidateDiscountResult;
      errors?: Array<{ message: string }>;
    };
    if (!res.ok) throw new Error(json.errors?.[0]?.message ?? 'Invalid discount code');
    return json.data!;
  },

  getAutoDiscounts: async (handle: string): Promise<AutoDiscount[]> => {
    try {
      return await get<AutoDiscount[]>(`/api/storefront/v1/${handle}/discounts/automatic`, 0);
    } catch {
      return [];
    }
  },

  getIndianStates: async (): Promise<IndianState[]> => {
    const res = await fetch(`${API}/api/v1/tax/states`, { cache: 'force-cache' });
    const json = (await res.json()) as { data?: IndianState[] };
    if (!res.ok) return [];
    return Array.isArray(json.data) ? json.data : [];
  },

  previewTax: async (
    handle: string,
    body: { customer_state_code: string; amount: number },
  ): Promise<TaxPreview | null> => {
    try {
      const res = await fetch(`${API}/api/storefront/v1/${handle}/tax/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
      });
      const json = (await res.json()) as { data?: TaxPreview };
      if (!res.ok) return null;
      return json.data ?? null;
    } catch {
      return null;
    }
  },
};

export async function fetchStoreMenu(
  storeHandle: string,
  menuHandle: string,
): Promise<{ title: string; items: { id: string; title: string; link_type: string; link_value: string | null; position: number }[] } | null> {
  try {
    const res = await fetch(`${API}/api/storefront/v1/${storeHandle}/menus/${menuHandle}`, {
      next: { revalidate: 30 },
    });
    if (!res.ok) return null;
    const json = await res.json() as { data?: { title: string; items: { id: string; title: string; link_type: string; link_value: string | null; position: number }[] } };
    return json.data ?? null;
  } catch {
    return null;
  }
}
