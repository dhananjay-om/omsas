// ---------------------------------------------------------------------------
// Tax Engine — pure calculation utilities (no DI, fully testable)
// ---------------------------------------------------------------------------

export interface TaxLineInput {
  variant_id?: string;
  product_id?: string;
  quantity: number;
  unit_price: number; // price per unit BEFORE tax (or INCLUDING tax if prices_include_tax)
  tax_rate_id?: string | null;
  is_tax_exempt?: boolean;
}

export interface TaxLineResult {
  hsn_code: string;
  tax_rate: number; // total GST %
  taxable_amount: number; // pre-tax value
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_amount: number;
}

export interface TaxOrderResult {
  tax_type: 'CGST_SGST' | 'IGST' | 'EXEMPT';
  lines: TaxLineResult[];
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  tax_total: number;
}

/** Minimal TaxConfig shape needed by the engine */
interface TaxConfigLike {
  is_composition: boolean;
  origin_state_code: string;
  prices_include_tax: boolean;
}

/** Minimal TaxRate shape needed by the engine */
interface TaxRateLike {
  id: string;
  hsn_code: string;
  rate: { toNumber(): number } | number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function toNumber(v: { toNumber(): number } | number): number {
  return typeof v === 'number' ? v : v.toNumber();
}

/**
 * Pure tax calculation function — called by TaxService and unit-testable
 * without any Prisma dependency.
 */
export function calculateTax(
  config: TaxConfigLike | null,
  taxRatesMap: Map<string, TaxRateLike>,
  defaultRate: TaxRateLike | null,
  lineInputs: TaxLineInput[],
  customerStateCode: string,
): TaxOrderResult {
  // Composition scheme or missing config → EXEMPT
  if (!config || config.is_composition) {
    const lines: TaxLineResult[] = lineInputs.map((li) => ({
      hsn_code: '',
      tax_rate: 0,
      taxable_amount: round2(li.unit_price * li.quantity),
      cgst_amount: 0,
      sgst_amount: 0,
      igst_amount: 0,
      tax_amount: 0,
    }));
    return {
      tax_type: 'EXEMPT',
      lines,
      cgst_total: 0,
      sgst_total: 0,
      igst_total: 0,
      tax_total: 0,
    };
  }

  const taxType: 'CGST_SGST' | 'IGST' =
    customerStateCode.toUpperCase() === config.origin_state_code.toUpperCase()
      ? 'CGST_SGST'
      : 'IGST';

  const lines: TaxLineResult[] = lineInputs.map((li) => {
    if (li.is_tax_exempt) {
      return {
        hsn_code: '',
        tax_rate: 0,
        taxable_amount: round2(li.unit_price * li.quantity),
        cgst_amount: 0,
        sgst_amount: 0,
        igst_amount: 0,
        tax_amount: 0,
      };
    }

    const rateRecord =
      (li.tax_rate_id ? taxRatesMap.get(li.tax_rate_id) : undefined) ??
      defaultRate ??
      null;

    const rate = rateRecord ? toNumber(rateRecord.rate) : 0;
    const hsnCode = rateRecord?.hsn_code ?? '';

    const gross = li.unit_price * li.quantity;

    const taxableAmount = config.prices_include_tax
      ? round2(gross / (1 + rate / 100))
      : round2(gross);

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (taxType === 'CGST_SGST') {
      cgst = round2((taxableAmount * rate) / 2 / 100);
      sgst = round2((taxableAmount * rate) / 2 / 100);
    } else {
      igst = round2((taxableAmount * rate) / 100);
    }

    const taxAmount = round2(cgst + sgst + igst);

    return {
      hsn_code: hsnCode,
      tax_rate: rate,
      taxable_amount: taxableAmount,
      cgst_amount: cgst,
      sgst_amount: sgst,
      igst_amount: igst,
      tax_amount: taxAmount,
    };
  });

  const cgst_total = round2(lines.reduce((s, l) => s + l.cgst_amount, 0));
  const sgst_total = round2(lines.reduce((s, l) => s + l.sgst_amount, 0));
  const igst_total = round2(lines.reduce((s, l) => s + l.igst_amount, 0));
  const tax_total = round2(cgst_total + sgst_total + igst_total);

  return { tax_type: taxType, lines, cgst_total, sgst_total, igst_total, tax_total };
}
