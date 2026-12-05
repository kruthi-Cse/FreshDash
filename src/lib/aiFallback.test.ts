import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateExpiryWasteSuggestions,
  generateFallbackChatReply,
  generateFallbackMealPlan,
  parseVoiceShoppingCommand,
} from './aiFallback';
import { createSeedExpiryRecords, SEED_PRODUCTS } from '../../server/catalogSeed';

test('FreshDash AI fallback resolves paneer butter masala recipe with catalog items', () => {
  const reply = generateFallbackChatReply(
    'I want to prepare paneer butter masala for four people.',
    SEED_PRODUCTS,
    'Indiranagar'
  );
  assert.ok(reply.content.includes('Paneer Butter Masala'));
  assert.ok(reply.matchedProducts.some((m) => m.productId === 'prod-paneer-malai'));
  assert.ok((reply.recipeSteps?.length ?? 0) >= 2);
});

test('Voice shopping parser extracts multi-item quantities and flags missing items', () => {
  const parsed = parseVoiceShoppingCommand(
    'Add two kilograms of apples and one litre of milk',
    SEED_PRODUCTS
  );
  assert.equal(parsed.matchedItems.length, 2);
  const apple = parsed.matchedItems.find((i) => i.productId === 'prod-apple-kinnaur');
  const milk = parsed.matchedItems.find((i) => i.productId === 'prod-milk-a2');
  assert.equal(apple?.quantity, 2);
  assert.equal(milk?.quantity, 1);

  const unclear = parseVoiceShoppingCommand('Add 2 kg', SEED_PRODUCTS);
  assert.equal(unclear.matchedItems.length, 0);
  assert.ok(unclear.clarifications.length > 0);
});

test('Meal planner and expiry food waste reducer return actionable suggestions', () => {
  const plan = generateFallbackMealPlan({
    preference: 'Vegetarian',
    mode: 'daily',
    servings: 2,
    products: SEED_PRODUCTS,
  });
  assert.equal(plan.days.length, 1);
  assert.equal(plan.days[0].meals.length, 3);
  assert.ok(plan.totalEstimatedCost > 0);

  const waste = generateExpiryWasteSuggestions(createSeedExpiryRecords(), SEED_PRODUCTS);
  assert.ok(waste.urgentItems.length >= 1);
  assert.ok(waste.recipes.length >= 1);
});
