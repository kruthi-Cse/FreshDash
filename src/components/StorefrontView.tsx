import { useMemo, useState } from 'react';
import {
  ArrowRight,
  MapPin,
  Minus,
  Plus,
  Search,
  Sparkles,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  DELIVERY_AREAS,
  type CartItem,
  type Category,
  type DeliveryArea,
  type LocalPulseForecast,
  type Offer,
  type Product,
} from '../lib/types';
import { ProductVisual } from './ProductVisual';

interface StorefrontViewProps {
  categories: Category[];
  products: Product[];
  isLoading?: boolean;
  selectedArea: DeliveryArea;
  onSelectArea: (area: DeliveryArea) => void;
  cart: CartItem[];
  onAddToCart: (productId: string, qty?: number) => void;
  onUpdateQty: (productId: string, qty: number) => void;
  localPulseForecasts: LocalPulseForecast[];
  offers: Offer[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenAIStudio: () => void;
  onOpenDealZone: () => void;
}

export function StorefrontView({
  categories,
  products,
  isLoading = false,
  selectedArea,
  onSelectArea,
  cart,
  onAddToCart,
  onUpdateQty,
  localPulseForecasts,
  offers,
  searchQuery,
  onSearchChange,
  onOpenAIStudio,
  onOpenDealZone,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(500);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  const cartMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const item of cart) m.set(item.productId, item.quantity);
    return m;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (p.price > maxPrice) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.categoryName} ${p.description} ${p.searchKeywords.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [products, selectedCategory, maxPrice, searchQuery, sortBy]);

  const localTopItems = useMemo(() => {
    const productById = new Map(products.map((p) => [p.id, p]));
    return localPulseForecasts
      .slice(0, 4)
      .map((f) => ({ forecast: f, product: productById.get(f.productId) }))
      .filter((x): x is { forecast: LocalPulseForecast; product: Product } => Boolean(x.product));
  }, [localPulseForecasts, products]);

  const detailAlternatives = useMemo(() => {
    if (!detailProduct) return [];
    return detailProduct.alternativeIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [detailProduct, products]);

  return (
    <div className="space-y-12 pb-16">
      {/* Section 1: Editorial Hero + Delivery Area & Search Toolbar */}
      <section className="border-b border-[#E5E2D8] bg-[#F3F1EA]/60">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-medium text-[#0D6E4E] tracking-wide">
                  Bengaluru Hyperlocal Harvest · 18-minute dispatch
                </p>
                <h1 className="font-display text-4xl font-bold tracking-tight text-[#14241D] sm:text-5xl leading-[1.08]">
                  Fresh groceries. Smarter shopping. Better savings.
                </h1>
                <p className="max-w-xl text-base text-[#54655D] leading-relaxed">
                  Direct-from-estate produce, small-batch creamery staples, and pantry essentials
                  paired with FreshDash AI meal planning and LocalPulse demand forecasting.
                </p>
              </div>

              {/* Delivery Area + Catalog Search Controls */}
              <div className="space-y-3 rounded-xl border border-[#E5E2D8] bg-white p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label htmlFor="delivery-area-select" className="block text-xs font-medium text-[#54655D] mb-1">
                      Delivery Area
                    </label>
                    <div className="relative flex items-center">
                      <MapPin className="pointer-events-none absolute left-3 h-4 w-4 text-[#0D6E4E]" aria-hidden="true" />
                      <select
                        id="delivery-area-select"
                        value={selectedArea}
                        onChange={(e) => onSelectArea(e.target.value as DeliveryArea)}
                        className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] py-2.5 pl-9 pr-3 text-sm font-medium text-[#14241D] focus:border-[#0D6E4E] focus:outline-none"
                      >
                        {DELIVERY_AREAS.map((area) => (
                          <option key={area} value={area}>
                            {area}, Bengaluru
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="sm:col-span-7">
                    <label htmlFor="catalog-search-input" className="block text-xs font-medium text-[#54655D] mb-1">
                      Search FreshDash Catalog
                    </label>
                    <div className="relative flex items-center">
                      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#54655D]" aria-hidden="true" />
                      <input
                        id="catalog-search-input"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search paneer, sourdough, basmati, apples..."
                        className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] py-2.5 pl-9 pr-3 text-sm text-[#14241D] placeholder:text-[#7D8C84] focus:border-[#0D6E4E] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#E5E2D8]">
                  <button
                    type="button"
                    onClick={onOpenAIStudio}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E4E] hover:underline whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Ask FreshDash AI for recipes &amp; meal plans
                  </button>
                  <button
                    type="button"
                    onClick={onOpenDealZone}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] hover:underline whitespace-nowrap"
                  >
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                    {isLoading && offers.length === 0
                      ? 'Explore DealZone offers'
                      : `${offers.length} active DealZone offers`}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] overflow-hidden rounded-2xl border border-[#E5E2D8] bg-[#EAE6DA]">
                <img
                  src="/src/assets/images/hero_freshdash_harvest_1796390269090.jpg"
                  alt="FreshDash organic tomatoes, spinach, sourdough bread, paneer, and farm milk on linen table"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14241D]/85 via-[#14241D]/35 to-transparent p-5 text-white">
                  <p className="text-xs font-medium text-[#D9F99D]">
                    LocalPulse · {selectedArea} Morning Dispatch
                  </p>
                  <p className="mt-1 text-sm font-medium text-white/95">
                    Free delivery on orders ₹499+ · Zero-plastic farm crates
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: 5 Original Categories + LocalPulse Hyperlocal Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#14241D]">
                Shop by Harvest Category
              </h2>
              <p className="text-sm text-[#54655D]">
                Original FreshDash partner farms, creameries, and spice mills.
              </p>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-semibold text-[#0D6E4E] hover:underline whitespace-nowrap"
              >
                Show all categories
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'all' : cat.id)}
                  className={`group text-left rounded-xl border transition-all overflow-hidden bg-white ${
                    active
                      ? 'border-[#0D6E4E] ring-2 ring-[#0D6E4E]/20'
                      : 'border-[#E5E2D8] hover:border-[#0D6E4E]/50'
                  }`}
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F3F1EA]">
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3">
                    <p className="font-semibold text-sm text-[#14241D] truncate">{cat.name}</p>
                    <p className="mt-0.5 text-xs text-[#54655D] line-clamp-1">{cat.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* LocalPulse Hyperlocal Intelligence Strip */}
        <div className="rounded-2xl border border-[#E5E2D8] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E2D8] pb-4 mb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D6E4E]">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                <span>LocalPulse · Popular in {selectedArea}</span>
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-[#14241D]">
                Hyperlocal Demand Trends
              </h2>
              <p className="text-xs text-[#54655D] mt-0.5">
                Aggregated area demand &amp; simulated 7-day forecast (privacy-safe; no individual histories).
              </p>
            </div>
            <span className="text-xs text-[#54655D] font-mono-num">
              Synthetic baseline · {selectedArea}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {localTopItems.map(({ forecast, product }) => {
              const qtyInCart = cartMap.get(product.id) ?? 0;
              return (
                <div
                  key={product.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E5E2D8] bg-[#FAF9F5] p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#54655D]">
                      <span className="truncate">{product.brand}</span>
                      <span className="font-mono-num font-medium text-[#0D6E4E]">
                        {forecast.predictedDemand7d} est. / 7d
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-semibold text-sm text-[#14241D]">
                      {product.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#54655D]">
                      {product.unit} · {forecast.confidencePct}% confidence · {forecast.trendDirection}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#E5E2D8]">
                    <span className="font-mono-num text-sm font-semibold text-[#14241D]">
                      ₹{product.price}
                    </span>
                    {qtyInCart > 0 ? (
                      <div className="inline-flex items-center gap-2 rounded-lg border border-[#0D6E4E] bg-white px-2 py-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, qtyInCart - 1)}
                          aria-label={`Decrease ${product.name} quantity`}
                          className="text-[#0D6E4E] p-0.5"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-mono-num text-xs font-semibold text-[#14241D]">{qtyInCart}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, qtyInCart + 1)}
                          aria-label={`Increase ${product.name} quantity`}
                          className="text-[#0D6E4E] p-0.5"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={product.stock === 0}
                        onClick={() => onAddToCart(product.id, 1)}
                        className="rounded-lg bg-[#0D6E4E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#09543B] disabled:opacity-40 whitespace-nowrap"
                      >
                        {product.stock > 0 ? 'Add' : 'Out'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Main Filterable Catalog Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E2D8] pb-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#14241D]">
              FreshDash Catalog
            </h2>
            <p className="text-sm text-[#54655D]">
              {isLoading && products.length === 0
                ? 'Loading FreshDash harvest catalog...'
                : `Showing ${filteredProducts.length} of ${products.length} original items`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label htmlFor="price-filter" className="text-xs font-medium text-[#54655D] whitespace-nowrap">
                Max Price: <span className="font-mono-num font-semibold text-[#14241D]">₹{maxPrice}</span>
              </label>
              <input
                id="price-filter"
                type="range"
                min={50}
                max={500}
                step={25}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-28 accent-[#0D6E4E]"
              />
            </div>

            <div>
              <label htmlFor="sort-select" className="sr-only">Sort products</label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-lg border border-[#E5E2D8] bg-white px-3 py-2 text-xs font-medium text-[#14241D] focus:border-[#0D6E4E] focus:outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Customer Rating</option>
              </select>
            </div>
          </div>
        </div>

        {isLoading && products.length === 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-xl border border-[#E5E2D8] bg-white"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E2D8] bg-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-[#14241D]">
              No matching groceries found
            </p>
            <p className="mt-1 text-sm text-[#54655D]">
              Try clearing your search term or raising the price filter.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setSelectedCategory('all');
                setMaxPrice(500);
              }}
              className="mt-4 rounded-lg bg-[#0D6E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09543B]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const qtyInCart = cartMap.get(product.id) ?? 0;
              const hasDiscount = product.originalPrice > product.price;
              const stockLabel =
                product.stock === 0
                  ? 'Out of stock'
                  : product.stock <= 10
                    ? `Low stock (${product.stock} left)`
                    : 'In stock';

              return (
                <article
                  key={product.id}
                  className="group flex flex-col justify-between rounded-xl border border-[#E5E2D8] bg-white overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setDetailProduct(product)}
                      className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#0D6E4E]"
                      aria-label={`View details for ${product.name}`}
                    >
                      <ProductVisual
                        illustrationKey={product.illustrationKey}
                        name={product.name}
                        className="aspect-[4/3] w-full border-b border-[#E5E2D8]"
                      />
                    </button>

                    <div className="p-4">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#54655D]">
                        <span className="truncate">{product.brand} · {product.unit}</span>
                        <span className={product.stock === 0 ? 'text-[#B91C1C] font-medium' : 'text-[#54655D]'}>
                          {stockLabel}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDetailProduct(product)}
                        className="mt-1.5 block text-left font-semibold text-base text-[#14241D] hover:text-[#0D6E4E]"
                      >
                        {product.name}
                      </button>

                      <p className="mt-1 text-xs text-[#54655D] line-clamp-2">
                        {product.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[#E5E2D8] px-4 py-3 bg-[#FAF9F5]/60">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-num text-base font-bold text-[#14241D]">
                        ₹{product.price}
                      </span>
                      {hasDiscount && (
                        <span className="font-mono-num text-xs text-[#7D8C84] line-through">
                          ₹{product.originalPrice}
                        </span>
                      )}
                    </div>

                    {qtyInCart > 0 ? (
                      <div className="inline-flex items-center gap-2.5 rounded-lg border border-[#0D6E4E] bg-white px-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, qtyInCart - 1)}
                          aria-label={`Remove one ${product.name}`}
                          className="text-[#0D6E4E] hover:text-[#09543B]"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="font-mono-num text-sm font-semibold text-[#14241D]">
                          {qtyInCart}
                        </span>
                        <button
                          type="button"
                          disabled={qtyInCart >= product.stock}
                          onClick={() => onUpdateQty(product.id, qtyInCart + 1)}
                          aria-label={`Add one more ${product.name}`}
                          className="text-[#0D6E4E] hover:text-[#09543B] disabled:opacity-30"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={product.stock === 0}
                        onClick={() => onAddToCart(product.id, 1)}
                        className="rounded-lg bg-[#0D6E4E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09543B] disabled:bg-[#D1D5DB] disabled:text-[#54655D] whitespace-nowrap"
                      >
                        {product.stock > 0 ? 'Add to Cart' : 'Unavailable'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Product Detail Modal */}
      {detailProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E5E2D8] bg-white p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E2D8] pb-4">
              <div>
                <p className="text-xs font-medium text-[#54655D]">
                  {detailProduct.categoryName} · {detailProduct.brand} · SKU {detailProduct.sku}
                </p>
                <h3 id="pdp-title" className="mt-1 font-display text-2xl font-bold text-[#14241D]">
                  {detailProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                aria-label="Close product details"
                className="rounded-lg border border-[#E5E2D8] p-2 text-[#54655D] hover:bg-[#F3F1EA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <ProductVisual
                illustrationKey={detailProduct.illustrationKey}
                name={detailProduct.name}
                imageUrl={detailProduct.imageUrl}
                mode="photo"
                className="aspect-[4/3] rounded-xl border border-[#E5E2D8]"
              />
              <div className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <p className="text-sm text-[#54655D] leading-relaxed">
                    {detailProduct.description}
                  </p>
                  <div className="text-xs text-[#54655D] space-y-1">
                    <p>Pack size: <span className="font-semibold text-[#14241D]">{detailProduct.unit}</span></p>
                    <p>Typical shelf life: <span className="font-semibold text-[#14241D]">{detailProduct.expiryDays} days</span></p>
                    <p>Availability: <span className="font-semibold text-[#14241D]">{detailProduct.stock} units in {selectedArea}</span></p>
                  </div>
                </div>

                <div className="border-t border-[#E5E2D8] pt-4 flex items-center justify-between">
                  <div>
                    <span className="font-mono-num text-2xl font-bold text-[#14241D]">
                      ₹{detailProduct.price}
                    </span>
                    {detailProduct.originalPrice > detailProduct.price && (
                      <span className="ml-2 font-mono-num text-sm text-[#7D8C84] line-through">
                        ₹{detailProduct.originalPrice}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={detailProduct.stock === 0}
                    onClick={() => {
                      onAddToCart(detailProduct.id, 1);
                      setDetailProduct(null);
                    }}
                    className="rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09543B] disabled:opacity-40"
                  >
                    {detailProduct.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                  </button>
                </div>
              </div>
            </div>

            {detailAlternatives.length > 0 && (
              <div className="mt-6 border-t border-[#E5E2D8] pt-4">
                <p className="text-xs font-semibold text-[#54655D] mb-3">
                  Smart Alternatives &amp; Pairings
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {detailAlternatives.map((alt) => (
                    <div
                      key={alt.id}
                      className="flex items-center justify-between rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] p-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#14241D]">{alt.name}</p>
                        <p className="text-xs text-[#54655D]">
                          {alt.unit} · <span className="font-mono-num">₹{alt.price}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={alt.stock === 0}
                        onClick={() => onAddToCart(alt.id, 1)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#0D6E4E] px-3 py-1.5 text-xs font-semibold text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white"
                      >
                        Add <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
