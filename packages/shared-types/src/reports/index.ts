import { z } from 'zod';

export const ReportGranularitySchema = z.enum(['day', 'week', 'month']);
export type ReportGranularity = z.infer<typeof ReportGranularitySchema>;

export const SalesSeriesItemSchema = z.object({
  date: z.string(),
  revenue: z.string(),
  orders: z.number().int(),
});
export type SalesSeriesItem = z.infer<typeof SalesSeriesItemSchema>;

export const SalesSummarySchema = z.object({
  total_revenue: z.string(),
  order_count: z.number().int(),
  avg_order_value: z.string(),
});
export type SalesSummary = z.infer<typeof SalesSummarySchema>;

export const SalesReportSchema = z.object({
  summary: SalesSummarySchema,
  series: z.array(SalesSeriesItemSchema),
});
export type SalesReport = z.infer<typeof SalesReportSchema>;

export const OrderStatusBreakdownItemSchema = z.object({
  status: z.string(),
  count: z.number().int(),
  revenue: z.string(),
});
export const OrdersReportSchema = z.object({
  breakdown: z.array(OrderStatusBreakdownItemSchema),
});
export type OrdersReport = z.infer<typeof OrdersReportSchema>;

export const TopProductItemSchema = z.object({
  product_id: z.string(),
  product_name: z.string(),
  quantity_sold: z.number().int(),
  revenue: z.string(),
});
export const ProductsReportSchema = z.object({
  top_products: z.array(TopProductItemSchema),
});
export type ProductsReport = z.infer<typeof ProductsReportSchema>;

export const CustomersReportSchema = z.object({
  new_customers: z.number().int(),
  returning_customers: z.number().int(),
  total_customers: z.number().int(),
});
export type CustomersReport = z.infer<typeof CustomersReportSchema>;
