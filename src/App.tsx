import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccountView } from './components/AccountView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AIStudioView } from './components/AIStudioView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { DealZoneView } from './components/DealZoneView';
import { Header, type AppSection } from './components/Header';
import { PantryFamilyView } from './components/PantryFamilyView';
import { ShoppingAssistantDrawer } from './components/ShoppingAssistantDrawer';
import { StorefrontView } from './components/StorefrontView';
import type {
  CartItem,
  Category,
  ChatMessage,
  DeliveryArea,
  ExpiryRecord,
  FamilySharedList,
  LocalPulseForecast,
  MatchedCartSuggestion,
  Offer,
  Order,
  Product,
  PublicUser,
} from './lib/types';

export default function App() {
  const [section, setSection] = useState<AppSection>('shop');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [quickAssistantOpen, setQuickAssistantOpen] = useState(false);

  const [selectedArea, setSelectedArea] = useState<DeliveryArea>('Indiranagar');
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [localPulseForecasts, setLocalPulseForecasts] = useState<LocalPulseForecast[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(true);

  // Auth held in React memory (securecoder-persona: never store session tokens in localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [adminClaimed, setAdminClaimed] = useState<boolean>(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    reason: string;
  } | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [expiryRecords, setExpiryRecords] = useState<ExpiryRecord[]>([]);
  const [wasteRecipes, setWasteRecipes] = useState<
    { title: string; usesItems: string[]; steps: string; wasteSavedGrams: number }[]
  >([]);
  const [smartQuantityTips, setSmartQuantityTips] = useState<string[]>([]);
  const [familyLists, setFamilyLists] = useState<FamilySharedList[]>([]);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content:
        'Welcome to FreshDash AI! Ask me for a recipe (like paneer butter masala for 4), check stock availability, or ask for healthy meal ideas.',
      createdAt: new Date().toISOString(),
    },
  ]);

  const [toast, setToast] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const loadPublicData = useCallback(async (area: DeliveryArea, signal?: AbortSignal) => {
    try {
      const [catRes, lpRes, dzRes, expRes, admRes] = await Promise.all([
        fetch(`/api/catalog?area=${encodeURIComponent(area)}`, { signal }),
        fetch(`/api/localpulse?area=${encodeURIComponent(area)}`, { signal }),
        fetch(`/api/dealzone?area=${encodeURIComponent(area)}`, { signal }),
        fetch('/api/expiry', { signal }),
        fetch('/api/auth/admin-status', { signal }),
      ]);

      if (catRes.ok) {
        const catJson = (await catRes.json()) as { categories: Category[]; products: Product[] };
        setCategories(catJson.categories);
        setProducts(catJson.products);
      }
      if (lpRes.ok) {
        const lpJson = (await lpRes.json()) as { areaForecasts: LocalPulseForecast[] };
        setLocalPulseForecasts(lpJson.areaForecasts);
      }
      if (dzRes.ok) {
        const dzJson = (await dzRes.json()) as { offers: Offer[] };
        setOffers(dzJson.offers);
      }
      if (expRes.ok) {
        const expJson = (await expRes.json()) as {
          records: ExpiryRecord[];
          recipes: { title: string; usesItems: string[]; steps: string; wasteSavedGrams: number }[];
          smartQuantityTips: string[];
        };
        setExpiryRecords(expJson.records);
        setWasteRecipes(expJson.recipes);
        setSmartQuantityTips(expJson.smartQuantityTips);
      }
      if (admRes.ok) {
        const admJson = (await admRes.json()) as { adminClaimed: boolean };
        setAdminClaimed(admJson.adminClaimed);
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoadingCatalog(false);
      }
    }
  }, []);

  const loadAuthedData = useCallback(async (authToken: string, signal?: AbortSignal) => {
    const [ordRes, famRes] = await Promise.all([
      fetch('/api/orders', { headers: { Authorization: `Bearer ${authToken}` }, signal }),
      fetch('/api/family-lists', { headers: { Authorization: `Bearer ${authToken}` }, signal }),
    ]);
    if (ordRes.ok) {
      const ordJson = (await ordRes.json()) as { orders: Order[] };
      setOrders(ordJson.orders);
    }
    if (famRes.ok) {
      const famJson = (await famRes.json()) as { lists: FamilySharedList[] };
      setFamilyLists(famJson.lists);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadPublicData(selectedArea, controller.signal);
    return () => {
      controller.abort();
    };
  }, [selectedArea, loadPublicData]);

  useEffect(() => {
    if (!token) {
      setOrders([]);
      setFamilyLists([]);
      return;
    }
    const controller = new AbortController();
    void loadAuthedData(token, controller.signal);
    return () => {
      controller.abort();
    };
  }, [token, loadAuthedData]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleAddToCart = useCallback(
    (productId: string, qty = 1) => {
      const prod = products.find((p) => p.id === productId);
      if (!prod || prod.stock <= 0) return;

      setCart((prev) => {
        const existing = prev.find((i) => i.productId === productId);
        if (existing) {
          const nextQty = Math.min(prod.stock, existing.quantity + qty);
          return prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i));
        }
        return [...prev, { productId, quantity: Math.min(prod.stock, qty) }];
      });
      showToast(`Added ${prod.name} to cart`);
    },
    [products, showToast]
  );

  const handleUpdateQty = useCallback(
    (productId: string, qty: number) => {
      const prod = products.find((p) => p.id === productId);
      if (qty <= 0) {
        setCart((prev) => prev.filter((i) => i.productId !== productId));
        return;
      }
      const capped = prod ? Math.min(prod.stock, qty) : qty;
      setCart((prev) =>
        prev.map((i) => (i.productId === productId ? { ...i, quantity: capped } : i))
      );
    },
    [products]
  );

  const handleAddSuggestionToCart = useCallback(
    (item: MatchedCartSuggestion) => {
      handleAddToCart(item.productId, item.quantity);
    },
    [handleAddToCart]
  );

  const handleAddAllSuggestions = useCallback(
    (items: MatchedCartSuggestion[]) => {
      let addedCount = 0;
      for (const item of items) {
        const prod = products.find((p) => p.id === item.productId);
        if (prod && prod.stock > 0) {
          addedCount += 1;
          setCart((prev) => {
            const existing = prev.find((c) => c.productId === item.productId);
            if (existing) {
              return prev.map((c) =>
                c.productId === item.productId
                  ? { ...c, quantity: Math.min(prod.stock, c.quantity + item.quantity) }
                  : c
              );
            }
            return [...prev, { productId: item.productId, quantity: Math.min(prod.stock, item.quantity) }];
          });
        }
      }
      if (addedCount > 0) {
        showToast(`Added ${addedCount} products to your FreshDash bag`);
      }
    },
    [products, showToast]
  );

  const handleApplyCoupon = useCallback(
    async (code: string) => {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ code, items: cart, area: selectedArea }),
      });
      const json = (await res.json()) as {
        valid: boolean;
        code: string;
        discountAmount: number;
        reason: string;
      };
      if (json.valid) {
        setAppliedCoupon({
          code: json.code,
          discountAmount: json.discountAmount,
          reason: json.reason,
        });
        return { ok: true, message: json.reason };
      }
      return { ok: false, message: json.reason };
    },
    [cart, selectedArea, token]
  );

  // Auth handlers
  const handleDemoCustomerLogin = async () => {
    const res = await fetch('/api/auth/demo-customer', { method: 'POST' });
    const json = (await res.json()) as { user: PublicUser; token: string };
    setToken(json.token);
    setUser(json.user);
    showToast(`Signed in as ${json.user.name}`);
  };

  const handleLogin = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const json = (await res.json()) as { user?: PublicUser; token?: string; error?: string };
    if (!res.ok || !json.user || !json.token) {
      throw new Error(json.error || 'Login failed.');
    }
    setToken(json.token);
    setUser(json.user);
    showToast(`Welcome back, ${json.user.name}`);
  };

  const handleRegister = async (
    name: string,
    email: string,
    password: string,
    area: DeliveryArea
  ) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, area }),
    });
    const json = (await res.json()) as { user?: PublicUser; token?: string; error?: string };
    if (!res.ok || !json.user || !json.token) {
      throw new Error(json.error || 'Registration failed.');
    }
    setToken(json.token);
    setUser(json.user);
    setSelectedArea(area);
    showToast(`Account created for ${json.user.name}`);
  };

  const handleClaimAdmin = async (name: string, email: string, password: string) => {
    const res = await fetch('/api/auth/claim-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const json = (await res.json()) as { user?: PublicUser; token?: string; error?: string };
    if (!res.ok || !json.user || !json.token) {
      throw new Error(json.error || 'Admin setup failed.');
    }
    setToken(json.token);
    setUser(json.user);
    setAdminClaimed(true);
    setSection('admin');
    showToast('Workshop Admin Console unlocked');
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    if (section === 'admin') setSection('shop');
    showToast('Signed out');
  };

  const handleAddAddress = async (payload: {
    label: string;
    line1: string;
    area: DeliveryArea;
    pincode: string;
    isDefault: boolean;
  }) => {
    if (!token) return;
    const res = await fetch('/api/auth/addresses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { user: PublicUser };
    if (res.ok) setUser(json.user);
  };

  const handleDeleteAddress = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/auth/addresses/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = (await res.json()) as { user: PublicUser };
    if (res.ok) setUser(json.user);
  };

  const handlePlaceOrder = async (payload: {
    area: DeliveryArea;
    addressText: string;
    paymentMethod: 'Demo UPI' | 'Demo Card' | 'Cash on Delivery';
    redeemLoyalty: boolean;
  }) => {
    if (!token) throw new Error('Sign in required.');
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...payload,
        items: cart,
        couponCode: appliedCoupon?.code,
      }),
    });
    const json = (await res.json()) as { order?: Order; user?: PublicUser; error?: string };
    if (!res.ok || !json.order || !json.user) {
      throw new Error(json.error || 'Order placement failed.');
    }
    setUser(json.user);
    setCart([]);
    setAppliedCoupon(null);
    await Promise.all([loadPublicData(selectedArea), loadAuthedData(token)]);
    return json.order;
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!token) return;
    const res = await fetch(`/api/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await Promise.all([loadPublicData(selectedArea), loadAuthedData(token)]);
      showToast(`Cancelled order ${orderId}`);
    }
  };

  const handleMarkExpiryConsumed = async (id: string) => {
    await fetch(`/api/expiry/${id}/consume`, { method: 'POST' });
    await loadPublicData(selectedArea);
    showToast('Marked batch as consumed');
  };

  const handleCreateFamilyList = async (name: string) => {
    if (!token) return;
    const res = await fetch('/api/family-lists', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) throw new Error(json.error || 'Could not create list.');
    await loadAuthedData(token);
  };

  const handleJoinFamilyList = async (shareCode: string) => {
    if (!token) return;
    const res = await fetch('/api/family-lists/join', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ shareCode }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) throw new Error(json.error || 'Could not join list.');
    await loadAuthedData(token);
  };

  const handleAddFamilyItem = async (listId: string, productId: string) => {
    if (!token) return;
    await fetch(`/api/family-lists/${listId}/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    await loadAuthedData(token);
  };

  const handleUpdateFamilyItem = async (
    listId: string,
    itemId: string,
    patch: { quantity?: number; checked?: boolean }
  ) => {
    if (!token) return;
    await fetch(`/api/family-lists/${listId}/items/${itemId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    await loadAuthedData(token);
  };

  const handleDeleteFamilyItem = async (listId: string, itemId: string) => {
    if (!token) return;
    await fetch(`/api/family-lists/${listId}/items/${itemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadAuthedData(token);
  };

  const handleNavigate = (next: AppSection) => {
    setCheckoutOpen(false);
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#14241D]">
      <Header
        activeSection={section}
        onNavigate={handleNavigate}
        cartCount={cartCount}
        onOpenCart={() => setCartDrawerOpen(true)}
        isAdmin={user?.role === 'admin'}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-5 z-50 rounded-xl border border-[#0D6E4E]/30 bg-[#14241D] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      <main className="flex-1">
        {checkoutOpen ? (
          <CheckoutView
            user={user}
            cart={cart}
            products={products}
            selectedArea={selectedArea}
            appliedCoupon={appliedCoupon}
            onRequireAuth={() => {
              setCheckoutOpen(false);
              setSection('account');
            }}
            onPlaceOrder={handlePlaceOrder}
            onBackToShop={() => {
              setCheckoutOpen(false);
              setSection('shop');
            }}
            onViewOrders={() => {
              setCheckoutOpen(false);
              setSection('pantry');
            }}
          />
        ) : section === 'shop' ? (
          <StorefrontView
            categories={categories}
            products={products}
            isLoading={isLoadingCatalog}
            selectedArea={selectedArea}
            onSelectArea={setSelectedArea}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateQty={handleUpdateQty}
            localPulseForecasts={localPulseForecasts}
            offers={offers}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenAIStudio={() => handleNavigate('ai')}
            onOpenDealZone={() => handleNavigate('dealzone')}
          />
        ) : section === 'dealzone' ? (
          <DealZoneView
            selectedArea={selectedArea}
            offers={offers}
            products={products}
            localPulseForecasts={localPulseForecasts}
            onApplyOfferToCart={handleApplyCoupon}
            onAddProduct={(id) => handleAddToCart(id, 1)}
          />
        ) : section === 'ai' ? (
          <AIStudioView
            selectedArea={selectedArea}
            chatMessages={chatMessages}
            onChatMessagesChange={setChatMessages}
            onAddSuggestionToCart={handleAddSuggestionToCart}
            onAddAllToCart={handleAddAllSuggestions}
          />
        ) : section === 'pantry' ? (
          <PantryFamilyView
            user={user}
            products={products}
            expiryRecords={expiryRecords}
            wasteRecipes={wasteRecipes}
            smartQuantityTips={smartQuantityTips}
            onMarkExpiryConsumed={handleMarkExpiryConsumed}
            familyLists={familyLists}
            onCreateFamilyList={handleCreateFamilyList}
            onJoinFamilyList={handleJoinFamilyList}
            onAddFamilyItem={handleAddFamilyItem}
            onUpdateFamilyItem={handleUpdateFamilyItem}
            onDeleteFamilyItem={handleDeleteFamilyItem}
            onSyncFamilyListToCart={(list) => {
              const items = list.items
                .filter((i) => !i.checked)
                .map((i) => ({
                  productId: i.productId,
                  name: i.productName,
                  brand: 'Family List',
                  unit: i.unit,
                  price: i.price,
                  quantity: i.quantity,
                  stock: 50,
                }));
              handleAddAllSuggestions(items);
            }}
            orders={orders}
            onCancelOrder={handleCancelOrder}
            onReorder={(order) => {
              const items = order.items.map((i) => ({
                productId: i.productId,
                name: i.name,
                brand: i.brand,
                unit: i.unit,
                price: i.unitPrice,
                quantity: i.quantity,
                stock: 50,
              }));
              handleAddAllSuggestions(items);
            }}
            onGoToAccount={() => handleNavigate('account')}
          />
        ) : section === 'admin' ? (
          <AdminDashboardView
            token={token}
            user={user}
            onCatalogRefresh={() => loadPublicData(selectedArea)}
            onGoToAccount={() => handleNavigate('account')}
          />
        ) : (
          <AccountView
            user={user}
            adminClaimed={adminClaimed}
            onDemoCustomerLogin={handleDemoCustomerLogin}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onClaimAdmin={handleClaimAdmin}
            onLogout={handleLogout}
            onAddAddress={handleAddAddress}
            onDeleteAddress={handleDeleteAddress}
            onOpenAdminDashboard={() => handleNavigate('admin')}
          />
        )}
      </main>

      <footer className="border-t border-[#E5E2D8] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#54655D] sm:px-6 lg:px-8">
          <p>
            <strong className="font-display text-[#14241D]">FreshDash</strong> · Fresh groceries. Smarter shopping. Better savings.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => handleNavigate('shop')} className="hover:text-[#14241D]">
              Catalog
            </button>
            <button type="button" onClick={() => handleNavigate('dealzone')} className="hover:text-[#14241D]">
              DealZone
            </button>
            <button type="button" onClick={() => handleNavigate('ai')} className="hover:text-[#14241D]">
              AI Studio
            </button>
            <button type="button" onClick={() => handleNavigate('pantry')} className="hover:text-[#14241D]">
              Pantry &amp; Family
            </button>
            <button type="button" onClick={() => handleNavigate('admin')} className="hover:text-[#14241D]">
              Admin Console
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
        cart={cart}
        products={products}
        selectedArea={selectedArea}
        offers={offers}
        appliedCoupon={appliedCoupon}
        onApplyCoupon={handleApplyCoupon}
        onClearCoupon={() => setAppliedCoupon(null)}
        onUpdateQty={handleUpdateQty}
        onAddToCart={handleAddToCart}
        onProceedToCheckout={() => {
          setCartDrawerOpen(false);
          setCheckoutOpen(true);
        }}
      />

      {section !== 'ai' && (
        <ShoppingAssistantDrawer
          open={quickAssistantOpen}
          onToggle={() => setQuickAssistantOpen((v) => !v)}
          selectedArea={selectedArea}
          messages={chatMessages}
          onMessagesChange={setChatMessages}
          onAddSuggestionToCart={handleAddSuggestionToCart}
          onAddAllToCart={handleAddAllSuggestions}
        />
      )}
    </div>
  );
}
