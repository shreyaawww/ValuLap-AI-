import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLaptopInput, formatInr } from '../shared/validation';
import { generateCsvTemplate, validateAndNormalizeDataset } from '../server/ml/csv';
import { DEMO_SAMPLE_ROWS } from '../server/ml/demoData';
import { computeRegressionMetrics } from '../server/ml/metrics';
import {
  computeSimulatedMarketTrend,
  evaluateCoverage,
  predictLaptopValue,
  trainRegressionPipeline,
} from '../server/services/modelService';
import {
  subscribeToPriceAlert,
  suggestTargetPriceInr,
  validatePriceAlertInput,
} from '../src/lib/priceAlertService';

test('validateLaptopInput rejects negative age and invalid fields', () => {
  const invalid = validateLaptopInput({
    brand: 'Dell',
    ageYears: -2,
    processorBrand: 'Intel',
    processorSeries: 'Core i5',
    ramGb: 8,
    storageType: 'SSD',
    storageGb: 512,
    graphicsType: 'Integrated',
    condition: 'Good',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.ageYears);
});

test('validateLaptopInput accepts valid configuration and optional notes', () => {
  const valid = validateLaptopInput({
    brand: 'HP',
    ageYears: 2.5,
    processorBrand: 'AMD',
    processorSeries: 'Ryzen 5',
    ramGb: 16,
    storageType: 'SSD',
    storageGb: 512,
    graphicsType: 'Integrated',
    condition: 'Excellent',
    batteryHealthPct: 88,
    warrantyMonths: 4,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.sanitized?.ramGb, 16);
  assert.equal(valid.sanitized?.batteryHealthPct, 88);
});

test('formatInr formats Indian rupee amounts accurately', () => {
  assert.equal(formatInr(28500), '₹28,500');
});

test('CSV template and dataset validator detect duplicates, missing prices, and retail exclusions', () => {
  const template = generateCsvTemplate();
  assert.ok(template.includes('resale_price_inr'));

  const csvRows = [
    'brand,age_years,processor_brand,processor_series,ram_gb,storage_type,storage_gb,graphics_type,condition,resale_price_inr,price_type',
    ...DEMO_SAMPLE_ROWS.slice(0, 18).map(
      (r) =>
        `${r.brand},${r.ageYears},${r.processorBrand},${r.processorSeries},${r.ramGb},${r.storageType},${r.storageGb},${r.graphicsType},${r.condition},${r.resalePriceInr},transaction`
    ),
    // Duplicate of row 0
    `${DEMO_SAMPLE_ROWS[0].brand},${DEMO_SAMPLE_ROWS[0].ageYears},${DEMO_SAMPLE_ROWS[0].processorBrand},${DEMO_SAMPLE_ROWS[0].processorSeries},${DEMO_SAMPLE_ROWS[0].ramGb},${DEMO_SAMPLE_ROWS[0].storageType},${DEMO_SAMPLE_ROWS[0].storageGb},${DEMO_SAMPLE_ROWS[0].graphicsType},${DEMO_SAMPLE_ROWS[0].condition},${DEMO_SAMPLE_ROWS[0].resalePriceInr},transaction`,
    // New retail price should be excluded
    'Dell,0,Intel,Core i5,16,SSD,512,Integrated,Excellent,68000,new',
    // Missing target price should be dropped, never invented
    'HP,2,Intel,Core i5,8,SSD,512,Integrated,Good,,asking',
  ].join('\n');

  const { report, rows } = validateAndNormalizeDataset(csvRows);
  assert.equal(report.valid, true);
  assert.equal(report.duplicateCount, 1);
  assert.equal(report.droppedRows, 2);
  assert.equal(rows.length, 18);
  assert.ok(report.priceTypeWarnings.some((w) => w.includes('new/retail')));
});

test('Regression pipeline trains and evaluates Linear, Decision Tree, and Random Forest models', () => {
  const artifact = trainRegressionPipeline(DEMO_SAMPLE_ROWS, {
    isDemoMode: true,
    datasetDescription: 'Unit test sample dataset',
  });

  assert.equal(artifact.algorithmComparison.length, 3);
  assert.ok(artifact.metrics.mae > 0);
  assert.ok(artifact.metrics.rmse >= artifact.metrics.mae);
  assert.ok(artifact.featureImportance.length > 0);
  assert.equal(artifact.actualVsPredicted.length, artifact.testSize);

  const cov = evaluateCoverage(
    {
      brand: 'Dell',
      ageYears: 13,
      processorBrand: 'Intel',
      processorSeries: 'Core i5',
      ramGb: 64,
      storageType: 'SSD',
      storageGb: 512,
      graphicsType: 'Integrated',
      condition: 'Good',
    },
    artifact
  );
  assert.equal(cov.sufficient, false);
  assert.ok(cov.warning);
});

test('computeRegressionMetrics calculates exact MAE, RMSE, and R2', () => {
  const metrics = computeRegressionMetrics([10000, 20000, 30000], [11000, 19000, 30000]);
  assert.equal(metrics.mae, 667);
  assert.ok(metrics.r2 > 0.98);
});

test('predictLaptopValue returns INR estimate, factors, and Demo Mode flag by default', () => {
  const pred = predictLaptopValue({
    brand: 'Dell',
    ageYears: 3,
    processorBrand: 'Intel',
    processorSeries: 'Core i5',
    ramGb: 8,
    storageType: 'SSD',
    storageGb: 512,
    graphicsType: 'Integrated',
    condition: 'Good',
  });

  assert.equal(pred.isDemoMode, true);
  assert.ok(pred.estimatedPriceInr > 5000);
  assert.ok(pred.factors.length >= 4);
  assert.equal(pred.marketTrend.windowDays, 30);
  assert.equal(pred.marketTrend.isSimulated, true);
  assert.ok(pred.marketTrend.direction === 'up' || pred.marketTrend.direction === 'down');
  assert.equal(pred.marketTrend.historyPoints.length, 7);
  assert.equal(pred.marketTrend.historyPoints[0].dayOffset, -30);
  assert.equal(
    pred.marketTrend.historyPoints[pred.marketTrend.historyPoints.length - 1].priceInr,
    pred.estimatedPriceInr
  );

  const highDemandTrend = computeSimulatedMarketTrend(
    {
      brand: 'Apple',
      ageYears: 1,
      processorBrand: 'Apple',
      processorSeries: 'Apple M-series',
      ramGb: 16,
      storageType: 'SSD',
      storageGb: 512,
      graphicsType: 'Integrated',
      condition: 'Excellent',
    },
    78000
  );
  assert.equal(highDemandTrend.direction, 'up');
  assert.ok(highDemandTrend.changeInr > 0);
  assert.equal(highDemandTrend.historyPoints[0].priceInr, highDemandTrend.previousEstimateInr);
  assert.equal(highDemandTrend.historyPoints[6].priceInr, 78000);

  const agingHddTrend = computeSimulatedMarketTrend(
    {
      brand: 'Acer',
      ageYears: 6,
      processorBrand: 'Intel',
      processorSeries: 'Core i3',
      ramGb: 4,
      storageType: 'HDD',
      storageGb: 512,
      graphicsType: 'Integrated',
      condition: 'Poor',
    },
    12000
  );
  assert.equal(agingHddTrend.direction, 'down');
  assert.ok(agingHddTrend.changeInr < 0);
  assert.equal(agingHddTrend.historyPoints[0].priceInr, agingHddTrend.previousEstimateInr);
  assert.equal(agingHddTrend.historyPoints[6].priceInr, 12000);
});

test('priceAlertService validates email/threshold and creates placeholder subscription', async () => {
  const invalid = validatePriceAlertInput({
    email: 'not-an-email',
    triggerMode: 'target_drop',
    targetPriceInr: 500,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.targetPriceInr);

  assert.equal(suggestTargetPriceInr(28500), 27000);

  const sampleSpecs = {
    brand: 'Dell' as const,
    ageYears: 3,
    processorBrand: 'Intel' as const,
    processorSeries: 'Core i5' as const,
    ramGb: 8,
    storageType: 'SSD' as const,
    storageGb: 512,
    graphicsType: 'Integrated' as const,
    condition: 'Good' as const,
  };

  const anyChangeSub = await subscribeToPriceAlert(
    {
      email: 'Tracker@Example.com',
      triggerMode: 'any_change',
      targetPriceInr: null,
      frequency: 'instant',
      estimatedPriceInr: 28500,
      specs: sampleSpecs,
    },
    { skipDelay: true }
  );

  assert.equal(anyChangeSub.email, 'tracker@example.com');
  assert.equal(anyChangeSub.triggerMode, 'any_change');
  assert.equal(anyChangeSub.targetPriceInr, null);

  const targetDropSub = await subscribeToPriceAlert(
    {
      email: 'Buyer@Example.com',
      triggerMode: 'target_drop',
      targetPriceInr: 27000,
      frequency: 'weekly',
      estimatedPriceInr: 28500,
      specs: sampleSpecs,
    },
    { skipDelay: true }
  );

  assert.equal(targetDropSub.email, 'buyer@example.com');
  assert.equal(targetDropSub.triggerMode, 'target_drop');
  assert.equal(targetDropSub.targetPriceInr, 27000);
  assert.equal(targetDropSub.status, 'active_placeholder');
  assert.ok(targetDropSub.configurationLabel.includes('Dell'));
});
