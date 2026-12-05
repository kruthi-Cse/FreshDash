import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBudgetPlan,
  calculateDeliveryFee,
  calculateOrderTotals,
  calculateSubtotal,
  validateOfferForCart,
} from './pricing';
import { SEED_OFFERS, SEED_PRODUCTS } from '../../server/catalogSeed';

test('calculates subtotal and free delivery threshold accurately', () => {
  const subtotalLow = calculateSubtotal(
    [{ productId: 'prod-paneer-malai', quantity: 2 }],
    SEED_PRODUCTS
  );
  assert.equal(subtotalLow, 184);
  assert.equal(calculateDeliveryFee(subtotalLow), 29);

  const subtotalFree = calculateSubtotal(
    [{ productId: 'prod-ghee-bilona', quantity: 2 }],
    SEED_PRODUCTS
  );
  assert.equal(subtotalFree, 790);
  assert.equal(calculateDeliveryFee(subtotalFree), 0);
});

test('validates first-order, location, and minimum-order coupons safely', () => {
  const firstOffer = SEED_OFFERS.find((o) => o.code === 'FIRST15');
  const validFirst = validateOfferForCart({
    offer: firstOffer,
    items: [{ productId: 'prod-coffee-malabar', quantity: 1 }],
    products: SEED_PRODUCTS,
    area: 'Indiranagar',
    userOrderCount: 0,
    userUsedCodes: [],
    now: new Date('2026-06-01T00:00:00.000Z'),
  });
  assert.equal(validFirst.valid, true);
  assert.equal(validFirst.discountAmount, 40);

  const blockedRepeat = validateOfferForCart({
    offer: firstOffer,
    items: [{ productId: 'prod-coffee-malabar', quantity: 1 }],
    products: SEED_PRODUCTS,
    area: 'Indiranagar',
    userOrderCount: 1,
    userUsedCodes: [],
    now: new Date('2026-06-01T00:00:00.000Z'),
  });
  assert.equal(blockedRepeat.valid, false);

  const localOffer = SEED_OFFERS.find((o) => o.code === 'LOCALINDIRA');
  const blockedArea = validateOfferForCart({
    offer: localOffer,
    items: [{ productId: 'prod-ghee-bilona', quantity: 1 }],
    products: SEED_PRODUCTS,
    area: 'Whitefield',
    userOrderCount: 0,
    userUsedCodes: [],
    now: new Date('2026-06-01T00:00:00.000Z'),
  });
  assert.equal(blockedArea.valid, false);
});

test('prevents negative order totals even with excessive discount', () => {
  const totals = calculateOrderTotals({
    items: [{ productId: 'prod-spinach-hydro', quantity: 1 }],
    products: SEED_PRODUCTS,
    discountAmount: 9999,
    loyaltyPointsToRedeem: 500,
  });
  assert.ok(totals.total >= 0);
  assert.equal(totals.couponDiscount, 54);
});

test('Smart Budget Guardian respects budget and suggests swaps', () => {
  const plan = buildBudgetPlan({
    budget: 600,
    products: SEED_PRODUCTS,
    preference: 'balanced',
  });
  assert.equal(plan.isOverBudget, false);
  assert.ok(plan.totalCost <= 600);
  assert.ok(plan.items.length >= 3);
});
