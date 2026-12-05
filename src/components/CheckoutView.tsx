import { useState } from 'react';
import { CheckCircle2, CreditCard, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { calculateOrderTotals } from '../lib/pricing';
import {
  DELIVERY_AREAS,
  type CartItem,
  type DeliveryArea,
  type Order,
  type Product,
  type PublicUser,
} from '../lib/types';

interface CheckoutViewProps {
  user: PublicUser | null;
  cart: CartItem[];
  products: Product[];
  selectedArea: DeliveryArea;
  appliedCoupon: { code: string; discountAmount: number; reason: string } | null;
  onRequireAuth: () => void;
  onPlaceOrder: (payload: {
    area: DeliveryArea;
    addressText: string;
    paymentMethod: 'Demo UPI' | 'Demo Card' | 'Cash on Delivery';
    redeemLoyalty: boolean;
  }) => Promise<Order>;
  onBackToShop: () => void;
  onViewOrders: () => void;
}

export function CheckoutView({
  user,
  cart,
  products,
  selectedArea,
  appliedCoupon,
  onRequireAuth,
  onPlaceOrder,
  onBackToShop,
  onViewOrders,
}: CheckoutViewProps) {
  const defaultAddress =
    user?.addresses.find((a) => a.isDefault) ?? user?.addresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultAddress?.id ?? 'custom'
  );
  const [customLine, setCustomLine] = useState('');
  const [customPincode, setCustomPincode] = useState('560038');
  const [area, setArea] = useState<DeliveryArea>(defaultAddress?.area ?? selectedArea);
  const [paymentMethod, setPaymentMethod] = useState<
    'Demo UPI' | 'Demo Card' | 'Cash on Delivery'
  >('Demo UPI');
  const [redeemLoyalty, setRedeemLoyalty] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const loyaltyAmount = redeemLoyalty && user ? Math.min(user.loyaltyPoints, 100) : 0;

  const totals = calculateOrderTotals({
    items: cart,
    products,
    discountAmount: appliedCoupon?.discountAmount ?? 0,
    loyaltyPointsToRedeem: loyaltyAmount,
  });

  if (confirmedOrder) {
    const trackingSteps = [
      { key: 'confirmed', label: 'Order Confirmed' },
      { key: 'packing', label: 'Packing Fresh Items' },
      { key: 'out_for_delivery', label: 'Out for Delivery' },
      { key: 'delivered', label: 'Delivered' },
    ];

    return (
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-[#E5E2D8] bg-white p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4 border-b border-[#E5E2D8] pb-5">
            <CheckCircle2 className="h-8 w-8 text-[#0D6E4E] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-[#0D6E4E]">
                {confirmedOrder.paymentModeLabel} · {confirmedOrder.paymentMethod}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#14241D]">
                Order {confirmedOrder.id} Confirmed
              </h1>
              <p className="mt-1 text-sm text-[#54655D]">
                Estimated arrival in {confirmedOrder.estimatedMinutes} minutes to {confirmedOrder.area}.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E2D8] bg-[#FAF9F5] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#14241D]">
                <Truck className="h-4 w-4 text-[#0D6E4E]" />
                Simulated Delivery Tracking
              </span>
              <span className="text-[#54655D]">Demo logistics timeline</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {trackingSteps.map((step, idx) => (
                <div
                  key={step.key}
                  className={`rounded-lg border p-2.5 text-xs ${
                    idx === 0
                      ? 'border-[#0D6E4E] bg-white font-semibold text-[#0D6E4E]'
                      : 'border-[#E5E2D8] bg-white/60 text-[#54655D]'
                  }`}
                >
                  0{idx + 1}. {step.label}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <p className="font-semibold text-[#14241D]">Delivery Address</p>
            <p className="text-[#54655D]">{confirmedOrder.addressText}</p>
          </div>

          <div className="border-t border-[#E5E2D8] pt-4 space-y-2 text-sm">
            {confirmedOrder.items.map((item) => (
              <div key={item.productId} className="flex justify-between text-[#54655D]">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span className="font-mono-num text-[#14241D]">₹{item.lineTotal}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[#E5E2D8] pt-2 font-bold text-[#14241D]">
              <span>Total Paid ({confirmedOrder.paymentMethod})</span>
              <span className="font-mono-num">₹{confirmedOrder.total}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onViewOrders}
              className="rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09543B]"
            >
              View Order History
            </button>
            <button
              type="button"
              onClick={onBackToShop}
              className="rounded-lg border border-[#E5E2D8] bg-white px-5 py-2.5 text-sm font-semibold text-[#14241D] hover:bg-[#F3F1EA]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-[#E5E2D8] bg-white p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#14241D]">
            Sign in to complete checkout
          </h1>
          <p className="text-sm text-[#54655D]">
            Your cart items are preserved. Sign in with a customer account or use our instant workshop demo customer sign-in.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={onRequireAuth}
              className="rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09543B]"
            >
              Go to Sign In
            </button>
            <button
              type="button"
              onClick={onBackToShop}
              className="rounded-lg border border-[#E5E2D8] px-5 py-2.5 text-sm font-semibold text-[#14241D]"
            >
              Back to Catalog
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (cart.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-[#E5E2D8] bg-white p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#14241D]">Your bag is empty</h1>
          <button
            type="button"
            onClick={onBackToShop}
            className="rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Browse Groceries
          </button>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const chosenAddr = user.addresses.find((a) => a.id === selectedAddressId);
    const addressText =
      chosenAddr && selectedAddressId !== 'custom'
        ? `${chosenAddr.line1}, ${chosenAddr.area}, Bengaluru ${chosenAddr.pincode}`
        : `${customLine.trim()}, ${area}, Bengaluru ${customPincode.trim()}`;

    if (selectedAddressId === 'custom' && (!customLine.trim() || !customPincode.trim())) {
      setError('Enter your street address and pincode.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        area: chosenAddr && selectedAddressId !== 'custom' ? chosenAddr.area : area,
        addressText,
        paymentMethod,
        redeemLoyalty,
      });
      setConfirmedOrder(order);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14241D]">
            Checkout &amp; Dispatch
          </h1>
          <p className="text-sm text-[#54655D]">
            Demo payment mode active — no real payment gateway charge occurs.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToShop}
          className="text-sm font-medium text-[#0D6E4E] hover:underline"
        >
          Return to shop
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {/* Address selection */}
          <div className="rounded-xl border border-[#E5E2D8] bg-white p-5 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#14241D]">
              <MapPin className="h-4 w-4 text-[#0D6E4E]" />
              Delivery Address
            </h2>

            <div className="space-y-2.5">
              {user.addresses.map((addr) => (
                <label
                  key={addr.id}
                  className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer ${
                    selectedAddressId === addr.id
                      ? 'border-[#0D6E4E] bg-[#0D6E4E]/5'
                      : 'border-[#E5E2D8]'
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryAddress"
                    checked={selectedAddressId === addr.id}
                    onChange={() => setSelectedAddressId(addr.id)}
                    className="mt-1 accent-[#0D6E4E]"
                  />
                  <div className="text-sm">
                    <p className="font-semibold text-[#14241D]">{addr.label}</p>
                    <p className="text-[#54655D]">
                      {addr.line1}, {addr.area}, Bengaluru {addr.pincode}
                    </p>
                  </div>
                </label>
              ))}

              <label
                className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer ${
                  selectedAddressId === 'custom'
                    ? 'border-[#0D6E4E] bg-[#0D6E4E]/5'
                    : 'border-[#E5E2D8]'
                }`}
              >
                <input
                  type="radio"
                  name="deliveryAddress"
                  checked={selectedAddressId === 'custom'}
                  onChange={() => setSelectedAddressId('custom')}
                  className="mt-1 accent-[#0D6E4E]"
                />
                <span className="text-sm font-semibold text-[#14241D]">
                  Use a different address
                </span>
              </label>
            </div>

            {selectedAddressId === 'custom' && (
              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="custom-address-line" className="block text-xs font-medium text-[#54655D] mb-1">
                    Flat / Street Address
                  </label>
                  <input
                    id="custom-address-line"
                    type="text"
                    value={customLine}
                    onChange={(e) => setCustomLine(e.target.value)}
                    placeholder="House / Apt number, Road"
                    className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="custom-area" className="block text-xs font-medium text-[#54655D] mb-1">
                    Area
                  </label>
                  <select
                    id="custom-area"
                    value={area}
                    onChange={(e) => setArea(e.target.value as DeliveryArea)}
                    className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
                  >
                    {DELIVERY_AREAS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="custom-pin" className="block text-xs font-medium text-[#54655D] mb-1">
                    Pincode
                  </label>
                  <input
                    id="custom-pin"
                    type="text"
                    value={customPincode}
                    onChange={(e) => setCustomPincode(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm font-mono-num"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Demo Payment Method */}
          <div className="rounded-xl border border-[#E5E2D8] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#14241D]">
                <CreditCard className="h-4 w-4 text-[#0D6E4E]" />
                Payment Method (Demo Mode)
              </h2>
              <span className="text-xs text-[#54655D]">Simulated checkout</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(['Demo UPI', 'Demo Card', 'Cash on Delivery'] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`rounded-lg border px-3 py-3 text-left text-sm font-medium transition-colors ${
                    paymentMethod === method
                      ? 'border-[#0D6E4E] bg-[#0D6E4E]/5 text-[#0D6E4E]'
                      : 'border-[#E5E2D8] text-[#14241D] hover:bg-[#FAF9F5]'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>

            {user.loyaltyPoints > 0 && (
              <label className="flex items-center gap-2.5 pt-2 text-sm text-[#14241D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={redeemLoyalty}
                  onChange={(e) => setRedeemLoyalty(e.target.checked)}
                  className="accent-[#0D6E4E]"
                />
                <span>
                  Redeem {Math.min(user.loyaltyPoints, 100)} loyalty points (save ₹
                  {Math.min(user.loyaltyPoints, 100)})
                </span>
              </label>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[#E5E2D8] bg-white p-5 space-y-4 sticky top-24">
            <h2 className="font-display text-lg font-semibold text-[#14241D]">
              Order Summary
            </h2>
            <ul className="divide-y divide-[#E5E2D8] text-sm">
              {cart.map((c) => {
                const p = productMap.get(c.productId);
                if (!p) return null;
                return (
                  <li key={p.id} className="flex justify-between py-2.5 text-[#54655D]">
                    <span>
                      {p.name} × {c.quantity}
                    </span>
                    <span className="font-mono-num text-[#14241D]">₹{p.price * c.quantity}</span>
                  </li>
                );
              })}
            </ul>

            <div className="space-y-1.5 border-t border-[#E5E2D8] pt-3 text-sm">
              <div className="flex justify-between text-[#54655D]">
                <span>Subtotal</span>
                <span className="font-mono-num text-[#14241D]">₹{totals.subtotal}</span>
              </div>
              <div className="flex justify-between text-[#54655D]">
                <span>Delivery Fee</span>
                <span className="font-mono-num text-[#14241D]">
                  {totals.deliveryFee === 0 ? 'Free' : `₹${totals.deliveryFee}`}
                </span>
              </div>
              {totals.totalDiscount > 0 && (
                <div className="flex justify-between text-[#0D6E4E] font-medium">
                  <span>Discounts {appliedCoupon ? `(${appliedCoupon.code})` : ''}</span>
                  <span className="font-mono-num">-₹{totals.totalDiscount}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5E2D8] pt-2.5 text-base font-bold text-[#14241D]">
                <span>Total</span>
                <span className="font-mono-num">₹{totals.total}</span>
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#0D6E4E] py-3 text-sm font-semibold text-white hover:bg-[#09543B] disabled:opacity-50"
            >
              {submitting ? 'Confirming Demo Order...' : `Confirm Demo Order · ₹${totals.total}`}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-[#54655D]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0D6E4E]" />
              Server-verified stock &amp; DealZone pricing
            </p>
          </div>
        </div>
      </form>
    </section>
  );
}
