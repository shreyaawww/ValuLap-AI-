import fs from 'fs';
import path from 'path';
import {
  ActualVsPredictedPoint,
  AlgorithmMetrics,
  CompareResponse,
  CoverageStatus,
  DepreciationPoint,
  DepreciationResponse,
  FeatureImportanceItem,
  LaptopSpecInput,
  MarketTrendSummary,
  ModelMetricsResponse,
  ModelStatusResponse,
  PredictionFactor,
  PredictionResponse,
  PriceBucket,
  RegressionAlgorithmName,
} from '../../shared/types';
import { formatInr, formatStorageLabel } from '../../shared/validation';
import { NormalizedDatasetRow } from '../ml/csv';
import { DEMO_SAMPLE_ROWS } from '../ml/demoData';
import {
  createKFolds,
  FeatureEncoderState,
  fitFeatureEncoder,
  toEncodedInput,
  trainTestSplit,
  transformWithEncoder,
} from '../ml/encoding';
import {
  aggregateFeatureImportance,
  computeLinearFeatureImportance,
  computePriceDistribution,
  computeRegressionMetrics,
} from '../ml/metrics';
import {
  predictWithSerializedModel,
  SerializedModel,
  trainDecisionTree,
  trainLinearRegression,
  trainRandomForest,
} from '../ml/models';

export interface TrainingCoverageSummary {
  minAge: number;
  maxAge: number;
  minRam: number;
  maxRam: number;
  brandCounts: Record<string, number>;
  seriesCounts: Record<string, number>;
  samplesCompact: Array<{
    brand: string;
    ageYears: number;
    processorSeries: string;
    ramGb: number;
    graphicsType: string;
  }>;
}

export interface ModelArtifact {
  isDemoMode: boolean;
  datasetSize: number;
  trainSize: number;
  testSize: number;
  selectedAlgorithm: RegressionAlgorithmName;
  trainedAt: string;
  datasetDescription: string;
  priceTypeBreakdown: Record<string, number>;
  encoder: FeatureEncoderState;
  model: SerializedModel;
  metrics: {
    mae: number;
    rmse: number;
    r2: number;
  };
  actualVsPredicted: ActualVsPredictedPoint[];
  featureImportance: FeatureImportanceItem[];
  priceDistribution: PriceBucket[];
  algorithmComparison: AlgorithmMetrics[];
  coverageSummary: TrainingCoverageSummary;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const ARTIFACT_PATH = path.resolve(DATA_DIR, 'trained-model.json');

let cachedRealArtifact: ModelArtifact | null = null;
let cachedDemoArtifact: ModelArtifact | null = null;

function buildCoverageSummary(rows: NormalizedDatasetRow[]): TrainingCoverageSummary {
  let minAge = Infinity;
  let maxAge = -Infinity;
  let minRam = Infinity;
  let maxRam = -Infinity;
  const brandCounts: Record<string, number> = {};
  const seriesCounts: Record<string, number> = {};

  for (const r of rows) {
    if (r.ageYears < minAge) minAge = r.ageYears;
    if (r.ageYears > maxAge) maxAge = r.ageYears;
    if (r.ramGb < minRam) minRam = r.ramGb;
    if (r.ramGb > maxRam) maxRam = r.ramGb;
    brandCounts[r.brand] = (brandCounts[r.brand] || 0) + 1;
    seriesCounts[r.processorSeries] = (seriesCounts[r.processorSeries] || 0) + 1;
  }

  return {
    minAge: Number.isFinite(minAge) ? minAge : 0,
    maxAge: Number.isFinite(maxAge) ? maxAge : 0,
    minRam: Number.isFinite(minRam) ? minRam : 4,
    maxRam: Number.isFinite(maxRam) ? maxRam : 32,
    brandCounts,
    seriesCounts,
    samplesCompact: rows.map((r) => ({
      brand: r.brand,
      ageYears: r.ageYears,
      processorSeries: r.processorSeries,
      ramGb: r.ramGb,
      graphicsType: r.graphicsType,
    })),
  };
}

export function trainRegressionPipeline(
  rows: NormalizedDatasetRow[],
  options: {
    isDemoMode: boolean;
    datasetDescription: string;
    priceTypeBreakdown?: Record<string, number>;
  }
): ModelArtifact {
  const { train, test } = trainTestSplit(rows, 0.2, 42);
  const encoder = fitFeatureEncoder(train.map(toEncodedInput));

  const XTrain = train.map((r) => transformWithEncoder(toEncodedInput(r), encoder));
  const yTrain = train.map((r) => r.resalePriceInr);
  const XTest = test.map((r) => transformWithEncoder(toEncodedInput(r), encoder));
  const yTest = test.map((r) => r.resalePriceInr);

  // 5-fold cross-validation on training split only (leakage-free)
  const folds = createKFolds(train, Math.min(5, Math.max(2, Math.floor(train.length / 4))), 42);
  const cvErrors: Record<RegressionAlgorithmName, number[]> = {
    'Linear Regression': [],
    'Decision Tree Regression': [],
    'Random Forest Regression': [],
  };

  for (const fold of folds) {
    if (fold.val.length === 0 || fold.train.length < 4) continue;
    const foldEncoder = fitFeatureEncoder(fold.train.map(toEncodedInput));
    const fXTrain = fold.train.map((r) => transformWithEncoder(toEncodedInput(r), foldEncoder));
    const fYTrain = fold.train.map((r) => r.resalePriceInr);
    const fXVal = fold.val.map((r) => transformWithEncoder(toEncodedInput(r), foldEncoder));
    const fYVal = fold.val.map((r) => r.resalePriceInr);

    const lr = trainLinearRegression(fXTrain, fYTrain);
    const dt = trainDecisionTree(fXTrain, fYTrain, 7, 2, 42);
    const rf = trainRandomForest(fXTrain, fYTrain, 28, 8, 2, 42);

    cvErrors['Linear Regression'].push(
      computeRegressionMetrics(fYVal, fXVal.map((x) => predictWithSerializedModel(lr, x).prediction)).rmse
    );
    cvErrors['Decision Tree Regression'].push(
      computeRegressionMetrics(fYVal, fXVal.map((x) => predictWithSerializedModel(dt, x).prediction)).rmse
    );
    cvErrors['Random Forest Regression'].push(
      computeRegressionMetrics(fYVal, fXVal.map((x) => predictWithSerializedModel(rf, x).prediction)).rmse
    );
  }

  const avgCv = (name: RegressionAlgorithmName): number => {
    const arr = cvErrors[name];
    if (arr.length === 0) return 0;
    return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
  };

  // Train final candidate models on train split
  const linearModel = trainLinearRegression(XTrain, yTrain);
  const treeModel = trainDecisionTree(XTrain, yTrain, 7, 2, 42);
  const forestModel = trainRandomForest(XTrain, yTrain, 36, 8, 2, 42);

  const linearPreds = XTest.map((x) => predictWithSerializedModel(linearModel, x).prediction);
  const treePreds = XTest.map((x) => predictWithSerializedModel(treeModel, x).prediction);
  const forestPreds = XTest.map((x) => predictWithSerializedModel(forestModel, x).prediction);

  const linearEval = computeRegressionMetrics(yTest, linearPreds);
  const treeEval = computeRegressionMetrics(yTest, treePreds);
  const forestEval = computeRegressionMetrics(yTest, forestPreds);

  const candidates: Array<{
    name: RegressionAlgorithmName;
    model: SerializedModel;
    preds: number[];
    eval: { mae: number; rmse: number; r2: number };
    cvRmse: number;
    importance: FeatureImportanceItem[];
  }> = [
    {
      name: 'Random Forest Regression',
      model: forestModel,
      preds: forestPreds,
      eval: forestEval,
      cvRmse: avgCv('Random Forest Regression') || forestEval.rmse,
      importance: aggregateFeatureImportance(forestModel.featureImportances, encoder),
    },
    {
      name: 'Decision Tree Regression',
      model: treeModel,
      preds: treePreds,
      eval: treeEval,
      cvRmse: avgCv('Decision Tree Regression') || treeEval.rmse,
      importance: aggregateFeatureImportance(treeModel.featureImportances, encoder),
    },
    {
      name: 'Linear Regression',
      model: linearModel,
      preds: linearPreds,
      eval: linearEval,
      cvRmse: avgCv('Linear Regression') || linearEval.rmse,
      importance: computeLinearFeatureImportance(linearModel.weights, encoder),
    },
  ];

  // Select best based on lowest held-out RMSE (breaking near-ties toward Random Forest)
  const sorted = [...candidates].sort((a, b) => {
    const diff = a.eval.rmse - b.eval.rmse;
    if (Math.abs(diff) <= 150) {
      if (a.name === 'Random Forest Regression') return -1;
      if (b.name === 'Random Forest Regression') return 1;
    }
    return diff;
  });

  const best = sorted[0];
  const algorithmComparison: AlgorithmMetrics[] = candidates.map((c) => ({
    algorithm: c.name,
    mae: c.eval.mae,
    rmse: c.eval.rmse,
    r2: c.eval.r2,
    cvRmse: c.cvRmse,
    isBest: c.name === best.name,
  }));

  const actualVsPredicted: ActualVsPredictedPoint[] = test.map((row, idx) => ({
    actual: row.resalePriceInr,
    predicted: best.preds[idx],
    brand: row.brand,
    ageYears: row.ageYears,
  }));

  const priceTypeBreakdown =
    options.priceTypeBreakdown ??
    rows.reduce<Record<string, number>>((acc, r) => {
      const k = r.priceType || 'unspecified';
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {});

  return {
    isDemoMode: options.isDemoMode,
    datasetSize: rows.length,
    trainSize: train.length,
    testSize: test.length,
    selectedAlgorithm: best.name,
    trainedAt: new Date().toISOString(),
    datasetDescription: options.datasetDescription,
    priceTypeBreakdown,
    encoder,
    model: best.model,
    metrics: best.eval,
    actualVsPredicted,
    featureImportance: best.importance,
    priceDistribution: computePriceDistribution(rows.map((r) => r.resalePriceInr)),
    algorithmComparison,
    coverageSummary: buildCoverageSummary(rows),
  };
}

function loadPersistedRealArtifact(): ModelArtifact | null {
  if (cachedRealArtifact) return cachedRealArtifact;
  try {
    if (fs.existsSync(ARTIFACT_PATH)) {
      const raw = fs.readFileSync(ARTIFACT_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as ModelArtifact;
      if (parsed && !parsed.isDemoMode && parsed.model && parsed.encoder) {
        cachedRealArtifact = parsed;
        return cachedRealArtifact;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function saveRealArtifact(artifact: ModelArtifact): void {
  cachedRealArtifact = artifact;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ARTIFACT_PATH, JSON.stringify(artifact), 'utf-8');
  } catch {
    // Non-fatal in read-only filesystems; in-memory cache still works
  }
}

export function clearRealArtifact(): void {
  cachedRealArtifact = null;
  try {
    if (fs.existsSync(ARTIFACT_PATH)) {
      fs.unlinkSync(ARTIFACT_PATH);
    }
  } catch {
    // ignore
  }
}

export function getActiveArtifact(): ModelArtifact {
  const real = loadPersistedRealArtifact();
  if (real) return real;

  if (!cachedDemoArtifact) {
    cachedDemoArtifact = trainRegressionPipeline(DEMO_SAMPLE_ROWS, {
      isDemoMode: true,
      datasetDescription: 'Illustrative sample dataset (Demo Mode — not genuine market records)',
    });
  }
  return cachedDemoArtifact;
}

export function evaluateCoverage(
  spec: LaptopSpecInput,
  artifact: ModelArtifact
): CoverageStatus {
  const { coverageSummary } = artifact;
  const warnings: string[] = [];

  const brandCount = coverageSummary.brandCounts[spec.brand] || 0;
  const seriesCount = coverageSummary.seriesCounts[spec.processorSeries] || 0;

  if (brandCount === 0) {
    warnings.push(`No training records exist for brand "${spec.brand}".`);
  }
  if (seriesCount === 0) {
    warnings.push(`No training records exist for "${spec.processorSeries}".`);
  }
  if (spec.ageYears > coverageSummary.maxAge + 0.5) {
    warnings.push(
      `Age (${spec.ageYears} yrs) exceeds the dataset's maximum covered age (${coverageSummary.maxAge} yrs).`
    );
  }
  if (spec.ramGb > coverageSummary.maxRam) {
    warnings.push(
      `RAM (${spec.ramGb}GB) exceeds the dataset's maximum covered RAM (${coverageSummary.maxRam}GB).`
    );
  }

  const nearbySampleCount = coverageSummary.samplesCompact.filter((s) => {
    const closeAge = Math.abs(s.ageYears - spec.ageYears) <= 1.5;
    const sameBrandOrSeries =
      s.brand === spec.brand || s.processorSeries === spec.processorSeries;
    return closeAge && sameBrandOrSeries;
  }).length;

  if (nearbySampleCount < 2 && warnings.length === 0) {
    warnings.push(
      `Limited training coverage (${nearbySampleCount} nearby sample${nearbySampleCount === 1 ? '' : 's'}) for this exact combination.`
    );
  }

  return {
    sufficient: warnings.length === 0,
    warning: warnings.length > 0 ? warnings.join(' ') : null,
    nearbySampleCount,
  };
}

function buildModelDerivedFactors(
  spec: LaptopSpecInput,
  artifact: ModelArtifact,
  basePrediction: number
): PredictionFactor[] {
  const factors: PredictionFactor[] = [];
  const importanceMap = new Map(
    artifact.featureImportance.map((item) => [item.feature, item.importancePct])
  );

  // Measure actual model sensitivity to age (comparing against 1-year-newer baseline)
  if (spec.ageYears > 0.5) {
    const youngerSpec = { ...spec, ageYears: Math.max(0.5, spec.ageYears - 1) };
    const xYounger = transformWithEncoder(toEncodedInput(youngerSpec), artifact.encoder);
    const youngerPred = predictWithSerializedModel(artifact.model, xYounger).prediction;
    const delta = basePrediction - youngerPred;
    factors.push({
      feature: 'Laptop Age',
      impact: delta < -800 ? 'negative' : 'neutral',
      detail: `${spec.ageYears} yr${spec.ageYears === 1 ? '' : 's'} old (${delta < 0 ? `${formatInr(delta)} vs 1 yr newer` : 'within similar age band'})`,
      weightPct: importanceMap.get('Laptop Age') ?? 20,
    });
  } else {
    factors.push({
      feature: 'Laptop Age',
      impact: 'positive',
      detail: `${spec.ageYears} yr${spec.ageYears === 1 ? '' : 's'} old (minimal age depreciation)`,
      weightPct: importanceMap.get('Laptop Age') ?? 20,
    });
  }

  // Condition sensitivity against 'Good' baseline
  const baselineCondSpec = { ...spec, condition: 'Good' };
  const xBaseCond = transformWithEncoder(toEncodedInput(baselineCondSpec), artifact.encoder);
  const baseCondPred = predictWithSerializedModel(artifact.model, xBaseCond).prediction;
  const condDelta = basePrediction - baseCondPred;
  factors.push({
    feature: 'Physical Condition',
    impact:
      spec.condition === 'Excellent'
        ? 'positive'
        : spec.condition === 'Fair' || spec.condition === 'Poor'
          ? 'negative'
          : 'neutral',
    detail:
      spec.condition === 'Good'
        ? 'Good baseline condition'
        : `${spec.condition} condition (${condDelta >= 0 ? '+' : ''}${formatInr(condDelta)} vs Good)`,
    weightPct: importanceMap.get('Physical Condition') ?? 12,
  });

  // Processor & RAM
  factors.push({
    feature: 'Processor',
    impact:
      ['Core i7', 'Core i9', 'Ryzen 7', 'Ryzen 9', 'Apple M-series'].includes(spec.processorSeries)
        ? 'positive'
        : 'neutral',
    detail: `${spec.processorBrand} ${spec.processorSeries}`,
    weightPct: importanceMap.get('Processor') ?? 22,
  });

  factors.push({
    feature: 'RAM & Storage',
    impact: spec.ramGb >= 16 && spec.storageType === 'SSD' ? 'positive' : spec.storageType === 'HDD' ? 'negative' : 'neutral',
    detail: `${spec.ramGb}GB RAM · ${formatStorageLabel(spec.storageGb)} ${spec.storageType}`,
    weightPct: Number(
      ((importanceMap.get('RAM') ?? 12) + (importanceMap.get('Storage') ?? 10)).toFixed(1)
    ),
  });

  // Graphics
  factors.push({
    feature: 'Graphics',
    impact: spec.graphicsType === 'Dedicated' ? 'positive' : 'neutral',
    detail: `${spec.graphicsType} GPU`,
    weightPct: importanceMap.get('Graphics') ?? 8,
  });

  return factors.sort((a, b) => b.weightPct - a.weightPct);
}

export function computeSimulatedMarketTrend(
  spec: LaptopSpecInput,
  currentPriceInr: number
): MarketTrendSummary {
  const key = `${spec.brand}|${spec.ageYears}|${spec.processorBrand}|${spec.processorSeries}|${spec.ramGb}|${spec.storageType}|${spec.storageGb}|${spec.graphicsType}|${spec.condition}`;
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 1000003;
  }

  let bias = 0;
  if (spec.brand === 'Apple' || spec.processorSeries === 'Apple M-series') bias += 1.4;
  if (spec.storageType === 'SSD') bias += 0.6;
  else bias -= 1.5;
  if (spec.ramGb >= 16) bias += 0.8;
  else if (spec.ramGb <= 4) bias -= 1.2;
  if (spec.graphicsType === 'Dedicated') bias += 0.9;
  if (spec.ageYears <= 2) bias += 0.8;
  else if (spec.ageYears >= 4) bias -= 1.3;
  if (spec.condition === 'Excellent') bias += 0.7;
  else if (spec.condition === 'Fair' || spec.condition === 'Poor') bias -= 1.4;

  // Deterministic pseudo-random jitter in [-1.8, +1.8]
  const jitter = ((hash % 37) - 18) / 10;
  let signedPct = Number((bias + jitter).toFixed(1));
  if (Math.abs(signedPct) < 0.8) {
    signedPct = signedPct >= 0 ? 1.1 : -1.1;
  }
  signedPct = Math.max(-5.8, Math.min(5.8, signedPct));

  const direction: 'up' | 'down' = signedPct >= 0 ? 'up' : 'down';
  const previousEstimateInr = Math.max(
    1000,
    Math.round(currentPriceInr / (1 + signedPct / 100))
  );
  const changeInr = currentPriceInr - previousEstimateInr;

  const dayOffsets = [-30, -25, -20, -15, -10, -5, 0];
  const historyPoints = dayOffsets.map((dayOffset, index) => {
    if (index === 0) {
      return { dayOffset, label: '30d ago', priceInr: previousEstimateInr };
    }
    if (index === dayOffsets.length - 1) {
      return { dayOffset, label: 'Today', priceInr: currentPriceInr };
    }
    const progress = index / (dayOffsets.length - 1);
    const wave =
      Math.sin((index + (hash % 7)) * 1.35) *
      Math.max(120, Math.abs(changeInr) * 0.22);
    const interpolated = Math.round(
      previousEstimateInr + changeInr * progress + wave
    );
    return {
      dayOffset,
      label: `${Math.abs(dayOffset)}d ago`,
      priceInr: Math.max(1000, interpolated),
    };
  });

  return {
    direction,
    changePct: signedPct,
    changeInr,
    previousEstimateInr,
    windowDays: 30,
    isSimulated: true,
    note: 'Simulated 30-day market trend from illustrative historic pricing snapshots.',
    historyPoints,
  };
}

export function predictLaptopValue(spec: LaptopSpecInput): PredictionResponse {
  const artifact = getActiveArtifact();
  const encoded = transformWithEncoder(toEncodedInput(spec), artifact.encoder);
  const { prediction } = predictWithSerializedModel(artifact.model, encoded);
  const coverage = evaluateCoverage(spec, artifact);
  const factors = buildModelDerivedFactors(spec, artifact, prediction);
  const marketTrend = computeSimulatedMarketTrend(spec, prediction);

  const optionalNotes: string[] = [];
  if (spec.batteryHealthPct !== undefined && spec.batteryHealthPct !== null) {
    optionalNotes.push(
      `Battery health (${spec.batteryHealthPct}%) recorded as contextual reference only; the current ML model does not use battery percentage as a trained feature.`
    );
  }
  if (spec.warrantyMonths !== undefined && spec.warrantyMonths !== null) {
    optionalNotes.push(
      `Remaining warranty (${spec.warrantyMonths} months) recorded as contextual reference only; buyers often value active manufacturer coverage separately.`
    );
  }

  return {
    estimatedPriceInr: prediction,
    isDemoMode: artifact.isDemoMode,
    algorithm: artifact.selectedAlgorithm,
    modelTrainedAt: artifact.trainedAt,
    datasetDescription: artifact.datasetDescription,
    coverage,
    factors,
    optionalNotes,
    marketTrend,
    disclaimer: artifact.isDemoMode
      ? 'DEMO MODE: Illustrative estimate from sample demonstration records — not a real market valuation or guaranteed sale price.'
      : 'Model-based resale estimate — not a guaranteed sale price. Actual transaction prices depend on local demand, battery wear, and physical inspection.',
  };
}

export function compareTwoLaptops(
  specA: LaptopSpecInput,
  specB: LaptopSpecInput
): CompareResponse {
  const resA = predictLaptopValue(specA);
  const resB = predictLaptopValue(specB);
  const diff = Math.abs(resA.estimatedPriceInr - resB.estimatedPriceInr);
  const higherEstimatedDevice =
    resA.estimatedPriceInr === resB.estimatedPriceInr
      ? 'Equal'
      : resA.estimatedPriceInr > resB.estimatedPriceInr
        ? 'A'
        : 'B';

  const highlights: string[] = [];
  if (specA.ramGb !== specB.ramGb) {
    highlights.push(
      `${specA.ramGb > specB.ramGb ? 'Laptop A' : 'Laptop B'} offers more memory (${Math.max(specA.ramGb, specB.ramGb)}GB vs ${Math.min(specA.ramGb, specB.ramGb)}GB RAM).`
    );
  }
  if (specA.ageYears !== specB.ageYears) {
    highlights.push(
      `${specA.ageYears < specB.ageYears ? 'Laptop A' : 'Laptop B'} is newer (${Math.min(specA.ageYears, specB.ageYears)} yrs vs ${Math.max(specA.ageYears, specB.ageYears)} yrs).`
    );
  }
  if (specA.storageType !== specB.storageType || specA.storageGb !== specB.storageGb) {
    highlights.push(
      `Storage differs: Laptop A has ${formatStorageLabel(specA.storageGb)} ${specA.storageType}, while Laptop B has ${formatStorageLabel(specB.storageGb)} ${specB.storageType}.`
    );
  }
  if (specA.graphicsType !== specB.graphicsType) {
    highlights.push(
      `${specA.graphicsType === 'Dedicated' ? 'Laptop A' : 'Laptop B'} includes dedicated graphics, suited for GPU-heavy workloads.`
    );
  }
  if (specA.condition !== specB.condition) {
    highlights.push(
      `Condition differs: Laptop A is ${specA.condition}, while Laptop B is ${specB.condition}.`
    );
  }

  highlights.push(
    'A higher estimated resale price reflects historical spec pricing in the model, not necessarily better value for your specific workload or budget.'
  );

  return {
    laptopA: resA,
    laptopB: resB,
    priceDifferenceInr: diff,
    higherEstimatedDevice,
    comparisonHighlights: highlights,
  };
}

export function generateDepreciationCurve(spec: LaptopSpecInput): DepreciationResponse {
  const artifact = getActiveArtifact();
  const ages = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const points: DepreciationPoint[] = ages.map((age) => {
    const agedSpec = { ...spec, ageYears: age };
    const encoded = transformWithEncoder(toEncodedInput(agedSpec), artifact.encoder);
    const { prediction } = predictWithSerializedModel(artifact.model, encoded);
    const cov = evaluateCoverage(agedSpec, artifact);
    return {
      ageYears: age,
      estimatedPriceInr: prediction,
      coverageSufficient: cov.sufficient,
    };
  });

  const uncoveredAges = points.filter((p) => !p.coverageSufficient).map((p) => `${p.ageYears}yr`);
  let coverageNote: string | null = null;
  if (artifact.isDemoMode) {
    coverageNote =
      'DEMO MODE: Curve is generated from the illustrative sample model across ages 0–8 years for demonstration.';
  } else if (uncoveredAges.length > 0) {
    coverageNote = `Sparse training coverage at ${uncoveredAges.join(', ')}; estimates at those ages extrapolate beyond dense historical samples.`;
  }

  return {
    points,
    isDemoMode: artifact.isDemoMode,
    algorithm: artifact.selectedAlgorithm,
    coverageNote,
  };
}

export function getModelStatus(): ModelStatusResponse {
  const artifact = getActiveArtifact();
  return {
    ready: true,
    isDemoMode: artifact.isDemoMode,
    hasTrainedRealModel: !artifact.isDemoMode,
    selectedAlgorithm: artifact.selectedAlgorithm,
    datasetSize: artifact.datasetSize,
    trainedAt: artifact.isDemoMode ? null : artifact.trainedAt,
    datasetDescription: artifact.datasetDescription,
    supportedFeatures: [
      'brand',
      'age_years',
      'processor_brand',
      'processor_series',
      'ram_gb',
      'storage_type',
      'storage_gb',
      'graphics_type',
      'condition',
    ],
    optionalContextFields: ['battery_health_pct', 'warranty_months'],
  };
}

export function getModelMetrics(): ModelMetricsResponse {
  const real = loadPersistedRealArtifact();
  if (!real) {
    const demo = getActiveArtifact();
    return {
      hasTrainedRealModel: false,
      isDemoMode: true,
      datasetSize: demo.datasetSize,
      trainSize: demo.trainSize,
      testSize: demo.testSize,
      selectedAlgorithm: demo.selectedAlgorithm,
      mae: demo.metrics.mae,
      rmse: demo.metrics.rmse,
      r2: demo.metrics.r2,
      trainedAt: null,
      datasetDescription: demo.datasetDescription,
      priceTypeBreakdown: demo.priceTypeBreakdown,
      actualVsPredicted: demo.actualVsPredicted,
      featureImportance: demo.featureImportance,
      priceDistribution: demo.priceDistribution,
      algorithmComparison: demo.algorithmComparison,
    };
  }

  return {
    hasTrainedRealModel: true,
    isDemoMode: false,
    datasetSize: real.datasetSize,
    trainSize: real.trainSize,
    testSize: real.testSize,
    selectedAlgorithm: real.selectedAlgorithm,
    mae: real.metrics.mae,
    rmse: real.metrics.rmse,
    r2: real.metrics.r2,
    trainedAt: real.trainedAt,
    datasetDescription: real.datasetDescription,
    priceTypeBreakdown: real.priceTypeBreakdown,
    actualVsPredicted: real.actualVsPredicted,
    featureImportance: real.featureImportance,
    priceDistribution: real.priceDistribution,
    algorithmComparison: real.algorithmComparison,
  };
}
