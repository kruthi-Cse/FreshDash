import { useState } from 'react';
import { Minus, Plus, Tag, Trash2, X } from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  calculateOrderTotals,
} from '../lib/pricing';
import type {
  CartItem,
  DeliveryArea,
  Offer,
  Product,
} from '../lib/types';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  selectedArea: DeliveryArea;
  offers: Offer[];
  appliedCoupon: { code: string; discountAmount: number; reason: string } | null;
  onApplyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  onClearCoupon: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onAddToCart: (productId: string, qty?: number) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  products,
  selectedArea,
  offers,
  appliedCoupon,
  onApplyCoupon,
  onClearCoupon,
  onUpdateQty,
  onAddToCart,
  onProceedToCheckout,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  if (!open) return null;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const detailedItems = cart
    .map((item) => ({ item, product: productMap.get(item.productId) }))
    .filter((x): x is { item: CartItem; product: Product } => Boolean(x.product));

  const totals = calculateOrderTotals({
    items: cart,
    products,
    discountAmount: appliedCoupon?.discountAmount ?? 0,
  });

  const amountToFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - totals.subtotal);

  // Suggest alternatives if any cart item has low stock (<= 10)
  const lowStockItem = detailedItems.find((d) => d.product.stock <= 10);
  const alternativeProduct = lowStockItem
    ? lowStockItem.product.alternativeIds
        .map((id) => productMap.get(id))
        .find((p) => p && p.stock > 10)
    : undefined;

  const handleApply = async (codeToTry: string) => {
    if (!codeToTry.trim()) return;
    setValidating(true);
    setCouponFeedback(null);
    const res = await onApplyCoupon(codeToTry.trim().toUpperCase());
    setValidating(false);
    setCouponFeedback(res.message);
    if (res.ok) setCouponInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#FAF9F5] border-l border-[#E5E2D8]">
        <div className="flex items-center justify-between border-b border-[#E5E2D8] bg-white px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#14241D]">
              Your FreshDash Bag
            </h2>
            <p className="text-xs text-[#54655D]">
              Delivering to {selectedArea}, Bengaluru
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping cart"
            className="rounded-lg border border-[#E5E2D8] p-2 text-[#54655D] hover:bg-[#F3F1EA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {detailedItems.length === 0 ? (
            <div className="rounded-xl border border-[#E5E2D8] bg-white p-8 text-center">
              <p className="font-display text-base font-semibold text-[#14241D]">
                Your bag is empty
              </p>
              <p className="mt-1 text-xs text-[#54655D]">
                Add fresh produce, creamery picks, or let FreshDash AI build your list.
              </p>
            </div>
          ) : (
            <>
              {/* Free delivery progress */}
              <div className="rounded-xl border border-[#E5E2D8] bg-white p-3.5">
                <p className="text-xs font-medium text-[#14241D]">
                  {amountToFreeDelivery === 0
                    ? 'Unlocked free 18-minute delivery on this order.'
                    : `Add ₹${amountToFreeDelivery} more to unlock free delivery (save ₹29).`}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE6DA]">
                  <div
                    className="h-full bg-[#0D6E4E] transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((totals.subtotal / FREE_DELIVERY_THRESHOLD) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Cart Items */}
              <ul className="space-y-3">
                {detailedItems.map(({ item, product }) => (
                  <li
                    key={product.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E2D8] bg-white p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#14241D]">
                        {product.name}
                      </p>
                      <p className="text-xs text-[#54655D]">
                        {product.unit} · <span className="font-mono-num">₹{product.price}</span> each
                      </p>
                      {item.quantity >= product.stock && (
                        <p className="mt-0.5 text-[11px] font-medium text-[#B45309]">
                          Max available stock reached ({product.stock})
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center gap-2 rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-2 py-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${product.name}`}
                          className="text-[#14241D] p-0.5"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-mono-num text-xs font-semibold text-[#14241D]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= product.stock}
                          onClick={() => onUpdateQty(product.id, item.quantity + 1)}
                          aria-label={`Increase quantity of ${product.name}`}
                          className="text-[#14241D] p-0.5 disabled:opacity-30"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(product.id, 0)}
                        aria-label={`Remove ${product.name} from cart`}
                        className="p-1.5 text-[#7D8C84] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {alternativeProduct && (
                <div className="rounded-xl border border-[#E5E2D8] bg-[#F3F1EA] p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#14241D]">
                      Alternative backup suggestion
                    </p>
                    <p className="text-xs text-[#54655D]">
                      {alternativeProduct.name} ({alternativeProduct.unit}) · ₹{alternativeProduct.price}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddToCart(alternativeProduct.id, 1)}
                    className="rounded-lg border border-[#0D6E4E] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white whitespace-nowrap"
                  >
                    Add backup
                  </button>
                </div>
              )}

              {/* DealZone Coupon Section */}
              <div className="rounded-xl border border-[#E5E2D8] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14241D]">
                    <Tag className="h-3.5 w-3.5 text-[#0D6E4E]" />
                    DealZone Coupon
                  </span>
                  {appliedCoupon && (
                    <button
                      type="button"
                      onClick={onClearCoupon}
                      className="text-xs font-medium text-[#B91C1C] hover:underline"
                    >
                      Remove {appliedCoupon.code}
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. FIRST15, SAVE50)"
                    aria-label="Coupon code"
                    className="flex-1 rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-xs font-mono-num text-[#14241D] focus:border-[#0D6E4E] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={validating || !couponInput.trim()}
                    onClick={() => handleApply(couponInput)}
                    className="rounded-lg bg-[#14241D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D6E4E] disabled:opacity-40"
                  >
                    {validating ? 'Checking...' : 'Apply'}
                  </button>
                </div>

                {appliedCoupon && (
                  <p className="text-xs font-medium text-[#0D6E4E]">
                    {appliedCoupon.reason}
                  </p>
                )}
                {couponFeedback && !appliedCoupon && (
                  <p className="text-xs font-medium text-[#B45309]">{couponFeedback}</p>
                )}

                <div className="pt-1 flex flex-wrap gap-2">
                  {offers.slice(0, 3).map((offer) => (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => handleApply(offer.code)}
                      className="rounded-md border border-[#E5E2D8] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-mono-num font-medium text-[#14241D] hover:border-[#0D6E4E]"
                    >
                      Use {offer.code}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {detailedItems.length > 0 && (
          <div className="border-t border-[#E5E2D8] bg-white p-5 space-y-3">
            <div className="space-y-1.5 text-sm">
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
                  <span>DealZone Savings</span>
                  <span className="font-mono-num">-₹{totals.totalDiscount}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5E2D8] pt-2 text-base font-bold text-[#14241D]">
                <span>Total Payable</span>
                <span className="font-mono-num">₹{totals.total}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full rounded-lg bg-[#0D6E4E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#09543B]"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
