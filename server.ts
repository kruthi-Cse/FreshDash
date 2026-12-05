import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  generateExpiryWasteSuggestions,
  parseVoiceShoppingCommand,
} from './src/lib/aiFallback';
import { computeLocalPulseForecasts, summarizeAreaDemand } from './src/lib/forecast';
import { buildBudgetPlan } from './src/lib/pricing';
import { DELIVERY_AREAS, type DeliveryArea, type OrderStatus } from './src/lib/types';
import { runFreshDashChat, runFreshDashMealPlan } from './server/geminiService';
import { store, verifySessionToken } from './server/store';

interface AuthedRequest extends Request {
  auth?: {
    userId: string;
    role: 'customer' | 'admin';
  };
}

function getAreaParam(raw: unknown): DeliveryArea {
  if (typeof raw === 'string' && DELIVERY_AREAS.includes(raw as DeliveryArea)) {
    return raw as DeliveryArea;
  }
  return 'Indiranagar';
}

function parseBearer(req: Request): { userId: string; role: 'customer' | 'admin' } | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return verifySessionToken(token);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const auth = parseBearer(req);
  if (!auth) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.auth = auth;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const auth = parseBearer(req);
  if (!auth) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  if (auth.role !== 'admin') {
    res.status(403).json({ error: 'Admin privileges required.' });
    return;
  }
  req.auth = auth;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      app: 'FreshDash',
      aiMode: process.env.GEMINI_API_KEY ? 'gemini-configured' : 'local-fallback',
    });
  });

  // Auth routes
  app.get('/api/auth/admin-status', (_req, res) => {
    res.json({ adminClaimed: store.hasAdminClaimed() });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    try {
      const { name, email, password } = req.body as {
        name?: string;
        email?: string;
        password?: string;
      };
      if (!email || !password || password.length < 6) {
        res.status(400).json({ error: 'Provide an admin email and password (min 6 characters).' });
        return;
      }
      const result = store.claimInitialAdmin(name || 'FreshDash Admin', email, password);
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/auth/demo-customer', (_req, res) => {
    try {
      const result = store.loginDemoCustomer();
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/auth/register', (req, res) => {
    try {
      const { name, email, password, area } = req.body as {
        name?: string;
        email?: string;
        password?: string;
        area?: DeliveryArea;
      };
      if (!name || !email || !password || password.length < 6) {
        res.status(400).json({ error: 'Name, email, and password (min 6 chars) are required.' });
        return;
      }
      const result = store.registerCustomer(name, email, password, getAreaParam(area));
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { email, password } = req.body as { email?: string; password?: string };
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const result = store.loginWithEmail(email, password);
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: (err as Error).message });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = store.getUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user });
  });

  app.post('/api/auth/addresses', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { label, line1, area, pincode, isDefault } = req.body as {
        label?: string;
        line1?: string;
        area?: DeliveryArea;
        pincode?: string;
        isDefault?: boolean;
      };
      if (!label || !line1 || !pincode) {
        res.status(400).json({ error: 'Label, street address, and pincode are required.' });
        return;
      }
      const user = store.addAddress(req.auth!.userId, {
        label: label.trim(),
        line1: line1.trim(),
        area: getAreaParam(area),
        pincode: pincode.trim(),
        isDefault: Boolean(isDefault),
      });
      res.json({ user });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/auth/addresses/:id', requireAuth, (req: AuthedRequest, res) => {
    try {
      const user = store.deleteAddress(req.auth!.userId, String(req.params.id));
      res.json({ user });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Catalog & Search
  app.get('/api/catalog', (req, res) => {
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const area = getAreaParam(req.query.area);
    if (search.length >= 2) {
      store.recordSearchSignal(area, search);
    }
    res.json({
      categories: store.getCategories(),
      products: store.getProducts(),
      areas: DELIVERY_AREAS,
    });
  });

  // LocalPulse Hyperlocal Intelligence (Customer-facing aggregated view)
  app.get('/api/localpulse', (req, res) => {
    const area = getAreaParam(req.query.area);
    const signals = store.getDemandSignals();
    const areaForecasts = computeLocalPulseForecasts(signals, area, true);
    const allForecasts = computeLocalPulseForecasts(signals, undefined, true);
    const areaSummary = summarizeAreaDemand(allForecasts);

    res.json({
      area,
      isSyntheticDemo: true,
      note: 'Aggregated area trends & 7-day forecasts (workshop synthetic baseline + live session signals; no personal histories exposed).',
      areaForecasts: areaForecasts.slice(0, 6),
      areaSummary,
    });
  });

  // DealZone Smart Offers
  app.get('/api/dealzone', (req, res) => {
    const area = getAreaParam(req.query.area);
    const offers = store.getOffers().filter((o) => o.isActive);
    res.json({
      area,
      offers,
    });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const auth = parseBearer(req);
    const { code, items, area } = req.body as {
      code?: string;
      items?: { productId: string; quantity: number }[];
      area?: DeliveryArea;
    };
    if (!code) {
      res.status(400).json({ valid: false, discountAmount: 0, reason: 'Enter a coupon code.' });
      return;
    }
    const result = store.validateCouponForUser({
      code,
      userId: auth?.userId,
      items: Array.isArray(items) ? items : [],
      area: getAreaParam(area),
    });
    res.json(result);
  });

  // Orders & Checkout
  app.get('/api/orders', requireAuth, (req: AuthedRequest, res) => {
    res.json({ orders: store.getOrdersForUser(req.auth!.userId) });
  });

  app.post('/api/orders', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { area, addressText, paymentMethod, items, couponCode, redeemLoyalty } = req.body as {
        area?: DeliveryArea;
        addressText?: string;
        paymentMethod?: 'Demo UPI' | 'Demo Card' | 'Cash on Delivery';
        items?: { productId: string; quantity: number }[];
        couponCode?: string;
        redeemLoyalty?: boolean;
      };
      if (!addressText || !addressText.trim()) {
        res.status(400).json({ error: 'Delivery address is required.' });
        return;
      }
      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Add at least one item to place an order.' });
        return;
      }
      const result = store.createOrder({
        userId: req.auth!.userId,
        area: getAreaParam(area),
        addressText: addressText.trim(),
        paymentMethod: paymentMethod || 'Demo UPI',
        items,
        couponCode,
        redeemLoyalty,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/orders/:id/cancel', requireAuth, (req: AuthedRequest, res) => {
    try {
      const order = store.cancelOrder(String(req.params.id), req.auth!.userId);
      res.json({ order });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Expiry & Food Waste Reduction
  app.get('/api/expiry', (_req, res) => {
    const records = store.getExpiryRecords();
    const waste = generateExpiryWasteSuggestions(records, store.getProducts());
    res.json({ records, ...waste });
  });

  app.post('/api/expiry/:id/consume', (req, res) => {
    try {
      const record = store.markExpiryConsumed(String(req.params.id));
      res.json({ record });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  // Family Shared Lists (Auth protected)
  app.get('/api/family-lists', requireAuth, (req: AuthedRequest, res) => {
    const user = store.getUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ lists: store.getFamilyLists(user.email) });
  });

  app.post('/api/family-lists', requireAuth, (req: AuthedRequest, res) => {
    try {
      const user = store.getUserById(req.auth!.userId);
      const { name } = req.body as { name?: string };
      if (!user || !name || !name.trim()) {
        res.status(400).json({ error: 'List name is required.' });
        return;
      }
      const list = store.createFamilyList(name, user);
      res.status(201).json({ list });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/family-lists/join', requireAuth, (req: AuthedRequest, res) => {
    try {
      const user = store.getUserById(req.auth!.userId);
      const { shareCode } = req.body as { shareCode?: string };
      if (!user || !shareCode || !shareCode.trim()) {
        res.status(400).json({ error: 'Share code is required.' });
        return;
      }
      const list = store.joinFamilyList(shareCode, user);
      res.json({ list });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  app.post('/api/family-lists/:id/items', requireAuth, (req: AuthedRequest, res) => {
    try {
      const user = store.getUserById(req.auth!.userId);
      const { productId, quantity } = req.body as { productId?: string; quantity?: number };
      if (!user || !productId) {
        res.status(400).json({ error: 'Product is required.' });
        return;
      }
      const list = store.addFamilyListItem(
        String(req.params.id),
        productId,
        quantity || 1,
        user
      );
      res.json({ list });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/family-lists/:id/items/:itemId', requireAuth, (req: AuthedRequest, res) => {
    try {
      const user = store.getUserById(req.auth!.userId);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const list = store.updateFamilyListItem(
        String(req.params.id),
        String(req.params.itemId),
        req.body as { quantity?: number; checked?: boolean },
        user
      );
      res.json({ list });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/family-lists/:id/items/:itemId', requireAuth, (req: AuthedRequest, res) => {
    try {
      const user = store.getUserById(req.auth!.userId);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const list = store.deleteFamilyListItem(
        String(req.params.id),
        String(req.params.itemId),
        user
      );
      res.json({ list });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // AI Endpoints (Server-side Gemini + deterministic fallback)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { message, history, area } = req.body as {
        message?: string;
        history?: { role: 'user' | 'assistant'; content: string }[];
        area?: DeliveryArea;
      };
      if (!message || !message.trim()) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }
      store.incrementAiStat('chatQueries');
      const reply = await runFreshDashChat({
        message: message.trim(),
        history: Array.isArray(history) ? history : [],
        products: store.getProducts(),
        area: getAreaParam(area),
      });
      res.json(reply);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/ai/meal-plan', async (req, res) => {
    try {
      const { preference, mode, servings } = req.body as {
        preference?: string;
        mode?: 'daily' | 'weekly';
        servings?: number;
      };
      store.incrementAiStat('mealPlansGenerated');
      const plan = await runFreshDashMealPlan({
        preference: preference || 'Balanced Vegetarian',
        mode: mode === 'weekly' ? 'weekly' : 'daily',
        servings: Math.max(1, Math.min(12, Number(servings) || 2)),
        products: store.getProducts(),
      });
      res.json(plan);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/ai/budget-plan', (req, res) => {
    const { budget, preference } = req.body as {
      budget?: number;
      preference?: 'balanced' | 'vegetarian' | 'high-protein' | 'essentials';
    };
    const parsedBudget = Number(budget);
    if (!Number.isFinite(parsedBudget) || parsedBudget < 100) {
      res.status(400).json({ error: 'Enter a grocery budget of at least ₹100.' });
      return;
    }
    store.incrementAiStat('budgetPlansGenerated');
    const result = buildBudgetPlan({
      budget: parsedBudget,
      products: store.getProducts(),
      preference: preference || 'balanced',
    });
    res.json(result);
  });

  app.post('/api/ai/voice-parse', (req, res) => {
    const { transcript } = req.body as { transcript?: string };
    store.incrementAiStat('voiceCommandsParsed');
    const result = parseVoiceShoppingCommand(transcript || '', store.getProducts());
    res.json(result);
  });

  // Protected Admin Routes
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const overview = store.getAdminOverview();
    const forecasts = computeLocalPulseForecasts(overview.demandSignals, undefined, true);
    const areaSummary = summarizeAreaDemand(forecasts);
    res.json({
      ...overview,
      forecasts,
      areaSummary,
    });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    try {
      const created = store.adminCreateProduct(
        req.body as {
          name: string;
          brand: string;
          categoryId: string;
          unit: string;
          price: number;
          stock: number;
          description: string;
        }
      );
      res.status(201).json({ product: created });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
    try {
      const updated = store.adminUpdateProduct(
        String(req.params.id),
        req.body as { price?: number; stock?: number; isFeatured?: boolean; isTrending?: boolean }
      );
      res.json({ product: updated });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    try {
      const { status } = req.body as { status?: OrderStatus };
      if (!status) {
        res.status(400).json({ error: 'Status is required.' });
        return;
      }
      const order = store.adminUpdateOrderStatus(String(req.params.id), status);
      res.json({ order });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/offers', requireAdmin, (req, res) => {
    try {
      const offer = store.adminCreateOffer(
        req.body as {
          code: string;
          title: string;
          description: string;
          discountType: 'percentage' | 'fixed';
          discountValue: number;
          minOrderValue: number;
        }
      );
      res.status(201).json({ offer });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/offers/:id/toggle', requireAdmin, (req, res) => {
    try {
      const offer = store.adminToggleOffer(String(req.params.id));
      res.json({ offer });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  // Serve Vite in dev or dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FreshDash server running on http://localhost:${PORT}`);
  });
}

startServer();
