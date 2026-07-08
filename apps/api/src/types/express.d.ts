export {};

declare global {
  namespace Express {
    interface Request {
      tenantId?: string | null;
      userId?: string | null;
      storeId?: string | null;
      isSuperAdmin?: boolean;
      requestId?: string;
      customer?: {
        customerId: string;
        tenantId: string;
        storeId: string;
      };
    }
  }
}
