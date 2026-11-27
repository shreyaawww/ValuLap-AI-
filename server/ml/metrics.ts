import { FeatureImportanceItem, PriceBucket } from '../../shared/types';
import { FeatureEncoderState } from './encoding';

export function computeRegressionMetrics(
  actuals: number[],
  predicted: number[]
): { mae: number; rmse: number; r2: number } {
  const n = actuals.length;
  if (n === 0) return { mae: 0, rmse: 0, r2: 0 };

  let absErr = 0;
  let sqErr = 0;
  let sumActual = 0;
  for (let i = 0; i < n; i++) {
    const err = actuals[i] - predicted[i];
    absErr += Math.abs(err);
    sqErr += err * err;
    sumActual += actuals[i];
  }

  const meanActual = sumActual / n;
  let totalSumSq = 0;
  for (let i = 0; i < n; i++) {
    const diff = actuals[i] - meanActual;
    totalSumSq += diff * diff;
  }

  const mae = Math.round(absErr / n);
  const rmse = Math.round(Math.sqrt(sqErr / n));
  const r2 = totalSumSq > 1e-6 ? Number((1 - sqErr / totalSumSq).toFixed(3)) : 0;

  return { mae, rmse, r2 };
}

export function aggregateFeatureImportance(
  rawImportances: number[],
  encoder: FeatureEncoderState
): FeatureImportanceItem[] {
  const grouped = new Map<string, number>();

  rawImportances.forEach((val, idx) => {
    const group = encoder.featureGroups[idx] || 'Other';
    grouped.set(group, (grouped.get(group) || 0) + val);
  });

  const total = Array.from(grouped.values()).reduce((a, b) => a + b, 0) || 1;
  return Array.from(grouped.entries())
    .map(([feature, val]) => ({
      feature,
      importancePct: Number(((val / total) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.importancePct - a.importancePct);
}

export function computeLinearFeatureImportance(
  weights: number[],
  encoder: FeatureEncoderState
): FeatureImportanceItem[] {
  const absWeights = weights.map((w) => Math.abs(w));
  return aggregateFeatureImportance(absWeights, encoder);
}

export function computePriceDistribution(prices: number[]): PriceBucket[] {
  const buckets = [
    { range: 'Under ₹20k', min: 0, max: 20000, count: 0 },
    { range: '₹20k–₹35k', min: 20000, max: 35000, count: 0 },
    { range: '₹35k–₹50k', min: 35000, max: 50000, count: 0 },
    { range: '₹50k–₹75k', min: 50000, max: 75000, count: 0 },
    { range: '₹75k+', min: 75000, max: Infinity, count: 0 },
  ];

  for (const p of prices) {
    const b = buckets.find((bucket) => p >= bucket.min && p < bucket.max);
    if (b) b.count++;
  }

  return buckets.map(({ range, count }) => ({ range, count }));
}
