import { Injectable, Logger } from '@nestjs/common';
import { OrderInvoice } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { InvoiceOutputDto } from './dto/index.js';

// ---- Mapper ----

function toDto(invoice: OrderInvoice): InvoiceOutputDto {
  return {
    id: invoice.id,
    order_id: invoice.order_id,
    invoice_number: invoice.invoice_number,
    status: invoice.status,
    issued_at: invoice.issued_at.toISOString(),
    due_at: invoice.due_at?.toISOString() ?? null,
    notes: invoice.notes,
    created_at: invoice.created_at.toISOString(),
  };
}

@Injectable()
export class OrderInvoicesService {
  private readonly logger = new Logger(OrderInvoicesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async generate(
    tenantId: string,
    storeId: string,
    orderId: string,
  ): Promise<InvoiceOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, tenant_id: tenantId, store_id: storeId },
        include: { line_items: true },
      });

      if (!order) {
        throw new AppException('NOT_FOUND', 'Order not found');
      }

      const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase().slice(-6)}`;

      const invoice = await tx.orderInvoice.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          order_id: orderId,
          invoice_number: invoiceNumber,
          status: 'issued',
          issued_at: new Date(),
        },
      });

      await tx.orderEvent.create({
        data: {
          order_id: orderId,
          tenant_id: tenantId,
          type: 'invoice_generated',
          body: JSON.stringify({ invoice_id: invoice.id }),
        },
      });

      this.logger.log({ invoiceId: invoice.id, orderId }, 'Invoice generated');
      return toDto(invoice);
    });
  }

  async listByOrder(
    tenantId: string,
    orderId: string,
  ): Promise<InvoiceOutputDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, tenant_id: tenantId },
        select: { id: true },
      });

      if (!order) {
        throw new AppException('NOT_FOUND', 'Order not found');
      }

      const invoices = await tx.orderInvoice.findMany({
        where: { order_id: orderId, tenant_id: tenantId },
        orderBy: { created_at: 'asc' },
      });

      return invoices.map(toDto);
    });
  }

  async void_(
    tenantId: string,
    invoiceId: string,
  ): Promise<InvoiceOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.orderInvoice.findFirst({
        where: { id: invoiceId, tenant_id: tenantId },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Invoice not found');
      }

      if (existing.status === 'void') {
        throw new AppException('UNPROCESSABLE', 'Invoice is already void');
      }

      const invoice = await tx.orderInvoice.update({
        where: { id: invoiceId },
        data: { status: 'void' },
      });

      this.logger.log({ invoiceId }, 'Invoice voided');
      return toDto(invoice);
    });
  }

  async getInvoiceHtml(
    tenantId: string,
    invoiceId: string,
  ): Promise<{ html: string }> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const invoice = await tx.orderInvoice.findFirst({
        where: { id: invoiceId, tenant_id: tenantId },
      });

      if (!invoice) {
        throw new AppException('NOT_FOUND', 'Invoice not found');
      }

      const order = await tx.order.findFirst({
        where: { id: invoice.order_id, tenant_id: tenantId },
        include: {
          line_items: {
            select: {
              title: true,
              variant_title: true,
              quantity: true,
              price: true,
              sku: true,
            },
          },
          store: {
            select: { name: true },
          },
        },
      });

      if (!order) {
        throw new AppException('NOT_FOUND', 'Order not found');
      }

      const storeName = order.store.name;
      const lineItemRows = order.line_items
        .map(
          (li) => `
          <tr>
            <td>${escapeHtml(li.title)}${li.variant_title ? ` — ${escapeHtml(li.variant_title)}` : ''}${li.sku ? ` (${escapeHtml(li.sku)})` : ''}</td>
            <td style="text-align:right">${li.quantity}</td>
            <td style="text-align:right">${order.currency} ${li.price.toFixed(2)}</td>
            <td style="text-align:right">${order.currency} ${li.price.mul(li.quantity).toFixed(2)}</td>
          </tr>`,
        )
        .join('');

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${escapeHtml(invoice.invoice_number)}</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 14px; color: #333; margin: 40px; }
    h1 { font-size: 24px; }
    .meta { margin-bottom: 24px; }
    .meta p { margin: 4px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { border: 1px solid #ddd; padding: 8px 12px; }
    th { background: #f5f5f5; text-align: left; }
    .totals td { font-weight: bold; }
    .footer { margin-top: 32px; font-size: 12px; color: #888; }
  </style>
</head>
<body>
  <h1>${escapeHtml(storeName)}</h1>
  <div class="meta">
    <p><strong>Invoice #:</strong> ${escapeHtml(invoice.invoice_number)}</p>
    <p><strong>Order #:</strong> ${order.order_number}</p>
    <p><strong>Status:</strong> ${escapeHtml(invoice.status)}</p>
    <p><strong>Issued:</strong> ${invoice.issued_at.toDateString()}</p>
    ${invoice.due_at ? `<p><strong>Due:</strong> ${invoice.due_at.toDateString()}</p>` : ''}
    <p><strong>Bill To:</strong> ${escapeHtml(order.email)}</p>
    ${order.shipping_name ? `<p><strong>Ship To:</strong> ${escapeHtml(order.shipping_name)}</p>` : ''}
  </div>
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th style="text-align:right">Qty</th>
        <th style="text-align:right">Unit Price</th>
        <th style="text-align:right">Total</th>
      </tr>
    </thead>
    <tbody>
      ${lineItemRows}
    </tbody>
    <tfoot>
      <tr class="totals">
        <td colspan="3" style="text-align:right">Subtotal</td>
        <td style="text-align:right">${order.currency} ${order.subtotal.toFixed(2)}</td>
      </tr>
      ${order.discount_amount.toNumber() > 0 ? `
      <tr class="totals">
        <td colspan="3" style="text-align:right">Discount</td>
        <td style="text-align:right">-${order.currency} ${order.discount_amount.toFixed(2)}</td>
      </tr>` : ''}
      ${order.tax_amount.toNumber() > 0 ? `
      <tr class="totals">
        <td colspan="3" style="text-align:right">Tax</td>
        <td style="text-align:right">${order.currency} ${order.tax_amount.toFixed(2)}</td>
      </tr>` : ''}
      ${order.shipping_amount.toNumber() > 0 ? `
      <tr class="totals">
        <td colspan="3" style="text-align:right">Shipping</td>
        <td style="text-align:right">${order.currency} ${order.shipping_amount.toFixed(2)}</td>
      </tr>` : ''}
      <tr class="totals">
        <td colspan="3" style="text-align:right"><strong>Total</strong></td>
        <td style="text-align:right"><strong>${order.currency} ${order.total.toFixed(2)}</strong></td>
      </tr>
    </tfoot>
  </table>
  ${invoice.notes ? `<p style="margin-top:16px"><strong>Notes:</strong> ${escapeHtml(invoice.notes)}</p>` : ''}
  <div class="footer">Generated by ${escapeHtml(storeName)} &bull; ${new Date().toDateString()}</div>
</body>
</html>`;

      return { html };
    });
  }
}

// ---- Utility ----

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
