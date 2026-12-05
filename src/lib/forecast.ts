import type {
  AreaDemandSignal,
  DeliveryArea,
  LocalPulseForecast,
} from './types';

/**
 * LocalPulse Forecasting Engine
 * Combines 7-day historical completed orders (55%), cart activity (25%),
 * search intent (20%), and weekday/seasonal multipliers to estimate
 * 7-day hyperlocal demand per area and product.
 */
export function computeLocalPulseForecasts(
  signals: AreaDemandSignal[],
  areaFilter?: DeliveryArea,
  isSyntheticDemo = true
): LocalPulseForecast[] {
  const filtered = areaFilter
    ? signals.filter((s) => s.area === areaFilter)
    : signals;

  return filtered
    .map((signal) => {
      const orderComponent = signal.historicalOrders7d * 0.65;
      const cartComponent = signal.cartAdds7d * 0.42;
      const searchComponent = signal.searchSignals7d * 0.18;
      const rawPredicted =
        (orderComponent + cartComponent + searchComponent) * signal.seasonalFactor;

      const predictedDemand7d = Math.max(12, Math.round(rawPredicted));
      const ratio = predictedDemand7d / Math.max(1, signal.historicalOrders7d);

      const trendDirection: LocalPulseForecast['trendDirection'] =
        ratio >= 1.15 ? 'rising' : ratio <= 0.92 ? 'cooling' : 'steady';

      // Confidence improves with higher historical sample size, capped at 93%
      const sampleStrength = Math.min(1, signal.historicalOrders7d / 180);
      const confidencePct = Math.round(68 + sampleStrength * 24);

      // Compare 7-day predicted demand vs available stock
      const stockRatio = signal.currentStock / Math.max(1, predictedDemand7d / 7);
      const stockRisk: LocalPulseForecast['stockRisk'] =
        stockRatio < 1.2 ? 'restock_soon' : stockRatio < 2.2 ? 'watch' : 'healthy';

      const targetBuffer = Math.ceil(predictedDemand7d * 0.35);
      const recommendedRestockQty = Math.max(0, targetBuffer - signal.currentStock);

      return {
        area: signal.area,
        productId: signal.productId,
        productName: signal.productName,
        categoryName: signal.categoryName,
        actualOrders7d: signal.historicalOrders7d,
        predictedDemand7d,
        confidencePct,
        trendDirection,
        stockRisk,
        recommendedRestockQty,
        isSyntheticDemo,
        limitationNote: isSyntheticDemo
          ? 'Synthetic workshop baseline calibrated with live session searches and orders.'
          : 'Forecast weighted from completed orders and aggregated local intent.',
      };
    })
    .sort((a, b) => b.predictedDemand7d - a.predictedDemand7d);
}

export function summarizeAreaDemand(forecasts: LocalPulseForecast[]) {
  const areaTotals = new Map<
    DeliveryArea,
    { area: DeliveryArea; predictedTotal: number; actualTotal: number; topProduct: string; restockAlerts: number }
  >();

  for (const f of forecasts) {
    const existing = areaTotals.get(f.area);
    if (!existing) {
      areaTotals.set(f.area, {
        area: f.area,
        predictedTotal: f.predictedDemand7d,
        actualTotal: f.actualOrders7d,
        topProduct: f.productName,
        restockAlerts: f.stockRisk === 'restock_soon' ? 1 : 0,
      });
    } else {
      existing.predictedTotal += f.predictedDemand7d;
      existing.actualTotal += f.actualOrders7d;
      if (f.stockRisk === 'restock_soon') {
        existing.restockAlerts += 1;
      }
    }
  }

  return Array.from(areaTotals.values()).sort(
    (a, b) => b.predictedTotal - a.predictedTotal
  );
}
