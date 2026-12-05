import type {
  BudgetPlanResult,
  CartItem,
  DeliveryArea,
  MatchedCartSuggestion,
  Offer,
  Product,
} from './types';

export const FREE_DELIVERY_THRESHOLD = 499;
export const STANDARD_DELIVERY_FEE = 29;

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  discountAmount: number;
  reason: string;
  offer?: Offer;
}

export function calculateSubtotal(items: CartItem[], products: Product[]): number {
  const productMap = new Map(products.map((p) => [p.id, p]));
  let total = 0;
  for (const item of items) {
    if (item.quantity <= 0) continue;
    const product = productMap.get(item.productId);
    if (!product) continue;
    total += Math.max(0, product.price) * item.quantity;
  }
  return Math.round(total * 100) / 100;
}

export function calculateDeliveryFee(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
}

export function validateOfferForCart(params: {
  offer: Offer | undefined;
  items: CartItem[];
  products: Product[];
  area: DeliveryArea;
  userOrderCount: number;
  userUsedCodes: string[];
  now?: Date;
}): CouponValidationResult {
  const { offer, items, products, area, userOrderCount, userUsedCodes, now = new Date() } = params;

  if (!offer) {
    return {
      valid: false,
      code: '',
      discountAmount: 0,
      reason: 'Coupon code not found in FreshDash DealZone.',
    };
  }

  if (!offer.isActive) {
    return {
      valid: false,
      code: offer.code,
      discountAmount: 0,
      reason: `Offer ${offer.code} is currently paused.`,
    };
  }

  const startMs = Date.parse(offer.startsAt);
  const endMs = Date.parse(offer.expiresAt);
  const nowMs = now.getTime();
  if (!Number.isNaN(startMs) && nowMs < startMs) {
    return {
      valid: false,
      code: offer.code,
      discountAmount: 0,
      reason: `Offer ${offer.code} starts on ${new Date(startMs).toLocaleDateString()}.`,
    };
  }
  if (!Number.isNaN(endMs) && nowMs > endMs) {
    return {
      valid: false,
      code: offer.code,
      discountAmount: 0,
      reason: `Offer ${offer.code} has expired.`,
    };
  }

  if (offer.usedCount >= offer.usageLimit) {
    return {
      valid: false,
      code: offer.code,
      discountAmount: 0,
      reason: `Offer ${offer.code} has reached its redemption limit.`,
    };
  }

  if (userUsedCodes.includes(offer.code.toUpperCase())) {
    return {
      valid: false,
      code: offer.code,
      discountAmount: 0,
      reason: `You have already redeemed ${offer.code} on a previous order.`,
    };
  }

  if (offer.firstOrderOnly && userOrderCount > 0) {
    return {
      valid: false,
      code: offer.code,
      discountAmount: 0,
      reason: `${offer.code} is valid only on your first FreshDash order.`,
    };
  }

  if (offer.eligibleAreas && offer.eligibleAreas.length > 0 && !offer.eligibleAreas.includes(area)) {
    return {
      valid: false,
      code: offer.code,
      discountAmount: 0,
      reason: `${offer.code} is valid for ${offer.eligibleAreas.join(', ')} deliveries.`,
    };
  }

  const subtotal = calculateSubtotal(items, products);
  if (subtotal < offer.minOrderValue) {
    const deficit = Math.ceil(offer.minOrderValue - subtotal);
    return {
      valid: false,
      code: offer.code,
      discountAmount: 0,
      reason: `Add ₹${deficit} more to meet the ₹${offer.minOrderValue} minimum order value.`,
    };
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  let eligibleSubtotal = subtotal;
  if (
    (offer.eligibleCategoryIds && offer.eligibleCategoryIds.length > 0) ||
    (offer.eligibleProductIds && offer.eligibleProductIds.length > 0)
  ) {
    eligibleSubtotal = 0;
    for (const item of items) {
      const p = productMap.get(item.productId);
      if (!p || item.quantity <= 0) continue;
      const catMatch = offer.eligibleCategoryIds?.includes(p.categoryId) ?? false;
      const prodMatch = offer.eligibleProductIds?.includes(p.id) ?? false;
      if (catMatch || prodMatch) {
        eligibleSubtotal += p.price * item.quantity;
      }
    }
    if (eligibleSubtotal <= 0) {
      return {
        valid: false,
        code: offer.code,
        discountAmount: 0,
        reason: `Add an eligible item to use ${offer.code}.`,
      };
    }
  }

  let discount = 0;
  if (offer.discountType === 'percentage') {
    discount = Math.round((eligibleSubtotal * offer.discountValue) / 100);
    if (offer.maxDiscount && offer.maxDiscount > 0) {
      discount = Math.min(discount, offer.maxDiscount);
    }
  } else {
    discount = Math.round(offer.discountValue);
  }

  // Never allow negative product prices or discount exceeding subtotal
  discount = Math.max(0, Math.min(discount, subtotal));

  return {
    valid: true,
    code: offer.code,
    discountAmount: discount,
    reason: `Saved ₹${discount} with ${offer.code}`,
    offer,
  };
}

export function calculateOrderTotals(params: {
  items: CartItem[];
  products: Product[];
  discountAmount?: number;
  loyaltyPointsToRedeem?: number;
}) {
  const subtotal = calculateSubtotal(params.items, params.products);
  const deliveryFee = calculateDeliveryFee(subtotal);
  const couponDiscount = Math.max(0, Math.min(params.discountAmount ?? 0, subtotal));
  const loyaltyDiscount = Math.max(
    0,
    Math.min(params.loyaltyPointsToRedeem ?? 0, Math.max(0, subtotal - couponDiscount))
  );
  const totalDiscount = couponDiscount + loyaltyDiscount;
  const total = Math.max(0, Math.round((subtotal + deliveryFee - totalDiscount) * 100) / 100);

  return {
    subtotal,
    deliveryFee,
    couponDiscount,
    loyaltyDiscount,
    totalDiscount,
    total,
  };
}

export function buildBudgetPlan(params: {
  budget: number;
  products: Product[];
  preference?: 'balanced' | 'vegetarian' | 'high-protein' | 'essentials';
}): BudgetPlanResult {
  const budget = Math.max(100, Math.round(params.budget));
  const pref = params.preference ?? 'balanced';
  const available = params.products.filter((p) => p.stock > 0);

  const scored = [...available].sort((a, b) => {
    const aMatch =
      pref === 'high-protein'
        ? a.dietaryTags.includes('high-protein') ? 1 : 0
        : pref === 'vegetarian'
          ? a.dietaryTags.includes('vegan') || a.categoryId === 'cat-produce' || a.categoryId === 'cat-dairy' ? 1 : 0
          : 0;
    const bMatch =
      pref === 'high-protein'
        ? b.dietaryTags.includes('high-protein') ? 1 : 0
        : pref === 'vegetarian'
          ? b.dietaryTags.includes('vegan') || b.categoryId === 'cat-produce' || b.categoryId === 'cat-dairy' ? 1 : 0
          : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;
    return a.price - b.price;
  });

  // Pick a balanced basket covering core categories first
  const categoryPriority = ['cat-produce', 'cat-dairy', 'cat-pantry', 'cat-bakery', 'cat-snacks'];
  const picked: MatchedCartSuggestion[] = [];
  const pickedIds = new Set<string>();
  let running = 0;

  for (const catId of categoryPriority) {
    const candidate = scored.find((p) => p.categoryId === catId && !pickedIds.has(p.id));
    if (candidate && running + candidate.price <= budget) {
      picked.push({
        productId: candidate.id,
        name: candidate.name,
        brand: candidate.brand,
        unit: candidate.unit,
        price: candidate.price,
        quantity: 1,
        stock: candidate.stock,
        reason: `Core ${candidate.categoryName.toLowerCase()} pick`,
      });
      pickedIds.add(candidate.id);
      running += candidate.price;
    }
  }

  for (const candidate of scored) {
    if (pickedIds.has(candidate.id)) continue;
    if (picked.length >= 8) break;
    if (running + candidate.price <= budget) {
      picked.push({
        productId: candidate.id,
        name: candidate.name,
        brand: candidate.brand,
        unit: candidate.unit,
        price: candidate.price,
        quantity: 1,
        stock: candidate.stock,
        reason: 'Fits remaining budget',
      });
      pickedIds.add(candidate.id);
      running += candidate.price;
    }
  }

  // If budget was too tight for even 1 item, pick cheapest staple and flag over-budget
  if (picked.length === 0 && available.length > 0) {
    const cheapest = [...available].sort((a, b) => a.price - b.price)[0];
    picked.push({
      productId: cheapest.id,
      name: cheapest.name,
      brand: cheapest.brand,
      unit: cheapest.unit,
      price: cheapest.price,
      quantity: 1,
      stock: cheapest.stock,
      reason: 'Lowest-cost essential',
    });
    running = cheapest.price;
  }

  // Find affordable swaps for the priciest items in the basket
  const affordableSwaps: BudgetPlanResult['affordableSwaps'] = [];
  for (const item of picked) {
    const sameCatCheaper = available
      .filter((p) => {
        const orig = available.find((x) => x.id === item.productId);
        return orig && p.categoryId === orig.categoryId && p.price < item.price && !pickedIds.has(p.id);
      })
      .sort((a, b) => a.price - b.price)[0];

    if (sameCatCheaper) {
      affordableSwaps.push({
        fromName: item.name,
        toProduct: {
          productId: sameCatCheaper.id,
          name: sameCatCheaper.name,
          brand: sameCatCheaper.brand,
          unit: sameCatCheaper.unit,
          price: sameCatCheaper.price,
          quantity: 1,
          stock: sameCatCheaper.stock,
          reason: `Lower-cost swap in ${sameCatCheaper.categoryName}`,
        },
        savings: item.price - sameCatCheaper.price,
      });
    }
  }

  const isOverBudget = running > budget;
  const remainingBudget = budget - running;
  const utilizationPct = Math.min(150, Math.round((running / budget) * 100));

  const tips = [
    running < FREE_DELIVERY_THRESHOLD
      ? `Add ₹${FREE_DELIVERY_THRESHOLD - running} in staples to unlock free delivery and save ₹${STANDARD_DELIVERY_FEE}.`
      : `Your basket qualifies for free delivery (orders ₹${FREE_DELIVERY_THRESHOLD}+).`,
    'Check DealZone for combo offers and near-expiry markdowns to stretch your weekly budget.',
    'Buying core grains and dairy in exact weekly quantities prevents spoilage waste.',
  ];

  return {
    budget,
    totalCost: running,
    remainingBudget,
    isOverBudget,
    utilizationPct,
    items: picked,
    affordableSwaps: affordableSwaps.slice(0, 3),
    tips,
  };
}
