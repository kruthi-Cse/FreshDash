import { useState } from 'react';
import { Check, Copy, Sparkles, Tag, TrendingUp } from 'lucide-react';
import type { DeliveryArea, LocalPulseForecast, Offer, Product } from '../lib/types';

interface DealZoneViewProps {
  selectedArea: DeliveryArea;
  offers: Offer[];
  products: Product[];
  localPulseForecasts: LocalPulseForecast[];
  onApplyOfferToCart: (code: string) => Promise<{ ok: boolean; message: string }>;
  onAddProduct: (productId: string) => void;
}

export function DealZoneView({
  selectedArea,
  offers,
  products,
  localPulseForecasts,
  onApplyOfferToCart,
  onAddProduct,
}: DealZoneViewProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [applyStatus, setApplyStatus] = useState<{ code: string; message: string; ok: boolean } | null>(null);

  const handleCopy = (code: string) => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(code);
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleApply = async (code: string) => {
    const res = await onApplyOfferToCart(code);
    setApplyStatus({ code, message: res.message, ok: res.ok });
  };

  const discountedProducts = products.filter((p) => p.originalPrice > p.price).slice(0, 6);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <div className="border-b border-[#E5E2D8] pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#B45309]">
            FreshDash DealZone · {selectedArea}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#14241D]">
            Fresh deals, happy savings!
          </h1>
          <p className="mt-1 text-sm text-[#54655D]">
            Transparent, server-validated promotions calibrated to local harvest availability and zero-waste markdowns.
          </p>
        </div>
        <span className="text-xs text-[#54655D]">
          Genuine original &amp; offer prices · No artificial timers
        </span>
      </div>

      {applyStatus && (
        <div
          className={`rounded-xl border p-4 text-sm font-medium ${
            applyStatus.ok
              ? 'border-[#0D6E4E]/30 bg-[#0D6E4E]/5 text-[#0D6E4E]'
              : 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
          }`}
        >
          {applyStatus.code}: {applyStatus.message}
        </div>
      )}

      {/* Active Smart Offers Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {offers.map((offer) => {
          const areaRestricted =
            offer.eligibleAreas &&
            offer.eligibleAreas.length > 0 &&
            !offer.eligibleAreas.includes(selectedArea);

          return (
            <article
              key={offer.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#54655D]">
                  <span>{offer.tagline}</span>
                  <span className="font-mono-num">Min ₹{offer.minOrderValue}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#14241D]">
                  {offer.title}
                </h2>
                <p className="text-sm text-[#54655D] leading-relaxed">
                  {offer.description}
                </p>
                {offer.aiRecommendedReason && (
                  <p className="flex items-start gap-1.5 pt-1 text-xs text-[#0D6E4E]">
                    <Sparkles className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{offer.aiRecommendedReason}</span>
                  </p>
                )}
                {areaRestricted && (
                  <p className="text-xs font-medium text-[#B45309]">
                    Valid in: {offer.eligibleAreas?.join(', ')} (currently viewing {selectedArea})
                  </p>
                )}
              </div>

              <div className="border-t border-[#E5E2D8] pt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleCopy(offer.code)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#0D6E4E] bg-[#FAF9F5] px-3 py-1.5 font-mono-num text-xs font-semibold text-[#0D6E4E]"
                >
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  {offer.code}
                  {copiedCode === offer.code ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3 w-3 opacity-70" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleApply(offer.code)}
                  className="rounded-lg bg-[#0D6E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09543B] whitespace-nowrap"
                >
                  Apply to Cart
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Price-drop staples & LocalPulse connection */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E2D8] bg-white p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#14241D]">
            Direct Harvest Price Drops
          </h2>
          <div className="divide-y divide-[#E5E2D8]">
            {discountedProducts.map((p) => {
              const saveAmt = p.originalPrice - p.price;
              return (
                <div key={p.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="font-semibold text-sm text-[#14241D]">{p.name}</p>
                    <p className="text-xs text-[#54655D]">
                      {p.brand} · {p.unit} · Save ₹{saveAmt}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="font-mono-num text-sm font-bold text-[#14241D]">
                        ₹{p.price}
                      </span>
                      <span className="ml-1.5 font-mono-num text-xs text-[#7D8C84] line-through">
                        ₹{p.originalPrice}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={p.stock === 0}
                      onClick={() => onAddProduct(p.id)}
                      className="rounded-lg border border-[#0D6E4E] px-3 py-1.5 text-xs font-semibold text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white"
                    >
                      Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#E5E2D8] bg-[#F3F1EA] p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D6E4E]">
            <TrendingUp className="h-4 w-4" />
            <span>LocalPulse · {selectedArea} Demand Signals</span>
          </div>
          <h2 className="font-display text-xl font-bold text-[#14241D]">
            Why these offers are active here
          </h2>
          <p className="text-xs text-[#54655D] leading-relaxed">
            DealZone pairs LocalPulse 7-day demand predictions with perishable harvest windows to offer genuine markdowns without inflated MRPs.
          </p>
          <ul className="space-y-2.5 pt-2">
            {localPulseForecasts.slice(0, 4).map((f) => (
              <li
                key={f.productId}
                className="flex items-center justify-between rounded-xl border border-[#E5E2D8] bg-white px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#14241D]">{f.productName}</p>
                  <p className="text-[#54655D]">{f.categoryName} · {f.trendDirection}</p>
                </div>
                <span className="font-mono-num font-semibold text-[#0D6E4E]">
                  {f.predictedDemand7d} est.
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
