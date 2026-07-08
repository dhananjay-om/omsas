'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { CheckCircle } from 'lucide-react';
import { useCart } from '@/lib/cart';
import {
  storefrontApi,
  type PublicShippingRate,
  type CheckoutResponse,
  type CheckoutRequest,
  type CustomerAddress,
  type CustomerProfile,
  type ValidateDiscountResult,
  type IndianState,
  type TaxPreview,
} from '@/lib/api';

type Step = 1 | 2 | 3;

const STEPS: Array<{ label: string }> = [
  { label: 'Address' },
  { label: 'Payment' },
  { label: 'Confirmation' },
];

export default function CheckoutPage() {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;
  const router = useRouter();
  const { items, total, clearCart } = useCart();

  const [step, setStep] = useState<Step>(1);

  // Contact + address fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [countryCode, setCountryCode] = useState('IN');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Step 2 state
  const [shippingRates, setShippingRates] = useState<PublicShippingRate[]>([]);
  const [selectedRateId, setSelectedRateId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card'>('cod');
  const [loadingRates, setLoadingRates] = useState(false);

  // Submission
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<CheckoutResponse | null>(null);

  // Customer session
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState<string>('');
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [addressSaved, setAddressSaved] = useState(false);

  // Discount state
  const [discountCode, setDiscountCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<ValidateDiscountResult | null>(null);
  const [discountError, setDiscountError] = useState('');
  const [applyingDiscount, setApplyingDiscount] = useState(false);

  // GST / Tax state
  const [indianStates, setIndianStates] = useState<IndianState[]>([]);
  const [customerStateCode, setCustomerStateCode] = useState('');
  const [buyerGstin, setBuyerGstin] = useState('');
  const [taxPreview, setTaxPreview] = useState<TaxPreview | null>(null);
  const [loadingTax, setLoadingTax] = useState(false);

  const cartTotal = total();
  // subtotal declared here so useEffect closures below can reference it
  const subtotal = parseFloat(cartTotal);

  // Redirect to products if cart is empty (but not after order is placed)
  useEffect(() => {
    if (items.length === 0 && step !== 3) {
      router.push(`/${storeHandle}/products`);
    }
  }, [items.length, step, storeHandle, router]);

  // Helper: fill address fields from a saved CustomerAddress
  function applyAddress(addr: CustomerAddress) {
    setLine1(addr.address1);
    setLine2(addr.address2 ?? '');
    setCity(addr.city);
    setStateVal(addr.province ?? '');
    setPostalCode(addr.zip ?? '');
    setCountryCode(addr.country_code);
    setSelectedSavedAddressId(addr.id);
    setShowNewAddressForm(false);
  }

  // Customer session detection
  useEffect(() => {
    const token = localStorage.getItem(`customer_access_token_${storeHandle}`);
    if (!token) return;

    storefrontApi
      .getCustomerProfile(storeHandle, token)
      .then((profile: CustomerProfile) => {
        setIsLoggedIn(true);
        setCustomerToken(token);
        const name = [profile.first_name, profile.last_name]
          .filter(Boolean)
          .join(' ');
        if (name) setFullName(name);
        setEmail(profile.email);
        if (profile.phone) setPhone(profile.phone);
        return storefrontApi.getCustomerAddresses(storeHandle, token);
      })
      .then((addresses) => {
        if (!addresses) return;
        setSavedAddresses(addresses);
        const def = addresses.find((a) => a.is_default) ?? addresses[0];
        if (def) applyAddress(def);
      })
      .catch(() => {
        localStorage.removeItem(`customer_access_token_${storeHandle}`);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeHandle]);

  // Load Indian states once on mount
  useEffect(() => {
    storefrontApi.getIndianStates().then(setIndianStates).catch(() => {});
  }, []);

  // Debounced tax preview — recalculate when customer state or subtotal changes
  useEffect(() => {
    if (!customerStateCode || subtotal <= 0) {
      setTaxPreview(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoadingTax(true);
      const preview = await storefrontApi.previewTax(storeHandle, {
        customer_state_code: customerStateCode,
        amount: subtotal,
      });
      setTaxPreview(preview);
      setLoadingTax(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [customerStateCode, subtotal, storeHandle]);

  // Derived shipping values
  const selectedRate = shippingRates.find((r) => r.id === selectedRateId);
  const shippingPrice = selectedRate?.price ?? '0.00';
  const discountAmount = appliedDiscount?.amount_saved ?? 0;
  const shippingAmount = parseFloat(shippingPrice);
  const orderTotal = (subtotal + shippingAmount - discountAmount + (taxPreview?.tax_total ?? 0)).toFixed(2);

  async function handleStep1Continue() {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = 'Full name is required';
    if (!email.trim() || !email.includes('@')) errs.email = 'Valid email is required';
    if (!line1.trim()) errs.line1 = 'Address is required';
    if (!city.trim()) errs.city = 'City is required';
    if (!stateVal.trim()) errs.state = 'State is required';
    if (!postalCode.trim()) errs.postalCode = 'Postal code is required';
    if (!countryCode.trim() || countryCode.length !== 2)
      errs.countryCode = '2-letter country code required (e.g. IN, US, GB)';

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }
    setFormErrors({});
    setLoadingRates(true);
    setError(null);
    try {
      const rates = await storefrontApi.listShippingRates(storeHandle, countryCode);
      setShippingRates(rates);
      const firstRate = rates[0];
      if (firstRate !== undefined) {
        setSelectedRateId(firstRate.id);
      }
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shipping rates');
    } finally {
      setLoadingRates(false);
    }
  }

  async function handleApplyDiscount() {
    if (!discountCode.trim()) return;
    setApplyingDiscount(true);
    setDiscountError('');
    try {
      const lineItemsForValidation = items.map((item) => ({
        variant_id: item.variantId,
        quantity: item.quantity,
        price: parseFloat(item.price),
      }));
      const result = await storefrontApi.validateDiscount(storeHandle, {
        code: discountCode.toUpperCase(),
        line_items: lineItemsForValidation,
      });
      setAppliedDiscount(result);
      setDiscountCode('');
    } catch (e: unknown) {
      setDiscountError(e instanceof Error ? e.message : 'Invalid discount code');
    } finally {
      setApplyingDiscount(false);
    }
  }

  function handleRemoveDiscount() {
    setAppliedDiscount(null);
    setDiscountCode('');
    setDiscountError('');
  }

  async function handlePlaceOrder() {
    setSubmitting(true);
    setError(null);
    try {
      const body: CheckoutRequest = {
        customer: {
          name: fullName,
          email,
          ...(phone.trim() ? { phone } : {}),
        },
        shipping_address: {
          line1,
          ...(line2.trim() ? { line2 } : {}),
          city,
          state: stateVal,
          postal_code: postalCode,
          country_code: countryCode,
        },
        line_items: items.map((item) => ({
          variant_id: item.variantId,
          quantity: item.quantity,
        })),
        ...(selectedRateId ? { shipping_rate_id: selectedRateId } : {}),
        payment_method: paymentMethod,
        ...(appliedDiscount?.code ? { discount_code: appliedDiscount.code } : {}),
        ...(customerStateCode ? { customer_state_code: customerStateCode } : {}),
        ...(buyerGstin.trim() ? { buyer_gstin: buyerGstin.trim() } : {}),
      };
      const order = await storefrontApi.checkout(storeHandle, body);

      // Fire address save in background (non-blocking) if requested
      if (isLoggedIn && customerToken && showNewAddressForm && saveNewAddress) {
        const nameParts = fullName.trim().split(' ');
        const firstName = nameParts[0] ?? '';
        const lastName = nameParts.slice(1).join(' ') || firstName;
        void storefrontApi
          .createCustomerAddress(storeHandle, customerToken, {
            address1: line1,
            address2: line2 || undefined,
            city,
            province: stateVal,
            zip: postalCode,
            country_code: countryCode,
            is_default: false,
            first_name: firstName,
            last_name: lastName,
          })
          .then(() => {
            setAddressSaved(true);
          });
      }

      // Batch: set completed order and step together so the empty-cart guard
      // (which checks step !== 3) does not fire before step is updated.
      clearCart();
      setCompletedOrder(order);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  }

  // Show nothing while redirect is pending
  if (items.length === 0 && step !== 3) {
    return null;
  }

  return (
    <div className="py-12">
      {/* Progress bar */}
      <div className="flex items-center justify-center gap-2 mb-10">
        {STEPS.map((s, idx) => {
          const stepNum = (idx + 1) as Step;
          const isActive = step === stepNum;
          const isDone = step > stepNum;
          return (
            <div key={s.label} className="flex items-center">
              {idx > 0 && (
                <div
                  className="w-10 h-px mx-2"
                  style={{
                    backgroundColor:
                      isDone ? 'var(--color-accent)' : 'var(--color-muted)',
                  }}
                />
              )}
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold"
                  style={{
                    backgroundColor:
                      isActive || isDone ? 'var(--color-accent)' : 'transparent',
                    border: `2px solid ${isActive || isDone ? 'var(--color-accent)' : 'var(--color-muted)'}`,
                    color: isActive || isDone ? '#fff' : 'var(--color-muted)',
                  }}
                >
                  {isDone ? '✓' : stepNum}
                </div>
                <span
                  className="text-sm hidden sm:block"
                  style={{
                    color: isActive ? 'var(--color-text)' : 'var(--color-muted)',
                    fontWeight: isActive ? 600 : 400,
                  }}
                >
                  {s.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ─── Step 1: Contact + Address ─── */}
      {step === 1 && (
        <div className="max-w-xl mx-auto">
          <h1
            className="text-2xl font-bold font-heading mb-6"
            style={{ color: 'var(--color-text)' }}
          >
            Checkout
          </h1>

          <section className="mb-6">
            <h2
              className="text-base font-semibold mb-4"
              style={{ color: 'var(--color-text)' }}
            >
              Contact Information
            </h2>
            <div className="space-y-4">
              <Field
                label="Full Name"
                required
                value={fullName}
                onChange={setFullName}
                error={formErrors.fullName}
              />
              <Field
                label="Email"
                required
                type="email"
                value={email}
                onChange={setEmail}
                error={formErrors.email}
              />
              <Field
                label="Phone (optional)"
                type="tel"
                value={phone}
                onChange={setPhone}
              />
            </div>
          </section>

          <section className="mb-8">
            <h2
              className="text-base font-semibold mb-4"
              style={{ color: 'var(--color-text)' }}
            >
              Shipping Address
            </h2>

            {/* Guest sign-in banner */}
            {!isLoggedIn && (
              <div
                className="mb-4 rounded-md border px-4 py-3 text-sm"
                style={{
                  borderColor: 'var(--color-muted)',
                  color: 'var(--color-muted)',
                }}
              >
                Already have an account?{' '}
                <a
                  href={`/${storeHandle}/account/login`}
                  className="font-medium"
                  style={{ color: 'var(--color-accent)' }}
                >
                  Sign in
                </a>{' '}
                to use your saved addresses.
              </div>
            )}

            {/* Saved address selector (logged in, has saved addresses) */}
            {isLoggedIn && savedAddresses.length > 0 && (
              <div className="space-y-3 mb-4">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    onClick={() => applyAddress(addr)}
                    className="flex items-start gap-3 rounded-md border p-4 cursor-pointer"
                    style={{
                      borderColor:
                        selectedSavedAddressId === addr.id && !showNewAddressForm
                          ? 'var(--color-accent)'
                          : 'var(--color-muted)',
                    }}
                  >
                    <input
                      type="radio"
                      name="savedAddress"
                      readOnly
                      checked={
                        selectedSavedAddressId === addr.id && !showNewAddressForm
                      }
                      className="mt-0.5"
                    />
                    <p className="flex-1 text-sm" style={{ color: 'var(--color-text)' }}>
                      {addr.address1}
                      {addr.address2 ? `, ${addr.address2}` : ''},{' '}
                      {addr.city} {addr.zip ?? ''}, {addr.country_code}
                    </p>
                    {addr.is_default && (
                      <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                        Default
                      </span>
                    )}
                  </div>
                ))}

                {/* Use a different address */}
                <div
                  onClick={() => {
                    setShowNewAddressForm(true);
                    setSelectedSavedAddressId('');
                    setLine1('');
                    setLine2('');
                    setCity('');
                    setStateVal('');
                    setPostalCode('');
                    setCountryCode('IN');
                  }}
                  className="flex items-center gap-3 rounded-md border p-4 cursor-pointer"
                  style={{
                    borderColor: showNewAddressForm
                      ? 'var(--color-accent)'
                      : 'var(--color-muted)',
                  }}
                >
                  <input
                    type="radio"
                    name="savedAddress"
                    readOnly
                    checked={showNewAddressForm}
                    className="mt-0.5"
                  />
                  <p
                    className="text-sm font-medium"
                    style={{ color: 'var(--color-text)' }}
                  >
                    + Use a different address
                  </p>
                </div>
              </div>
            )}

            {/* No saved addresses hint (logged in, no saved addresses) */}
            {isLoggedIn && savedAddresses.length === 0 && (
              <p className="mb-4 text-sm" style={{ color: 'var(--color-muted)' }}>
                No saved addresses — enter your address below.
              </p>
            )}

            {/* Full address form (guests always; logged-in when no saved or new form selected) */}
            {(!isLoggedIn || savedAddresses.length === 0 || showNewAddressForm) && (
              <div className="space-y-4">
                <Field
                  label="Address Line 1"
                  required
                  value={line1}
                  onChange={setLine1}
                  error={formErrors.line1}
                />
                <Field
                  label="Address Line 2 (optional)"
                  value={line2}
                  onChange={setLine2}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Field
                    label="City"
                    required
                    value={city}
                    onChange={setCity}
                    error={formErrors.city}
                  />
                  <Field
                    label="State"
                    required
                    value={stateVal}
                    onChange={setStateVal}
                    error={formErrors.state}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field
                    label="Postal Code"
                    required
                    value={postalCode}
                    onChange={setPostalCode}
                    error={formErrors.postalCode}
                  />
                  <Field
                    label="Country Code"
                    required
                    value={countryCode}
                    onChange={setCountryCode}
                    error={formErrors.countryCode}
                    placeholder="e.g. IN, US, GB"
                    maxLength={2}
                  />
                </div>

                {/* Delivery State — for GST calculation */}
                <div className="col-span-2">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
                    State (for GST) *
                  </label>
                  <select
                    value={customerStateCode}
                    onChange={(e) => setCustomerStateCode(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">— Select state —</option>
                    {indianStates.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Business GSTIN (optional B2B) */}
                <div className="col-span-2">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
                    Business GSTIN{' '}
                    <span className="text-xs font-normal" style={{ color: 'var(--color-muted)' }}>
                      (optional, for B2B tax invoice)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={buyerGstin}
                    onChange={(e) => setBuyerGstin(e.target.value.toUpperCase())}
                    placeholder="22AAAAA0000A1Z5"
                    maxLength={15}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Save to account checkbox (logged-in only) */}
                {isLoggedIn && (savedAddresses.length === 0 || showNewAddressForm) && (
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={saveNewAddress}
                      onChange={(e) => setSaveNewAddress(e.target.checked)}
                      className="rounded"
                    />
                    <span className="text-sm" style={{ color: 'var(--color-text)' }}>
                      Save this address to my account
                    </span>
                  </label>
                )}
              </div>
            )}
          </section>

          {/* Coupon Code Section */}
          <div className="mt-6 border-t pt-4" style={{ borderColor: 'var(--color-muted)' }}>
            <h3
              className="text-sm font-medium mb-2"
              style={{ color: 'var(--color-text)' }}
            >
              Discount Code
            </h3>
            {appliedDiscount ? (
              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-4 py-3">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm text-green-700 font-medium">
                    {appliedDiscount.title} — You save ₹{appliedDiscount.amount_saved.toFixed(2)}
                  </span>
                </div>
                <button
                  onClick={handleRemoveDiscount}
                  className="text-xs text-gray-500 hover:text-red-500 underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => { if (e.key === 'Enter') void handleApplyDiscount(); }}
                  placeholder="Enter discount code"
                  className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-1"
                  style={{
                    borderColor: 'var(--color-muted)',
                    color: 'var(--color-text)',
                    backgroundColor: 'transparent',
                  }}
                />
                <button
                  onClick={() => void handleApplyDiscount()}
                  disabled={applyingDiscount || !discountCode.trim()}
                  className="px-4 py-2 text-sm font-semibold rounded-lg text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--color-accent)' }}
                >
                  {applyingDiscount ? '...' : 'Apply'}
                </button>
              </div>
            )}
            {discountError && (
              <p className="text-xs text-red-500 mt-1">{discountError}</p>
            )}
          </div>

          {error && (
            <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            onClick={() => void handleStep1Continue()}
            disabled={loadingRates}
            className="w-full h-12 rounded-md text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: 'var(--color-accent)' }}
          >
            {loadingRates ? 'Loading shipping rates…' : 'Continue to Shipping →'}
          </button>
        </div>
      )}

      {/* ─── Step 2: Shipping + Payment ─── */}
      {step === 2 && (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Left column */}
          <div>
            <h1
              className="text-2xl font-bold font-heading mb-6"
              style={{ color: 'var(--color-text)' }}
            >
              Shipping &amp; Payment
            </h1>

            {/* Shipping method */}
            <section className="mb-8">
              <h2
                className="text-base font-semibold mb-4"
                style={{ color: 'var(--color-text)' }}
              >
                Shipping Method
              </h2>

              {shippingRates.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                  No shipping rates available for this region.
                </p>
              ) : (
                <div className="space-y-3">
                  {shippingRates.map((rate) => (
                    <label
                      key={rate.id}
                      className="flex items-center justify-between rounded-md border p-4 cursor-pointer"
                      style={{
                        borderColor:
                          selectedRateId === rate.id
                            ? 'var(--color-accent)'
                            : 'var(--color-muted)',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="shippingRate"
                          value={rate.id}
                          checked={selectedRateId === rate.id}
                          onChange={() => setSelectedRateId(rate.id)}
                        />
                        <div>
                          <p
                            className="text-sm font-medium"
                            style={{ color: 'var(--color-text)' }}
                          >
                            {rate.name}
                          </p>
                          {rate.estimated_days != null && (
                            <p
                              className="text-xs mt-0.5"
                              style={{ color: 'var(--color-muted)' }}
                            >
                              Est.{' '}
                              {rate.estimated_days}{' '}
                              {rate.estimated_days === 1 ? 'day' : 'days'}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className="text-sm font-semibold"
                        style={{ color: 'var(--color-text)' }}
                      >
                        {parseFloat(rate.price) === 0 ? 'Free' : `$${rate.price}`}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </section>

            {/* Payment method */}
            <section className="mb-8">
              <h2
                className="text-base font-semibold mb-4"
                style={{ color: 'var(--color-text)' }}
              >
                Payment Method
              </h2>
              <div className="space-y-3">
                {/* COD */}
                <label
                  className="flex items-start gap-3 rounded-md border p-4 cursor-pointer"
                  style={{
                    borderColor:
                      paymentMethod === 'cod'
                        ? 'var(--color-accent)'
                        : 'var(--color-muted)',
                  }}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-0.5"
                  />
                  <div>
                    <p
                      className="text-sm font-medium"
                      style={{ color: 'var(--color-text)' }}
                    >
                      Cash on Delivery
                    </p>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: 'var(--color-muted)' }}
                    >
                      Pay when your order arrives. No card needed.
                    </p>
                  </div>
                </label>

                {/* Card — disabled */}
                <div
                  className="flex items-start gap-3 rounded-md border p-4 opacity-50 cursor-not-allowed select-none"
                  style={{ borderColor: 'var(--color-muted)' }}
                  aria-disabled="true"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="card"
                    disabled
                    className="mt-0.5"
                  />
                  <div>
                    <p
                      className="text-sm font-medium"
                      style={{ color: 'var(--color-muted)' }}
                    >
                      Card
                    </p>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: 'var(--color-muted)' }}
                    >
                      Coming soon
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {error && (
              <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="h-12 px-6 rounded-md border text-sm font-semibold transition-opacity hover:opacity-70"
                style={{
                  borderColor: 'var(--color-muted)',
                  color: 'var(--color-text)',
                }}
              >
                ← Back
              </button>
              <button
                onClick={() => void handlePlaceOrder()}
                disabled={submitting}
                className="flex-1 h-12 rounded-md text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{ backgroundColor: 'var(--color-accent)' }}
              >
                {submitting ? 'Placing order…' : 'Place Order →'}
              </button>
            </div>
          </div>

          {/* Right column — order summary */}
          <div>
            <div
              className="rounded-lg border p-6 sticky top-24"
              style={{ borderColor: 'var(--color-muted)' }}
            >
              <h2
                className="text-base font-semibold mb-4"
                style={{ color: 'var(--color-text)' }}
              >
                Order Summary
              </h2>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex justify-between text-sm"
                  >
                    <span style={{ color: 'var(--color-text)' }}>
                      {item.productName}{' '}
                      <span style={{ color: 'var(--color-muted)' }}>
                        × {item.quantity}
                      </span>
                    </span>
                    <span style={{ color: 'var(--color-text)' }}>
                      ${(parseFloat(item.price) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}

                <div
                  className="border-t pt-3 space-y-2"
                  style={{ borderColor: 'var(--color-muted)' }}
                >
                  <div className="flex justify-between text-sm">
                    <span style={{ color: 'var(--color-muted)' }}>Subtotal</span>
                    <span style={{ color: 'var(--color-text)' }}>
                      ${cartTotal}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span style={{ color: 'var(--color-muted)' }}>Shipping</span>
                    <span style={{ color: 'var(--color-text)' }}>
                      {parseFloat(shippingPrice) === 0
                        ? 'Free'
                        : `$${shippingPrice}`}
                    </span>
                  </div>
                  {/* Tax breakdown */}
                  {taxPreview && taxPreview.tax_type !== 'EXEMPT' && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs items-center">
                        <span className="px-1.5 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-600">
                          {taxPreview.tax_type === 'CGST_SGST' ? 'Intra-state GST' : 'Inter-state GST'}
                        </span>
                      </div>
                      {taxPreview.tax_type === 'CGST_SGST' ? (
                        <>
                          <div className="flex justify-between text-sm">
                            <span style={{ color: 'var(--color-muted)' }}>CGST</span>
                            <span style={{ color: 'var(--color-text)' }}>₹{taxPreview.cgst_total.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span style={{ color: 'var(--color-muted)' }}>SGST</span>
                            <span style={{ color: 'var(--color-text)' }}>₹{taxPreview.sgst_total.toFixed(2)}</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex justify-between text-sm">
                          <span style={{ color: 'var(--color-muted)' }}>IGST</span>
                          <span style={{ color: 'var(--color-text)' }}>₹{taxPreview.igst_total.toFixed(2)}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {loadingTax && (
                    <div className="text-xs text-center" style={{ color: 'var(--color-muted)' }}>
                      Calculating tax…
                    </div>
                  )}
                  {appliedDiscount && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Discount ({appliedDiscount.code ?? appliedDiscount.title})</span>
                      <span>-₹{appliedDiscount.amount_saved.toFixed(2)}</span>
                    </div>
                  )}
                  <div
                    className="flex justify-between font-semibold border-t pt-2"
                    style={{ borderColor: 'var(--color-muted)' }}
                  >
                    <span style={{ color: 'var(--color-text)' }}>Total</span>
                    <span style={{ color: 'var(--color-text)' }}>
                      ${orderTotal}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Step 3: Inline confirmation ─── */}
      {step === 3 && completedOrder !== null && (
        <div className="max-w-md mx-auto py-8 text-center">
          {/* Address saved note */}
          {isLoggedIn && addressSaved && (
            <div className="mb-4 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              ✓ Address saved to your account.
            </div>
          )}

          <div className="text-5xl mb-4">✓</div>
          <h1
            className="text-2xl font-bold font-heading mb-2"
            style={{ color: 'var(--color-text)' }}
          >
            Order Placed!
          </h1>
          <p
            className="text-lg font-semibold mb-1"
            style={{ color: 'var(--color-text)' }}
          >
            Order #{completedOrder.order_number}
          </p>
          <p className="text-sm mb-6" style={{ color: 'var(--color-muted)' }}>
            {new Date().toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>

          <div
            className="text-left rounded-lg border p-6 mb-6"
            style={{ borderColor: 'var(--color-muted)' }}
          >
            <div className="mb-4">
              <p
                className="text-sm font-semibold mb-1"
                style={{ color: 'var(--color-text)' }}
              >
                Payment Method
              </p>
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                Cash on Delivery — pay ${completedOrder.total} when your order
                arrives.
              </p>
            </div>
            <div>
              <p
                className="text-sm font-semibold mb-1"
                style={{ color: 'var(--color-text)' }}
              >
                Delivery to
              </p>
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                {fullName}
                <br />
                {line1}, {city} {postalCode}
                <br />
                {countryCode}
              </p>
            </div>
          </div>

          <button
            onClick={() =>
              router.push(
                `/${storeHandle}/order-confirmation?order_id=${completedOrder.order_id}`,
              )
            }
            className="inline-flex h-12 items-center justify-center rounded-md px-8 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--color-accent)' }}
          >
            Continue Shopping
          </button>

          {/* Guest CTA — create account */}
          {!isLoggedIn && (
            <div className="mt-6">
              <div className="flex items-center gap-3 my-4">
                <div
                  className="h-px flex-1"
                  style={{ backgroundColor: 'var(--color-muted)' }}
                />
                <span className="text-sm" style={{ color: 'var(--color-muted)' }}>
                  or
                </span>
                <div
                  className="h-px flex-1"
                  style={{ backgroundColor: 'var(--color-muted)' }}
                />
              </div>
              <div
                className="rounded-md border p-5 text-center"
                style={{ borderColor: 'var(--color-muted)' }}
              >
                <p className="text-sm mb-3" style={{ color: 'var(--color-muted)' }}>
                  Create an account to track your orders
                </p>
                <a
                  href={`/${storeHandle}/account/register?email=${encodeURIComponent(email)}`}
                  className="inline-flex h-10 items-center justify-center rounded-md px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--color-accent)' }}
                >
                  Create Account
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
}

function Field({
  label,
  value,
  onChange,
  error,
  type = 'text',
  required,
  placeholder,
  maxLength,
}: FieldProps) {
  return (
    <div>
      <label
        className="block text-sm font-medium mb-1"
        style={{ color: 'var(--color-text)' }}
      >
        {label}
        {required && (
          <span className="ml-0.5" style={{ color: 'var(--color-accent)' }}>
            *
          </span>
        )}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className="w-full h-10 rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-offset-1"
        style={{
          borderColor: error ? '#ef4444' : 'var(--color-muted)',
          color: 'var(--color-text)',
          backgroundColor: 'transparent',
        }}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
