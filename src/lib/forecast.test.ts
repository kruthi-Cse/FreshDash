import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLocalPulseForecasts, summarizeAreaDemand } from './forecast';
import { createSeedDemandSignals, SEED_PRODUCTS } from '../../server/catalogSeed';

test('LocalPulse generates area-filtered 7-day forecasts and summary totals', () => {
  const signals = createSeedDemandSignals(SEED_PRODUCTS);
  const indiranagar = computeLocalPulseForecasts(signals, 'Indiranagar', true);
  assert.ok(indiranagar.length > 0);
  assert.ok(indiranagar.every((f) => f.area === 'Indiranagar'));
  assert.ok(indiranagar.every((f) => f.predictedDemand7d > 0 && f.confidencePct >= 65));

  const all = computeLocalPulseForecasts(signals, undefined, true);
  const summary = summarizeAreaDemand(all);
  assert.equal(summary.length, 6);
  assert.ok(summary[0].predictedTotal >= summary[1].predictedTotal);
});
