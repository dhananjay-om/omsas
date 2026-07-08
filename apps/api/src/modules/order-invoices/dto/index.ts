export interface InvoiceOutputDto {
  id: string;
  order_id: string;
  invoice_number: string;
  status: string;
  issued_at: string;
  due_at: string | null;
  notes: string | null;
  created_at: string;
}
