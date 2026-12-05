import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Leaf,
  Package,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  ExpiryRecord,
  FamilySharedList,
  Order,
  Product,
  PublicUser,
} from '../lib/types';

interface PantryFamilyViewProps {
  user: PublicUser | null;
  products: Product[];
  expiryRecords: ExpiryRecord[];
  wasteRecipes: { title: string; usesItems: string[]; steps: string; wasteSavedGrams: number }[];
  smartQuantityTips: string[];
  onMarkExpiryConsumed: (id: string) => Promise<void>;
  familyLists: FamilySharedList[];
  onCreateFamilyList: (name: string) => Promise<void>;
  onJoinFamilyList: (shareCode: string) => Promise<void>;
  onAddFamilyItem: (listId: string, productId: string) => Promise<void>;
  onUpdateFamilyItem: (listId: string, itemId: string, patch: { quantity?: number; checked?: boolean }) => Promise<void>;
  onDeleteFamilyItem: (listId: string, itemId: string) => Promise<void>;
  onSyncFamilyListToCart: (list: FamilySharedList) => void;
  orders: Order[];
  onCancelOrder: (orderId: string) => Promise<void>;
  onReorder: (order: Order) => void;
  onGoToAccount: () => void;
}

type PantryTab = 'expiry' | 'family' | 'orders';

export function PantryFamilyView({
  user,
  products,
  expiryRecords,
  wasteRecipes,
  smartQuantityTips,
  onMarkExpiryConsumed,
  familyLists,
  onCreateFamilyList,
  onJoinFamilyList,
  onAddFamilyItem,
  onUpdateFamilyItem,
  onDeleteFamilyItem,
  onSyncFamilyListToCart,
  orders,
  onCancelOrder,
  onReorder,
  onGoToAccount,
}: PantryFamilyViewProps) {
  const [tab, setTab] = useState<PantryTab>('expiry');
  const [newListName, setNewListName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [selectedProdByList, setSelectedProdByList] = useState<Record<string, string>>({});
  const [familyError, setFamilyError] = useState<string | null>(null);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  const activeExpiry = expiryRecords.filter((r) => r.status !== 'consumed');
  const urgentCount = activeExpiry.filter((r) => r.daysRemaining <= 2).length;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E2D8] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#0D6E4E]">
            Freshness, Zero Waste &amp; Household Sync
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#14241D]">
            Pantry, Family Cart &amp; Orders
          </h1>
          <p className="mt-1 text-sm text-[#54655D]">
            Track expiry windows, turn leftover ingredients into meals, share household lists, and manage orders.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl bg-[#F3F1EA] p-1 border border-[#E5E2D8]" role="tablist">
          {[
            { id: 'expiry', label: `Expiry & Zero Waste (${urgentCount} urgent)`, icon: Leaf },
            { id: 'family', label: 'Family Shared Cart', icon: Users },
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id as PantryTab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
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

      {tab === 'expiry' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#14241D]">
                Upcoming Expiry Alerts
              </h2>
              <span className="text-xs text-[#54655D]">
                Demo batch tracking enabled where lot data is simulated
              </span>
            </div>

            {activeExpiry.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E2D8] bg-white p-8 text-center">
                <p className="font-semibold text-[#14241D]">All tracked pantry batches used!</p>
                <p className="mt-1 text-xs text-[#54655D]">Zero food waste logged for your active items.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeExpiry.map((rec) => {
                  const isUrgent = rec.daysRemaining <= 2;
                  const statusText = isUrgent
                    ? `Urgent · ${rec.daysRemaining} day${rec.daysRemaining === 1 ? '' : 's'} left`
                    : rec.daysRemaining <= 4
                      ? `Use soon · ${rec.daysRemaining} days left`
                      : `Fresh · ${rec.daysRemaining} days left`;

                  return (
                    <div
                      key={rec.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E2D8] bg-white p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              isUrgent ? 'text-[#B91C1C]' : 'text-[#B45309]'
                            }`}
                          >
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            {statusText}
                          </span>
                          <span className="text-[#7D8C84]">·</span>
                          <span className="font-mono-num text-[#54655D]">
                            {rec.batchCode} {rec.isDemoBatch ? '(Demo batch)' : ''}
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-[#14241D]">
                          {rec.productName} ({rec.quantityLabel})
                        </p>
                        <p className="text-xs text-[#54655D]">
                          {rec.brand} · Expires {rec.expiryDate}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void onMarkExpiryConsumed(rec.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D6E4E] px-3 py-1.5 text-xs font-semibold text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Mark Used
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#14241D]">
                Zero-Waste Leftover Recipes
              </h2>
              <div className="space-y-3">
                {wasteRecipes.map((rec, i) => (
                  <div key={i} className="rounded-xl border border-[#E5E2D8] bg-[#FAF9F5] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0D6E4E]">
                        Saves ~{rec.wasteSavedGrams} g
                      </span>
                      <span className="text-[#54655D] truncate max-w-[180px]">
                        Uses: {rec.usesItems.join(', ')}
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-[#14241D]">{rec.title}</p>
                    <p className="text-xs text-[#54655D] leading-relaxed">{rec.steps}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5E2D8] bg-[#F3F1EA] p-5 space-y-2.5">
              <h3 className="font-display text-base font-bold text-[#14241D]">
                Smart Purchase Quantity Tips
              </h3>
              <ul className="space-y-1.5 text-xs text-[#54655D] list-disc list-inside">
                {smartQuantityTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {tab === 'family' && (
        <div className="space-y-6">
          {!user ? (
            <div className="rounded-2xl border border-[#E5E2D8] bg-white p-8 text-center space-y-3">
              <h2 className="font-display text-xl font-bold text-[#14241D]">
                Sign in to access Family Shared Lists
              </h2>
              <p className="text-sm text-[#54655D]">
                Shared household carts require authenticated access so every item tracks which member added it.
              </p>
              <button
                type="button"
                onClick={onGoToAccount}
                className="rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Sign In / Demo Customer
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setFamilyError(null);
                    if (!newListName.trim()) return;
                    try {
                      await onCreateFamilyList(newListName);
                      setNewListName('');
                    } catch (err) {
                      setFamilyError((err as Error).message);
                    }
                  }}
                  className="rounded-xl border border-[#E5E2D8] bg-white p-4 flex gap-2"
                >
                  <input
                    type="text"
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    placeholder="New shared list name (e.g. Weekend Brunch)"
                    aria-label="New family list name"
                    className="flex-1 rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0D6E4E] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    Create List
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setFamilyError(null);
                    if (!joinCode.trim()) return;
                    try {
                      await onJoinFamilyList(joinCode);
                      setJoinCode('');
                    } catch (err) {
                      setFamilyError((err as Error).message);
                    }
                  }}
                  className="rounded-xl border border-[#E5E2D8] bg-white p-4 flex gap-2"
                >
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Join with share code (e.g. RAO-HOME)"
                    aria-label="Family list share code"
                    className="flex-1 rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm font-mono-num"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#14241D] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    Join List
                  </button>
                </form>
              </div>

              {familyError && (
                <p className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
                  {familyError}
                </p>
              )}

              <div className="space-y-5">
                {familyLists.map((list) => {
                  const chosenProdId = selectedProdByList[list.id] ?? products[0]?.id ?? '';
                  return (
                    <div
                      key={list.id}
                      className="rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2D8] pb-3">
                        <div>
                          <h2 className="font-display text-lg font-bold text-[#14241D]">
                            {list.name}
                          </h2>
                          <p className="text-xs text-[#54655D]">
                            Share code: <strong className="font-mono-num text-[#0D6E4E]">{list.shareCode}</strong> · Members:{' '}
                            {list.members.map((m) => m.name).join(', ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={list.items.length === 0}
                          onClick={() => onSyncFamilyListToCart(list)}
                          className="rounded-lg bg-[#0D6E4E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09543B] disabled:opacity-40"
                        >
                          Sync Unchecked to Cart
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <select
                          aria-label={`Select product to add to ${list.name}`}
                          value={chosenProdId}
                          onChange={(e) =>
                            setSelectedProdByList((prev) => ({
                              ...prev,
                              [list.id]: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[220px] rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
                        >
                          {products.filter((p) => p.stock > 0).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.unit}) — ₹{p.price}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => void onAddFamilyItem(list.id, chosenProdId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0D6E4E] px-4 py-2 text-xs font-semibold text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add to Shared List
                        </button>
                      </div>

                      {list.items.length === 0 ? (
                        <p className="text-xs text-[#54655D]">
                          No items yet. Add products above to share with your household.
                        </p>
                      ) : (
                        <ul className="divide-y divide-[#E5E2D8]">
                          {list.items.map((item) => (
                            <li
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
                            >
                              <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={item.checked}
                                  onChange={(e) =>
                                    void onUpdateFamilyItem(list.id, item.id, {
                                      checked: e.target.checked,
                                    })
                                  }
                                  className="accent-[#0D6E4E]"
                                />
                                <div className={item.checked ? 'line-through text-[#7D8C84]' : ''}>
                                  <p className="font-medium text-[#14241D]">
                                    {item.productName} ({item.unit})
                                  </p>
                                  <p className="text-xs text-[#54655D]">
                                    Added by {item.addedByName}
                                  </p>
                                </div>
                              </label>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onUpdateFamilyItem(list.id, item.id, {
                                      quantity: Math.max(1, item.quantity - 1),
                                    })
                                  }
                                  className="rounded border border-[#E5E2D8] px-2 py-0.5 text-xs"
                                >
                                  -
                                </button>
                                <span className="font-mono-num text-xs font-semibold">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onUpdateFamilyItem(list.id, item.id, {
                                      quantity: item.quantity + 1,
                                    })
                                  }
                                  className="rounded border border-[#E5E2D8] px-2 py-0.5 text-xs"
                                >
                                  +
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Remove ${item.productName} from shared list`}
                                  onClick={() => void onDeleteFamilyItem(list.id, item.id)}
                                  className="p-1 text-[#7D8C84] hover:text-[#B91C1C]"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          {orderFeedback && (
            <p className="rounded-xl border border-[#0D6E4E]/30 bg-[#0D6E4E]/5 p-3 text-xs font-medium text-[#0D6E4E]">
              {orderFeedback}
            </p>
          )}
          {!user ? (
            <div className="rounded-2xl border border-[#E5E2D8] bg-white p-8 text-center space-y-3">
              <p className="font-display text-lg font-bold text-[#14241D]">
                Sign in to view your FreshDash orders
              </p>
              <button
                type="button"
                onClick={onGoToAccount}
                className="rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Go to Account
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E2D8] bg-white p-8 text-center">
              <p className="font-semibold text-[#14241D]">No orders placed yet.</p>
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E2D8] pb-3">
                  <div>
                    <p className="text-xs text-[#54655D]">
                      Order <span className="font-mono-num font-semibold text-[#14241D]">{order.id}</span> ·{' '}
                      {new Date(order.createdAt).toLocaleString()} · {order.paymentModeLabel}
                    </p>
                    <p className="mt-1 font-semibold text-sm text-[#14241D]">
                      Status: <span className="capitalize text-[#0D6E4E]">{order.status.replace(/_/g, ' ')}</span>
                      {order.isSimulatedTracking && ' · Simulated tracking'}
                    </p>
                    <p className="text-xs text-[#54655D] mt-0.5">{order.addressText}</p>
                  </div>

                  <div className="text-right">
                    <p className="font-mono-num text-lg font-bold text-[#14241D]">₹{order.total}</p>
                    <p className="inline-flex items-center gap-1 text-xs text-[#54655D]">
                      <Clock className="h-3 w-3" /> {order.estimatedMinutes} min window
                    </p>
                  </div>
                </div>

                <ul className="space-y-1 text-xs text-[#54655D]">
                  {order.items.map((item) => (
                    <li key={item.productId} className="flex justify-between">
                      <span>{item.name} × {item.quantity}</span>
                      <span className="font-mono-num text-[#14241D]">₹{item.lineTotal}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onReorder(order);
                      setOrderFeedback(`Added ${order.items.length} items from ${order.id} back to your cart.`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D6E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09543B]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Reorder Items
                  </button>
                  {order.status !== 'delivered' && order.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => void onCancelOrder(order.id)}
                      className="rounded-lg border border-[#FCA5A5] px-3.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </section>
  );
}
