import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Address,
  AreaDemandSignal,
  Category,
  DeliveryArea,
  ExpiryRecord,
  FamilySharedList,
  Offer,
  Order,
  OrderStatus,
  Product,
  PublicUser,
  UserRole,
} from '../src/lib/types';
import { calculateOrderTotals, validateOfferForCart } from '../src/lib/pricing';
import {
  createSeedDemandSignals,
  createSeedExpiryRecords,
  SEED_CATEGORIES,
  SEED_OFFERS,
  SEED_PRODUCTS,
} from './catalogSeed';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  loyaltyPoints: number;
  addresses: Address[];
  usedCouponCodes: string[];
  createdAt: string;
}

interface StoreState {
  users: StoredUser[];
  categories: Category[];
  products: Product[];
  offers: Offer[];
  orders: Order[];
  demandSignals: AreaDemandSignal[];
  expiryRecords: ExpiryRecord[];
  familyLists: FamilySharedList[];
  aiStats: {
    chatQueries: number;
    mealPlansGenerated: number;
    budgetPlansGenerated: number;
    voiceCommandsParsed: number;
  };
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'freshdash-db.json');
const RUNTIME_SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createSessionToken(userId: string, role: UserRole): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      role,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { userId: string; role: UserRole } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub: string;
      role: UserRole;
      exp: number;
    };
    if (!parsed.sub || Date.now() > parsed.exp) return null;
    return { userId: parsed.sub, role: parsed.role };
  } catch {
    return null;
  }
}

function createInitialState(): StoreState {
  const products = SEED_PRODUCTS.map((p) => ({ ...p }));
  const demoCustomerId = 'user-demo-customer';
  const nowIso = new Date().toISOString();

  const demoOrder: Order = {
    id: 'FD-2026-1041',
    userId: demoCustomerId,
    customerName: 'Aarav Rao',
    area: 'Indiranagar',
    addressText: '42, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
    paymentMethod: 'Demo UPI',
    paymentModeLabel: 'Simulated Demo Payment',
    status: 'delivered',
    items: [
      {
        productId: 'prod-paneer-malai',
        name: 'Artisanal Malai Paneer',
        brand: 'Kaveri Creamery',
        unit: '200 g',
        quantity: 2,
        unitPrice: 92,
        lineTotal: 184,
      },
      {
        productId: 'prod-tomato-vine',
        name: 'Heirloom Vine Tomatoes',
        brand: 'Verdant Valley Farms',
        unit: '500 g',
        quantity: 1,
        unitPrice: 42,
        lineTotal: 42,
      },
      {
        productId: 'prod-basmati-aged',
        name: '24-Month Aged Basmati Rice',
        brand: 'Solstice Pantry',
        unit: '1 kg',
        quantity: 1,
        unitPrice: 158,
        lineTotal: 158,
      },
    ],
    subtotal: 384,
    deliveryFee: 29,
    discountAmount: 0,
    total: 413,
    estimatedMinutes: 18,
    isSimulatedTracking: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
  };

  return {
    users: [
      {
        id: demoCustomerId,
        name: 'Aarav Rao',
        email: 'aarav@freshdash.demo',
        passwordHash: '',
        role: 'customer',
        loyaltyPoints: 145,
        addresses: [
          {
            id: 'addr-1',
            label: 'Home · Indiranagar',
            line1: '42, 12th Main Road, HAL 2nd Stage',
            area: 'Indiranagar',
            pincode: '560038',
            isDefault: true,
          },
          {
            id: 'addr-2',
            label: 'Studio · Koramangala',
            line1: '18, 4th Block, 80 Feet Road',
            area: 'Koramangala',
            pincode: '560034',
            isDefault: false,
          },
        ],
        usedCouponCodes: [],
        createdAt: nowIso,
      },
    ],
    categories: SEED_CATEGORIES.map((c) => ({ ...c })),
    products,
    offers: SEED_OFFERS.map((o) => ({ ...o })),
    orders: [demoOrder],
    demandSignals: createSeedDemandSignals(products),
    expiryRecords: createSeedExpiryRecords(),
    familyLists: [
      {
        id: 'fam-list-1',
        name: 'Rao Household Weekly Basket',
        shareCode: 'RAO-HOME',
        ownerEmail: 'aarav@freshdash.demo',
        members: [
          { name: 'Aarav Rao', email: 'aarav@freshdash.demo' },
          { name: 'Meera Rao', email: 'meera@freshdash.demo' },
        ],
        items: [
          {
            id: 'fli-1',
            productId: 'prod-milk-a2',
            productName: 'Pasture-Raised A2 Farm Milk',
            unit: '1 litre',
            price: 78,
            quantity: 2,
            addedByName: 'Meera Rao',
            addedByEmail: 'meera@freshdash.demo',
            checked: false,
            updatedAt: nowIso,
          },
          {
            id: 'fli-2',
            productId: 'prod-spinach-hydro',
            productName: 'Hydroponic Baby Spinach',
            unit: '200 g',
            price: 54,
            quantity: 1,
            addedByName: 'Aarav Rao',
            addedByEmail: 'aarav@freshdash.demo',
            checked: false,
            updatedAt: nowIso,
          },
        ],
        createdAt: nowIso,
      },
    ],
    aiStats: {
      chatQueries: 18,
      mealPlansGenerated: 7,
      budgetPlansGenerated: 11,
      voiceCommandsParsed: 9,
    },
  };
}

class LocalStore {
  private state: StoreState;

  constructor() {
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): StoreState {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw) as StoreState;
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.users)) {
          return parsed;
        }
      }
    } catch {
      // Recover cleanly with fresh seed state
    }
    const fresh = createInitialState();
    this.saveToDisk(fresh);
    return fresh;
  }

  private saveToDisk(stateToSave: StoreState = this.state) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(stateToSave, null, 2), 'utf8');
    } catch {
      // Continue in memory if filesystem is read-only
    }
  }

  toPublicUser(u: StoredUser): PublicUser {
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      loyaltyPoints: u.loyaltyPoints,
      addresses: u.addresses,
      createdAt: u.createdAt,
    };
  }

  hasAdminClaimed(): boolean {
    const envPasscode = process.env.FRESHDASH_ADMIN_PASSCODE?.trim();
    if (envPasscode) return true;
    return this.state.users.some((u) => u.role === 'admin' && u.passwordHash.length > 0);
  }

  claimInitialAdmin(name: string, email: string, password: string): { user: PublicUser; token: string } {
    if (this.hasAdminClaimed()) {
      throw new Error('Admin account is already configured. Please sign in with your admin password.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const adminUser: StoredUser = {
      id: `admin-${crypto.randomUUID()}`,
      name: name.trim() || 'FreshDash Admin',
      email: cleanEmail,
      passwordHash: hashPassword(password),
      role: 'admin',
      loyaltyPoints: 0,
      addresses: [
        {
          id: 'addr-admin-1',
          label: 'Hub · Indiranagar',
          line1: '100 Feet Road, Indiranagar',
          area: 'Indiranagar',
          pincode: '560038',
          isDefault: true,
        },
      ],
      usedCouponCodes: [],
      createdAt: new Date().toISOString(),
    };
    this.state.users.push(adminUser);
    this.saveToDisk();
    return {
      user: this.toPublicUser(adminUser),
      token: createSessionToken(adminUser.id, 'admin'),
    };
  }

  loginDemoCustomer(): { user: PublicUser; token: string } {
    const demo = this.state.users.find((u) => u.id === 'user-demo-customer');
    if (!demo) {
      throw new Error('Demo customer profile missing.');
    }
    return {
      user: this.toPublicUser(demo),
      token: createSessionToken(demo.id, 'customer'),
    };
  }

  registerCustomer(name: string, email: string, password: string, area: DeliveryArea): { user: PublicUser; token: string } {
    const cleanEmail = email.trim().toLowerCase();
    if (this.state.users.some((u) => u.email === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const newUser: StoredUser = {
      id: `user-${crypto.randomUUID()}`,
      name: name.trim(),
      email: cleanEmail,
      passwordHash: hashPassword(password),
      role: 'customer',
      loyaltyPoints: 50,
      addresses: [
        {
          id: `addr-${crypto.randomUUID()}`,
          label: `Home · ${area}`,
          line1: `14, Main Cross Road, ${area}`,
          area,
          pincode: '560038',
          isDefault: true,
        },
      ],
      usedCouponCodes: [],
      createdAt: new Date().toISOString(),
    };
    this.state.users.push(newUser);
    this.saveToDisk();
    return {
      user: this.toPublicUser(newUser),
      token: createSessionToken(newUser.id, 'customer'),
    };
  }

  loginWithEmail(email: string, password: string): { user: PublicUser; token: string } {
    const cleanEmail = email.trim().toLowerCase();
    const user = this.state.users.find((u) => u.email === cleanEmail);

    // Support env-configured admin passcode if set
    const envAdminPass = process.env.FRESHDASH_ADMIN_PASSCODE?.trim();
    if (envAdminPass && cleanEmail === 'admin@freshdash.local' && password === envAdminPass) {
      let admin = this.state.users.find((u) => u.role === 'admin');
      if (!admin) {
        admin = {
          id: 'admin-env-1',
          name: 'FreshDash Admin',
          email: cleanEmail,
          passwordHash: '',
          role: 'admin',
          loyaltyPoints: 0,
          addresses: [],
          usedCouponCodes: [],
          createdAt: new Date().toISOString(),
        };
        this.state.users.push(admin);
        this.saveToDisk();
      }
      return {
        user: this.toPublicUser(admin),
        token: createSessionToken(admin.id, 'admin'),
      };
    }

    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      throw new Error('Invalid email or password.');
    }

    return {
      user: this.toPublicUser(user),
      token: createSessionToken(user.id, user.role),
    };
  }

  getUserById(userId: string): PublicUser | null {
    const u = this.state.users.find((x) => x.id === userId);
    return u ? this.toPublicUser(u) : null;
  }

  addAddress(userId: string, address: Omit<Address, 'id'>): PublicUser {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    const newAddr: Address = {
      ...address,
      id: `addr-${crypto.randomUUID()}`,
    };
    if (newAddr.isDefault) {
      user.addresses = user.addresses.map((a) => ({ ...a, isDefault: false }));
    }
    user.addresses.push(newAddr);
    this.saveToDisk();
    return this.toPublicUser(user);
  }

  deleteAddress(userId: string, addressId: string): PublicUser {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    user.addresses = user.addresses.filter((a) => a.id !== addressId);
    this.saveToDisk();
    return this.toPublicUser(user);
  }

  getCategories(): Category[] {
    return this.state.categories;
  }

  getProducts(): Product[] {
    return this.state.products;
  }

  recordSearchSignal(area: DeliveryArea, query: string) {
    const q = query.trim().toLowerCase();
    if (!q) return;
    let changed = false;
    for (const sig of this.state.demandSignals) {
      if (sig.area === area && sig.productName.toLowerCase().includes(q)) {
        sig.searchSignals7d += 1;
        changed = true;
      }
    }
    if (changed) this.saveToDisk();
  }

  getOffers(): Offer[] {
    return this.state.offers;
  }

  getDemandSignals(): AreaDemandSignal[] {
    return this.state.demandSignals;
  }

  validateCouponForUser(params: {
    code: string;
    userId?: string;
    items: { productId: string; quantity: number }[];
    area: DeliveryArea;
  }) {
    const normalized = params.code.trim().toUpperCase();
    const offer = this.state.offers.find((o) => o.code.toUpperCase() === normalized);
    const user = params.userId
      ? this.state.users.find((u) => u.id === params.userId)
      : undefined;
    const userOrderCount = user
      ? this.state.orders.filter((o) => o.userId === user.id && o.status !== 'cancelled').length
      : 0;

    return validateOfferForCart({
      offer,
      items: params.items,
      products: this.state.products,
      area: params.area,
      userOrderCount,
      userUsedCodes: user?.usedCouponCodes ?? [],
    });
  }

  createOrder(params: {
    userId: string;
    area: DeliveryArea;
    addressText: string;
    paymentMethod: 'Demo UPI' | 'Demo Card' | 'Cash on Delivery';
    items: { productId: string; quantity: number }[];
    couponCode?: string;
    redeemLoyalty?: boolean;
  }): { order: Order; user: PublicUser } {
    const user = this.state.users.find((u) => u.id === params.userId);
    if (!user) throw new Error('Sign in required to place an order.');
    if (!params.items.length) throw new Error('Cart is empty.');

    const orderItems = [];
    for (const reqItem of params.items) {
      const product = this.state.products.find((p) => p.id === reqItem.productId);
      if (!product) throw new Error(`Product ${reqItem.productId} not found.`);
      if (reqItem.quantity <= 0 || !Number.isInteger(reqItem.quantity)) {
        throw new Error(`Invalid quantity for ${product.name}.`);
      }
      if (product.stock < reqItem.quantity) {
        throw new Error(`Only ${product.stock} left for ${product.name}.`);
      }
      orderItems.push({
        productId: product.id,
        name: product.name,
        brand: product.brand,
        unit: product.unit,
        quantity: reqItem.quantity,
        unitPrice: product.price,
        lineTotal: Math.round(product.price * reqItem.quantity * 100) / 100,
      });
    }

    let discountAmount = 0;
    let appliedCode: string | undefined;
    if (params.couponCode && params.couponCode.trim()) {
      const check = this.validateCouponForUser({
        code: params.couponCode,
        userId: user.id,
        items: params.items,
        area: params.area,
      });
      if (!check.valid) {
        throw new Error(check.reason);
      }
      discountAmount = check.discountAmount;
      appliedCode = check.code;
    }

    const loyaltyToUse = params.redeemLoyalty ? Math.min(user.loyaltyPoints, 100) : 0;
    const totals = calculateOrderTotals({
      items: params.items,
      products: this.state.products,
      discountAmount,
      loyaltyPointsToRedeem: loyaltyToUse,
    });

    // Deduct stock & update demand signals atomically
    for (const item of orderItems) {
      const prod = this.state.products.find((p) => p.id === item.productId)!;
      prod.stock -= item.quantity;

      const sig = this.state.demandSignals.find(
        (s) => s.area === params.area && s.productId === item.productId
      );
      if (sig) {
        sig.historicalOrders7d += item.quantity;
        sig.currentStock = prod.stock;
      }

      // Add fresh expiry tracking item for perishables
      if (prod.expiryDays <= 14) {
        const now = new Date();
        const expDate = new Date(now.getTime() + prod.expiryDays * 86400000);
        this.state.expiryRecords.unshift({
          id: `exp-${crypto.randomUUID().slice(0, 8)}`,
          productId: prod.id,
          productName: prod.name,
          brand: prod.brand,
          categoryName: prod.categoryName,
          batchCode: `ORD-${Math.floor(100 + Math.random() * 900)}`,
          purchasedDate: now.toISOString().slice(0, 10),
          expiryDate: expDate.toISOString().slice(0, 10),
          daysRemaining: prod.expiryDays,
          quantityLabel: `${item.quantity} × ${prod.unit}`,
          status: prod.expiryDays <= 2 ? 'urgent' : prod.expiryDays <= 4 ? 'use_soon' : 'fresh',
          isDemoBatch: false,
        });
      }
    }

    if (appliedCode) {
      const offer = this.state.offers.find((o) => o.code === appliedCode);
      if (offer) offer.usedCount += 1;
      user.usedCouponCodes.push(appliedCode);
    }

    const earnedPoints = Math.max(5, Math.floor(totals.total / 40));
    user.loyaltyPoints = Math.max(0, user.loyaltyPoints - totals.loyaltyDiscount + earnedPoints);

    const newOrder: Order = {
      id: `FD-2026-${Math.floor(1050 + Math.random() * 8900)}`,
      userId: user.id,
      customerName: user.name,
      area: params.area,
      addressText: params.addressText,
      paymentMethod: params.paymentMethod,
      paymentModeLabel: 'Simulated Demo Payment',
      status: 'confirmed',
      items: orderItems,
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      discountAmount: totals.totalDiscount,
      couponCode: appliedCode,
      total: totals.total,
      estimatedMinutes: 16 + (params.area.length % 7),
      isSimulatedTracking: true,
      createdAt: new Date().toISOString(),
    };

    this.state.orders.unshift(newOrder);
    this.saveToDisk();
    return { order: newOrder, user: this.toPublicUser(user) };
  }

  getOrdersForUser(userId: string): Order[] {
    return this.state.orders.filter((o) => o.userId === userId);
  }

  cancelOrder(orderId: string, userId: string): Order {
    const order = this.state.orders.find((o) => o.id === orderId && o.userId === userId);
    if (!order) throw new Error('Order not found.');
    if (order.status === 'delivered' || order.status === 'cancelled') {
      throw new Error(`Order ${order.id} cannot be cancelled.`);
    }
    order.status = 'cancelled';
    for (const item of order.items) {
      const prod = this.state.products.find((p) => p.id === item.productId);
      if (prod) prod.stock += item.quantity;
    }
    this.saveToDisk();
    return order;
  }

  getExpiryRecords(): ExpiryRecord[] {
    return this.state.expiryRecords;
  }

  markExpiryConsumed(id: string): ExpiryRecord {
    const rec = this.state.expiryRecords.find((r) => r.id === id);
    if (!rec) throw new Error('Expiry record not found.');
    rec.status = 'consumed';
    this.saveToDisk();
    return rec;
  }

  getFamilyLists(userEmail: string): FamilySharedList[] {
    return this.state.familyLists.filter(
      (list) =>
        list.ownerEmail === userEmail ||
        list.members.some((m) => m.email.toLowerCase() === userEmail.toLowerCase())
    );
  }

  createFamilyList(name: string, user: PublicUser): FamilySharedList {
    const shareCode = `${name.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'FAM')}-${Math.floor(100 + Math.random() * 899)}`;
    const newList: FamilySharedList = {
      id: `fam-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      shareCode,
      ownerEmail: user.email,
      members: [{ name: user.name, email: user.email }],
      items: [],
      createdAt: new Date().toISOString(),
    };
    this.state.familyLists.unshift(newList);
    this.saveToDisk();
    return newList;
  }

  joinFamilyList(shareCode: string, user: PublicUser): FamilySharedList {
    const list = this.state.familyLists.find(
      (l) => l.shareCode.toUpperCase() === shareCode.trim().toUpperCase()
    );
    if (!list) throw new Error('Shared list code not found.');
    if (!list.members.some((m) => m.email.toLowerCase() === user.email.toLowerCase())) {
      list.members.push({ name: user.name, email: user.email });
      this.saveToDisk();
    }
    return list;
  }

  addFamilyListItem(listId: string, productId: string, quantity: number, user: PublicUser): FamilySharedList {
    const list = this.state.familyLists.find((l) => l.id === listId);
    if (!list) throw new Error('Shared list not found.');
    if (!list.members.some((m) => m.email.toLowerCase() === user.email.toLowerCase())) {
      throw new Error('You do not have access to this family list.');
    }
    const prod = this.state.products.find((p) => p.id === productId);
    if (!prod) throw new Error('Product not found.');

    const existing = list.items.find((i) => i.productId === productId);
    if (existing) {
      existing.quantity += Math.max(1, quantity);
      existing.addedByName = user.name;
      existing.addedByEmail = user.email;
      existing.updatedAt = new Date().toISOString();
    } else {
      list.items.push({
        id: `fli-${crypto.randomUUID().slice(0, 8)}`,
        productId: prod.id,
        productName: prod.name,
        unit: prod.unit,
        price: prod.price,
        quantity: Math.max(1, quantity),
        addedByName: user.name,
        addedByEmail: user.email,
        checked: false,
        updatedAt: new Date().toISOString(),
      });
    }
    this.saveToDisk();
    return list;
  }

  updateFamilyListItem(
    listId: string,
    itemId: string,
    patch: { quantity?: number; checked?: boolean },
    user: PublicUser
  ): FamilySharedList {
    const list = this.state.familyLists.find((l) => l.id === listId);
    if (!list) throw new Error('Shared list not found.');
    if (!list.members.some((m) => m.email.toLowerCase() === user.email.toLowerCase())) {
      throw new Error('Access denied.');
    }
    const item = list.items.find((i) => i.id === itemId);
    if (!item) throw new Error('Item not found.');
    if (typeof patch.quantity === 'number') {
      item.quantity = Math.max(1, Math.min(20, patch.quantity));
    }
    if (typeof patch.checked === 'boolean') {
      item.checked = patch.checked;
    }
    item.updatedAt = new Date().toISOString();
    this.saveToDisk();
    return list;
  }

  deleteFamilyListItem(listId: string, itemId: string, user: PublicUser): FamilySharedList {
    const list = this.state.familyLists.find((l) => l.id === listId);
    if (!list) throw new Error('Shared list not found.');
    if (!list.members.some((m) => m.email.toLowerCase() === user.email.toLowerCase())) {
      throw new Error('Access denied.');
    }
    list.items = list.items.filter((i) => i.id !== itemId);
    this.saveToDisk();
    return list;
  }

  incrementAiStat(key: keyof StoreState['aiStats']) {
    this.state.aiStats[key] += 1;
    this.saveToDisk();
  }

  // Admin methods
  getAdminOverview() {
    const totalOrders = this.state.orders.length;
    const totalSales = this.state.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const totalCustomers = this.state.users.filter((u) => u.role === 'customer').length;
    const lowStockProducts = this.state.products.filter((p) => p.stock <= 15);
    const totalRedemptions = this.state.offers.reduce((s, o) => s + o.usedCount, 0);

    return {
      totalOrders,
      totalSales: Math.round(totalSales),
      totalCustomers,
      lowStockCount: lowStockProducts.length,
      totalRedemptions,
      aiStats: this.state.aiStats,
      orders: this.state.orders,
      offers: this.state.offers,
      products: this.state.products,
      categories: this.state.categories,
      customers: this.state.users
        .filter((u) => u.role === 'customer')
        .map((u) => this.toPublicUser(u)),
      demandSignals: this.state.demandSignals,
    };
  }

  adminUpdateProduct(
    productId: string,
    patch: Partial<Pick<Product, 'price' | 'originalPrice' | 'stock' | 'isFeatured' | 'isTrending'>>
  ): Product {
    const prod = this.state.products.find((p) => p.id === productId);
    if (!prod) throw new Error('Product not found.');
    if (typeof patch.price === 'number' && patch.price >= 1) prod.price = patch.price;
    if (typeof patch.originalPrice === 'number' && patch.originalPrice >= prod.price) {
      prod.originalPrice = patch.originalPrice;
    }
    if (typeof patch.stock === 'number' && patch.stock >= 0) {
      prod.stock = patch.stock;
      for (const sig of this.state.demandSignals) {
        if (sig.productId === prod.id) sig.currentStock = patch.stock;
      }
    }
    if (typeof patch.isFeatured === 'boolean') prod.isFeatured = patch.isFeatured;
    if (typeof patch.isTrending === 'boolean') prod.isTrending = patch.isTrending;
    this.saveToDisk();
    return prod;
  }

  adminCreateProduct(input: {
    name: string;
    brand: string;
    categoryId: string;
    unit: string;
    price: number;
    stock: number;
    description: string;
  }): Product {
    const cat = this.state.categories.find((c) => c.id === input.categoryId);
    if (!cat) throw new Error('Invalid category.');
    const created: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      sku: `FD-NEW-${Math.floor(100 + Math.random() * 899)}`,
      name: input.name.trim(),
      brand: input.brand.trim() || 'FreshDash Select',
      categoryId: cat.id,
      categoryName: cat.name,
      description: input.description.trim(),
      unit: input.unit.trim() || '1 pack',
      price: Math.max(1, input.price),
      originalPrice: Math.max(1, Math.round(input.price * 1.1)),
      stock: Math.max(0, input.stock),
      isFeatured: true,
      isTrending: false,
      dietaryTags: ['fresh'],
      illustrationKey: 'paneer',
      imageUrl: cat.imageUrl,
      expiryDays: 14,
      rating: 4.8,
      searchKeywords: input.name.toLowerCase().split(/\s+/),
      alternativeIds: [],
    };
    this.state.products.unshift(created);
    this.saveToDisk();
    return created;
  }

  adminUpdateOrderStatus(orderId: string, status: OrderStatus): Order {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found.');
    order.status = status;
    this.saveToDisk();
    return order;
  }

  adminCreateOffer(input: {
    code: string;
    title: string;
    description: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    minOrderValue: number;
  }): Offer {
    const code = input.code.trim().toUpperCase();
    if (this.state.offers.some((o) => o.code === code)) {
      throw new Error('Offer code already exists.');
    }
    const created: Offer = {
      id: `offer-${crypto.randomUUID().slice(0, 8)}`,
      code,
      title: input.title.trim(),
      description: input.description.trim(),
      tagline: 'Admin promotion',
      discountType: input.discountType,
      discountValue: Math.max(1, input.discountValue),
      maxDiscount: input.discountType === 'percentage' ? 200 : undefined,
      minOrderValue: Math.max(0, input.minOrderValue),
      scope: 'cart_threshold',
      usageLimit: 500,
      usedCount: 0,
      startsAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 90 * 86400000).toISOString(),
      isActive: true,
    };
    this.state.offers.unshift(created);
    this.saveToDisk();
    return created;
  }

  adminToggleOffer(offerId: string): Offer {
    const offer = this.state.offers.find((o) => o.id === offerId);
    if (!offer) throw new Error('Offer not found.');
    offer.isActive = !offer.isActive;
    this.saveToDisk();
    return offer;
  }
}

export const store = new LocalStore();
