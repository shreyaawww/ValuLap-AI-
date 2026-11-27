import {
  CONDITIONS,
  GRAPHICS_TYPES,
  LAPTOP_BRANDS,
  LaptopSpecInput,
  PROCESSOR_BRANDS,
  PROCESSOR_SERIES,
} from '../../shared/types';
import { NormalizedDatasetRow } from './csv';

export interface FeatureEncoderState {
  featureNames: string[];
  featureGroups: string[];
  numericMeans: number[];
  numericStds: number[];
  knownBrands: string[];
  knownSeries: string[];
}

const PROCESSOR_TIER_MAP: Record<string, number> = {
  'Core i3': 1.0,
  'Ryzen 3': 1.1,
  'Core i5': 2.0,
  'Ryzen 5': 2.1,
  'Core i7': 3.0,
  'Ryzen 7': 3.1,
  'Core i9': 4.0,
  'Ryzen 9': 4.1,
  'Apple M-series': 3.6,
  Other: 1.5,
};

const CONDITION_SCORE_MAP: Record<string, number> = {
  Poor: 1,
  Fair: 2,
  Good: 3,
  Excellent: 4,
};

const BRAND_TIER_MAP: Record<string, number> = {
  Apple: 1.45,
  MSI: 1.15,
  Dell: 1.1,
  ASUS: 1.05,
  Lenovo: 1.04,
  HP: 1.02,
  Samsung: 1.08,
  Acer: 0.95,
  Other: 0.9,
};

export interface EncodedInput {
  brand: string;
  ageYears: number;
  processorBrand: string;
  processorSeries: string;
  ramGb: number;
  storageType: string;
  storageGb: number;
  graphicsType: string;
  condition: string;
}

export function toEncodedInput(row: NormalizedDatasetRow | LaptopSpecInput): EncodedInput {
  return {
    brand: row.brand,
    ageYears: row.ageYears,
    processorBrand: row.processorBrand,
    processorSeries: row.processorSeries,
    ramGb: row.ramGb,
    storageType: row.storageType,
    storageGb: row.storageGb,
    graphicsType: row.graphicsType,
    condition: row.condition,
  };
}

function buildRawVector(
  item: EncodedInput,
  knownBrands: string[],
  knownSeries: string[]
): number[] {
  const procTier = PROCESSOR_TIER_MAP[item.processorSeries] ?? 1.5;
  const condScore = CONDITION_SCORE_MAP[item.condition] ?? 3;
  const brandTier = BRAND_TIER_MAP[item.brand] ?? 1.0;
  const isSsd = item.storageType === 'SSD' ? 1 : 0;
  const isDedicated = item.graphicsType === 'Dedicated' ? 1 : 0;

  const baseNumeric = [
    item.ageYears,
    Math.log2(Math.max(4, item.ramGb)),
    Math.log2(Math.max(64, item.storageGb)),
    isSsd,
    isDedicated,
    condScore,
    procTier,
    brandTier,
  ];

  const brandOneHot = knownBrands.map((b) => (item.brand === b ? 1 : 0));
  const procBrandOneHot = PROCESSOR_BRANDS.map((pb) => (item.processorBrand === pb ? 1 : 0));
  const seriesOneHot = knownSeries.map((s) => (item.processorSeries === s ? 1 : 0));

  return [...baseNumeric, ...brandOneHot, ...procBrandOneHot, ...seriesOneHot];
}

export function fitFeatureEncoder(trainRows: EncodedInput[]): FeatureEncoderState {
  const knownBrands = [...LAPTOP_BRANDS];
  const knownSeries = [...PROCESSOR_SERIES];

  const featureNames = [
    'age_years',
    'log2_ram_gb',
    'log2_storage_gb',
    'is_ssd',
    'has_dedicated_gpu',
    'condition_score',
    'processor_tier',
    'brand_tier',
    ...knownBrands.map((b) => `brand_${b}`),
    ...PROCESSOR_BRANDS.map((pb) => `proc_brand_${pb}`),
    ...knownSeries.map((s) => `proc_series_${s}`),
  ];

  const featureGroups = [
    'Laptop Age',
    'RAM',
    'Storage',
    'Storage',
    'Graphics',
    'Physical Condition',
    'Processor',
    'Brand',
    ...knownBrands.map(() => 'Brand'),
    ...PROCESSOR_BRANDS.map(() => 'Processor'),
    ...knownSeries.map(() => 'Processor'),
  ];

  const rawMatrix = trainRows.map((r) => buildRawVector(r, knownBrands, knownSeries));
  const n = rawMatrix.length;
  const d = featureNames.length;
  const means = new Array(d).fill(0);
  const stds = new Array(d).fill(1);

  for (let j = 0; j < d; j++) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += rawMatrix[i][j];
    means[j] = n > 0 ? sum / n : 0;

    let sq = 0;
    for (let i = 0; i < n; i++) {
      const diff = rawMatrix[i][j] - means[j];
      sq += diff * diff;
    }
    const variance = n > 1 ? sq / n : 1;
    stds[j] = variance > 1e-8 ? Math.sqrt(variance) : 1;
  }

  return {
    featureNames,
    featureGroups,
    numericMeans: means,
    numericStds: stds,
    knownBrands,
    knownSeries,
  };
}

export function transformWithEncoder(
  item: EncodedInput,
  encoder: FeatureEncoderState
): number[] {
  const raw = buildRawVector(item, encoder.knownBrands, encoder.knownSeries);
  return raw.map((val, idx) => (val - encoder.numericMeans[idx]) / encoder.numericStds[idx]);
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function trainTestSplit<T>(
  rows: T[],
  testRatio = 0.2,
  seed = 42
): { train: T[]; test: T[] } {
  const rng = createSeededRng(seed);
  const copy = [...rows];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const testCount = Math.max(3, Math.round(copy.length * testRatio));
  const clampedTest = Math.min(testCount, Math.max(1, copy.length - 5));
  return {
    train: copy.slice(0, copy.length - clampedTest),
    test: copy.slice(copy.length - clampedTest),
  };
}

export function createKFolds<T>(rows: T[], k = 5, seed = 42): Array<{ train: T[]; val: T[] }> {
  const rng = createSeededRng(seed + 17);
  const copy = [...rows];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const folds: T[][] = Array.from({ length: k }, () => []);
  copy.forEach((item, idx) => {
    folds[idx % k].push(item);
  });

  return folds.map((val, idx) => ({
    val,
    train: folds.filter((_, fIdx) => fIdx !== idx).flat(),
  }));
}

export function checkConditionScale(condition: string): number {
  return CONDITIONS.indexOf(condition as (typeof CONDITIONS)[number]);
}

export function checkGraphicsFlag(graphics: string): number {
  return GRAPHICS_TYPES.indexOf(graphics as (typeof GRAPHICS_TYPES)[number]);
}
