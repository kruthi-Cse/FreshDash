import { useEffect, useState } from 'react';
import {
  BarChart3,
  Boxes,
  Map,
  PackageCheck,
  Plus,
  Shield,
  Tag,
} from 'lucide-react';
import {
  DELIVERY_AREAS,
  type Category,
  type DeliveryArea,
  type LocalPulseForecast,
  type Offer,
  type Order,
  type OrderStatus,
  type Product,
  type PublicUser,
} from '../lib/types';

interface AdminOverviewData {
  totalOrders: number;
  totalSales: number;
  totalCustomers: number;
  lowStockCount: number;
  totalRedemptions: number;
  aiStats: {
    chatQueries: number;
    mealPlansGenerated: number;
    budgetPlansGenerated: number;
    voiceCommandsParsed: number;
  };
  orders: Order[];
  offers: Offer[];
  products: Product[];
  categories: Category[];
  customers: PublicUser[];
  forecasts: LocalPulseForecast[];
  areaSummary: {
    area: DeliveryArea;
    predictedTotal: number;
    actualTotal: number;
    topProduct: string;
    restockAlerts: number;
  }[];
}

interface AdminDashboardViewProps {
  token: string | null;
  user: PublicUser | null;
  onCatalogRefresh: () => Promise<void>;
  onGoToAccount: () => void;
}

type AdminTab = 'localpulse' | 'inventory' | 'orders' | 'offers';

const BENGALURU_GEO_POSITIONS: Record<DeliveryArea, { x: number; y: number }> = {
  Malleshwaram: { x: 92, y: 74 },
  Indiranagar: { x: 245, y: 72 },
  Whitefield: { x: 398, y: 92 },
  Jayanagar: { x: 100, y: 222 },
  Koramangala: { x: 245, y: 218 },
  'HSR Layout': { x: 386, y: 230 },
};

export function AdminDashboardView({
  token,
  user,
  onCatalogRefresh,
  onGoToAccount,
}: AdminDashboardViewProps) {
  const [tab, setTab] = useState<AdminTab>('localpulse');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedArea, setSelectedArea] = useState<DeliveryArea>('Indiranagar');

  // New product form
  const [newProdName, setNewProdName] = useState('');
  const [newProdBrand, setNewProdBrand] = useState('Verdant Valley Farms');
  const [newProdCategory, setNewProdCategory] = useState('cat-produce');
  const [newProdUnit, setNewProdUnit] = useState('250 g');
  const [newProdPrice, setNewProdPrice] = useState('85');
  const [newProdStock, setNewProdStock] = useState('30');

  // New offer form
  const [offerCode, setOfferCode] = useState('');
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerType, setOfferType] = useState<'percentage' | 'fixed'>('fixed');
  const [offerValue, setOfferValue] = useState('40');
  const [offerMin, setOfferMin] = useState('350');

  const fetchOverview = async (authToken: string, signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
        signal,
      });
      const json = (await res.json()) as AdminOverviewData & { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to load admin overview.');
      setData(json);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token || user?.role !== 'admin') return;
    const controller = new AbortController();
    void fetchOverview(token, controller.signal);
    return () => {
      controller.abort();
    };
  }, [token, user?.role]);

  if (!user || user.role !== 'admin' || !token) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-[#E5E2D8] bg-white p-8 space-y-4">
          <Shield className="mx-auto h-8 w-8 text-[#0D6E4E]" />
          <h1 className="font-display text-2xl font-bold text-[#14241D]">
            Admin Privileges Required
          </h1>
          <p className="text-sm text-[#54655D]">
            Sign in with an Admin account (or claim the workshop admin password on the Account page) to access LocalPulse forecasting, inventory, and DealZone management.
          </p>
          <button
            type="button"
            onClick={onGoToAccount}
            className="rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go to Account &amp; Admin Setup
          </button>
        </div>
      </section>
    );
  }

  if (loading && !data) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10">
        <p className="text-sm text-[#54655D]">Loading FreshDash operations console...</p>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {error || 'Unable to load admin data.'}
        </div>
      </section>
    );
  }

  const areaForecasts = data.forecasts.filter((f) => f.area === selectedArea);
  const maxAreaPredicted = Math.max(1, ...data.areaSummary.map((a) => a.predictedTotal));

  const handleStockAdjust = async (productId: string, nextStock: number) => {
    await fetch(`/api/admin/products/${productId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ stock: Math.max(0, nextStock) }),
    });
    await Promise.all([fetchOverview(token), onCatalogRefresh()]);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    await fetch('/api/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: newProdName,
        brand: newProdBrand,
        categoryId: newProdCategory,
        unit: newProdUnit,
        price: Number(newProdPrice) || 80,
        stock: Number(newProdStock) || 25,
        description: `Fresh ${newProdName} sourced directly for FreshDash hubs.`,
      }),
    });
    setNewProdName('');
    await Promise.all([fetchOverview(token), onCatalogRefresh()]);
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    await fetchOverview(token);
  };

  const handleToggleOffer = async (offerId: string) => {
    await fetch(`/api/admin/offers/${offerId}/toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    await Promise.all([fetchOverview(token), onCatalogRefresh()]);
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerCode.trim() || !offerTitle.trim()) return;
    await fetch('/api/admin/offers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        code: offerCode,
        title: offerTitle,
        description: offerDesc || `${offerTitle} on FreshDash orders.`,
        discountType: offerType,
        discountValue: Number(offerValue) || 25,
        minOrderValue: Number(offerMin) || 299,
      }),
    });
    setOfferCode('');
    setOfferTitle('');
    setOfferDesc('');
    await Promise.all([fetchOverview(token), onCatalogRefresh()]);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header + Segmented Navigation */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E2D8] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#0D6E4E]">
            FreshDash Operations &amp; LocalPulse Intelligence
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#14241D]">
            Admin Command Console
          </h1>
          <p className="mt-1 text-xs text-[#54655D]">
            Simulated workshop demand baselines combined with live order, search, and DealZone telemetry.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl bg-[#F3F1EA] p-1 border border-[#E5E2D8]">
          {[
            { id: 'localpulse', label: 'LocalPulse & Analytics', icon: BarChart3 },
            { id: 'inventory', label: 'Products & Inventory', icon: Boxes },
            { id: 'orders', label: 'Orders', icon: PackageCheck },
            { id: 'offers', label: 'DealZone Offers', icon: Tag },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                  active ? 'bg-white text-[#0D6E4E]' : 'text-[#54655D] hover:text-[#14241D]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: 'Total Sales (Demo)', value: `₹${data.totalSales}` },
          { label: 'Total Orders', value: String(data.totalOrders) },
          { label: 'Registered Customers', value: String(data.totalCustomers) },
          { label: 'Low-Stock SKUs', value: String(data.lowStockCount) },
          { label: 'DealZone Redemptions', value: String(data.totalRedemptions) },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[#E5E2D8] bg-white p-4">
            <p className="text-xs text-[#54655D]">{kpi.label}</p>
            <p className="mt-1 font-mono-num text-2xl font-bold text-[#14241D]">{kpi.value}</p>
          </div>
        ))}
      </div>

      {tab === 'localpulse' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Interactive Bengaluru Geographic Demand Heatmap */}
            <div className="lg:col-span-6 rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#14241D]">
                    <Map className="h-4 w-4 text-[#0D6E4E]" />
                    Bengaluru Area Demand Heatmap
                  </h2>
                  <p className="text-xs text-[#54655D]">
                    Click any zone node to inspect 7-day SKU demand predictions (synthetic demo baseline).
                  </p>
                </div>
              </div>

              <svg
                viewBox="0 0 480 320"
                className="w-full rounded-xl border border-[#E5E2D8] bg-[#FAF9F5]"
                role="img"
                aria-label="Interactive Bengaluru hyperlocal demand heatmap"
              >
                {/* Subtle Bengaluru grid arcs */}
                <circle cx="240" cy="155" r="55" fill="none" stroke="#E5E2D8" strokeDasharray="4 4" />
                <circle cx="240" cy="155" r="115" fill="none" stroke="#E5E2D8" strokeDasharray="4 4" />
                <circle cx="240" cy="155" r="175" fill="none" stroke="#E5E2D8" strokeDasharray="4 4" />

                {data.areaSummary.map((summary) => {
                  const pos = BENGALURU_GEO_POSITIONS[summary.area];
                  const intensity = summary.predictedTotal / maxAreaPredicted;
                  const radius = 22 + Math.round(intensity * 18);
                  const isSelected = selectedArea === summary.area;

                  return (
                    <g
                      key={summary.area}
                      onClick={() => setSelectedArea(summary.area)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={radius + 8}
                        fill="#0D6E4E"
                        fillOpacity={isSelected ? 0.22 : 0.08}
                      />
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={radius}
                        fill={isSelected ? '#0D6E4E' : '#1F6A47'}
                        fillOpacity={0.78}
                        stroke={isSelected ? '#14241D' : '#FFFFFF'}
                        strokeWidth={isSelected ? 2.5 : 1.5}
                      />
                      <text
                        x={pos.x}
                        y={pos.y - 2}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {summary.predictedTotal}
                      </text>
                      <text
                        x={pos.x}
                        y={pos.y + 11}
                        textAnchor="middle"
                        fill="#D9F99D"
                        fontSize="8.5"
                      >
                        7d est
                      </text>
                      <text
                        x={pos.x}
                        y={pos.y + radius + 14}
                        textAnchor="middle"
                        fill="#14241D"
                        fontSize="10.5"
                        fontWeight={isSelected ? '700' : '500'}
                      >
                        {summary.area}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Area-Wise Demand Comparison Chart + AI Usage */}
            <div className="lg:col-span-6 space-y-6">
              <div className="rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#14241D]">
                  Area-Wise 7-Day Demand Comparison
                </h2>
                <div className="space-y-3">
                  {data.areaSummary.map((item) => {
                    const widthPct = Math.round((item.predictedTotal / maxAreaPredicted) * 100);
                    return (
                      <button
                        key={item.area}
                        type="button"
                        onClick={() => setSelectedArea(item.area)}
                        className="w-full text-left space-y-1"
                      >
                        <div className="flex justify-between text-xs">
                          <span className={selectedArea === item.area ? 'font-bold text-[#0D6E4E]' : 'font-medium text-[#14241D]'}>
                            {item.area} · Top: {item.topProduct}
                          </span>
                          <span className="font-mono-num text-[#54655D]">
                            Actual {item.actualTotal} / Est. <strong className="text-[#14241D]">{item.predictedTotal}</strong>
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3F1EA]">
                          <div
                            className={`h-full rounded-full transition-all ${
                              selectedArea === item.area ? 'bg-[#0D6E4E]' : 'bg-[#52B788]'
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E2D8] bg-[#F3F1EA] p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-[#14241D]">
                  AI Recommendation &amp; Planning Activity
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                  <div className="rounded-lg bg-white p-3 border border-[#E5E2D8]">
                    <p className="text-[#54655D]">AI Chat</p>
                    <p className="mt-1 font-mono-num text-lg font-bold text-[#14241D]">{data.aiStats.chatQueries}</p>
                  </div>
                  <div className="rounded-lg bg-white p-3 border border-[#E5E2D8]">
                    <p className="text-[#54655D]">Meal Plans</p>
                    <p className="mt-1 font-mono-num text-lg font-bold text-[#14241D]">{data.aiStats.mealPlansGenerated}</p>
                  </div>
                  <div className="rounded-lg bg-white p-3 border border-[#E5E2D8]">
                    <p className="text-[#54655D]">Budget Plans</p>
                    <p className="mt-1 font-mono-num text-lg font-bold text-[#14241D]">{data.aiStats.budgetPlansGenerated}</p>
                  </div>
                  <div className="rounded-lg bg-white p-3 border border-[#E5E2D8]">
                    <p className="text-[#54655D]">Voice Orders</p>
                    <p className="mt-1 font-mono-num text-lg font-bold text-[#14241D]">{data.aiStats.voiceCommandsParsed}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 7-Day SKU Forecast & Inventory Planning Table */}
          <div className="rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#14241D]">
                  {selectedArea} · 7-Day SKU Demand Forecast &amp; Inventory Planning
                </h2>
                <p className="text-xs text-[#54655D]">
                  Distinguishes historical/baseline 7d orders from predicted 7d demand with confidence bounds.
                </p>
              </div>
              <select
                aria-label="Filter forecast area"
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value as DeliveryArea)}
                className="rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-xs font-medium"
              >
                {DELIVERY_AREAS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E2D8] text-[#54655D]">
                    <th className="py-2.5 pr-4 font-semibold">Product</th>
                    <th className="py-2.5 pr-4 font-semibold">Category</th>
                    <th className="py-2.5 pr-4 font-semibold text-right">Baseline Orders (7d)</th>
                    <th className="py-2.5 pr-4 font-semibold text-right">Predicted Demand (7d)</th>
                    <th className="py-2.5 pr-4 font-semibold text-right">Confidence</th>
                    <th className="py-2.5 pr-4 font-semibold">Trend</th>
                    <th className="py-2.5 font-semibold text-right">Restock Advice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E2D8]">
                  {areaForecasts.map((row) => (
                    <tr key={`${row.area}-${row.productId}`} className="hover:bg-[#FAF9F5]">
                      <td className="py-2.5 pr-4 font-semibold text-[#14241D]">{row.productName}</td>
                      <td className="py-2.5 pr-4 text-[#54655D]">{row.categoryName}</td>
                      <td className="py-2.5 pr-4 text-right font-mono-num">{row.actualOrders7d}</td>
                      <td className="py-2.5 pr-4 text-right font-mono-num font-bold text-[#0D6E4E]">
                        {row.predictedDemand7d}
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono-num">{row.confidencePct}%</td>
                      <td className="py-2.5 pr-4 capitalize text-[#54655D]">{row.trendDirection}</td>
                      <td className="py-2.5 text-right font-mono-num">
                        {row.recommendedRestockQty > 0
                          ? `Restock +${row.recommendedRestockQty} units`
                          : 'Stock sufficient'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#14241D]">
              Catalog &amp; Live Stock Control ({data.products.length} SKUs)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E2D8] text-[#54655D]">
                    <th className="py-2 pr-3 font-semibold">SKU / Name</th>
                    <th className="py-2 pr-3 font-semibold">Category</th>
                    <th className="py-2 pr-3 font-semibold text-right">Price</th>
                    <th className="py-2 pr-3 font-semibold text-right">Stock</th>
                    <th className="py-2 font-semibold text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E2D8]">
                  {data.products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-[#14241D]">{p.name}</p>
                        <p className="text-[11px] text-[#54655D]">{p.brand} · {p.unit}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-[#54655D]">{p.categoryName}</td>
                      <td className="py-2.5 pr-3 text-right font-mono-num">₹{p.price}</td>
                      <td className="py-2.5 pr-3 text-right font-mono-num font-semibold">
                        <span className={p.stock <= 10 ? 'text-[#B91C1C]' : 'text-[#14241D]'}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleStockAdjust(p.id, p.stock - 5)}
                          className="rounded border border-[#E5E2D8] px-2 py-1 hover:bg-[#F3F1EA]"
                        >
                          -5
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleStockAdjust(p.id, p.stock + 10)}
                          className="rounded border border-[#0D6E4E] px-2 py-1 text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white"
                        >
                          +10
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleCreateProduct}
            className="lg:col-span-4 rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-3.5 h-fit"
          >
            <h3 className="font-display text-base font-bold text-[#14241D]">
              Add Catalog Product
            </h3>
            <div>
              <label htmlFor="adm-prod-name" className="block text-xs font-medium text-[#54655D] mb-1">Product Name</label>
              <input
                id="adm-prod-name"
                type="text"
                required
                value={newProdName}
                onChange={(e) => setNewProdName(e.target.value)}
                placeholder="Organic Finger Millet Flour"
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="adm-prod-brand" className="block text-xs font-medium text-[#54655D] mb-1">Partner Brand</label>
              <input
                id="adm-prod-brand"
                type="text"
                value={newProdBrand}
                onChange={(e) => setNewProdBrand(e.target.value)}
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="adm-prod-cat" className="block text-xs font-medium text-[#54655D] mb-1">Category</label>
              <select
                id="adm-prod-cat"
                value={newProdCategory}
                onChange={(e) => setNewProdCategory(e.target.value)}
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
              >
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="adm-prod-unit" className="block text-xs font-medium text-[#54655D] mb-1">Unit</label>
                <input
                  id="adm-prod-unit"
                  type="text"
                  value={newProdUnit}
                  onChange={(e) => setNewProdUnit(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="adm-prod-price" className="block text-xs font-medium text-[#54655D] mb-1">Price (₹)</label>
                <input
                  id="adm-prod-price"
                  type="number"
                  value={newProdPrice}
                  onChange={(e) => setNewProdPrice(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-2.5 py-2 text-xs font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="adm-prod-stock" className="block text-xs font-medium text-[#54655D] mb-1">Stock</label>
                <input
                  id="adm-prod-stock"
                  type="number"
                  value={newProdStock}
                  onChange={(e) => setNewProdStock(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-2.5 py-2 text-xs font-mono-num"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0D6E4E] py-2.5 text-xs font-semibold text-white hover:bg-[#09543B]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Product
            </button>
          </form>
        </div>
      )}

      {tab === 'orders' && (
        <div className="rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#14241D]">
            Order Dispatch Queue
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E2D8] text-[#54655D]">
                  <th className="py-2 pr-4 font-semibold">Order ID</th>
                  <th className="py-2 pr-4 font-semibold">Customer &amp; Area</th>
                  <th className="py-2 pr-4 font-semibold text-right">Total</th>
                  <th className="py-2 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2D8]">
                {data.orders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 pr-4 font-mono-num font-semibold text-[#14241D]">{order.id}</td>
                    <td className="py-3 pr-4 text-[#54655D]">
                      {order.customerName} · {order.area}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono-num font-semibold text-[#14241D]">
                      ₹{order.total}
                    </td>
                    <td className="py-3 text-right">
                      <select
                        aria-label={`Update status for ${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          void handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className="rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="packing">Packing</option>
                        <option value="out_for_delivery">Out for Delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'offers' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#14241D]">
              DealZone Promotions Performance
            </h2>
            <div className="divide-y divide-[#E5E2D8]">
              {data.offers.map((offer) => (
                <div key={offer.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-sm text-[#14241D]">
                      <span className="font-mono-num text-[#0D6E4E] mr-2">{offer.code}</span>
                      {offer.title}
                    </p>
                    <p className="text-[#54655D] mt-0.5">
                      Min ₹{offer.minOrderValue} · Used {offer.usedCount}/{offer.usageLimit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleOffer(offer.id)}
                    className={`rounded-lg px-3 py-1.5 font-semibold ${
                      offer.isActive
                        ? 'border border-[#0D6E4E] text-[#0D6E4E]'
                        : 'border border-[#E5E2D8] bg-[#F3F1EA] text-[#54655D]'
                    }`}
                  >
                    {offer.isActive ? 'Active (Pause)' : 'Paused (Activate)'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateOffer}
            className="lg:col-span-5 rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-3.5 h-fit"
          >
            <h3 className="font-display text-base font-bold text-[#14241D]">
              Create DealZone Promotion
            </h3>
            <div>
              <label htmlFor="adm-offer-code" className="block text-xs font-medium text-[#54655D] mb-1">Coupon Code</label>
              <input
                id="adm-offer-code"
                type="text"
                required
                value={offerCode}
                onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                placeholder="WEEKEND40"
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm font-mono-num"
              />
            </div>
            <div>
              <label htmlFor="adm-offer-title" className="block text-xs font-medium text-[#54655D] mb-1">Title</label>
              <input
                id="adm-offer-title"
                type="text"
                required
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                placeholder="Weekend Harvest Credit"
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="adm-offer-type" className="block text-xs font-medium text-[#54655D] mb-1">Type</label>
                <select
                  id="adm-offer-type"
                  value={offerType}
                  onChange={(e) => setOfferType(e.target.value as 'percentage' | 'fixed')}
                  className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-2 py-2 text-xs"
                >
                  <option value="fixed">Fixed ₹</option>
                  <option value="percentage">Percent %</option>
                </select>
              </div>
              <div>
                <label htmlFor="adm-offer-val" className="block text-xs font-medium text-[#54655D] mb-1">Value</label>
                <input
                  id="adm-offer-val"
                  type="number"
                  value={offerValue}
                  onChange={(e) => setOfferValue(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-2.5 py-2 text-xs font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="adm-offer-min" className="block text-xs font-medium text-[#54655D] mb-1">Min Order</label>
                <input
                  id="adm-offer-min"
                  type="number"
                  value={offerMin}
                  onChange={(e) => setOfferMin(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-2.5 py-2 text-xs font-mono-num"
                />
              </div>
            </div>
            <div>
              <label htmlFor="adm-offer-desc" className="block text-xs font-medium text-[#54655D] mb-1">Description</label>
              <input
                id="adm-offer-desc"
                type="text"
                value={offerDesc}
                onChange={(e) => setOfferDesc(e.target.value)}
                placeholder="Save ₹40 on weekend baskets above ₹350."
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0D6E4E] py-2.5 text-xs font-semibold text-white hover:bg-[#09543B]"
            >
              Publish Offer
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
