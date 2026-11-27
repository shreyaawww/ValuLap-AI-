export const LAPTOP_BRANDS = [
  'HP',
  'Dell',
  'Lenovo',
  'Acer',
  'ASUS',
  'Apple',
  'MSI',
  'Samsung',
  'Other',
] as const;

export const PROCESSOR_BRANDS = ['Intel', 'AMD', 'Apple', 'Other'] as const;

export const PROCESSOR_SERIES = [
  'Core i3',
  'Core i5',
  'Core i7',
  'Core i9',
  'Ryzen 3',
  'Ryzen 5',
  'Ryzen 7',
  'Ryzen 9',
  'Apple M-series',
  'Other',
] as const;

export const RAM_OPTIONS = [4, 8, 16, 32, 64] as const;

export const STORAGE_TYPES = ['HDD', 'SSD'] as const;

export const STORAGE_CAPACITIES = [
  { label: '128GB', gb: 128 },
  { label: '256GB', gb: 256 },
  { label: '512GB', gb: 512 },
  { label: '1TB', gb: 1024 },
  { label: '2TB', gb: 2048 },
] as const;

export const GRAPHICS_TYPES = ['Integrated', 'Dedicated'] as const;

export const CONDITIONS = ['Excellent', 'Good', 'Fair', 'Poor'] as const;

export type LaptopBrand = (typeof LAPTOP_BRANDS)[number];
export type ProcessorBrand = (typeof PROCESSOR_BRANDS)[number];
export type ProcessorSeries = (typeof PROCESSOR_SERIES)[number];
export type StorageType = (typeof STORAGE_TYPES)[number];
export type GraphicsType = (typeof GRAPHICS_TYPES)[number];
export type LaptopCondition = (typeof CONDITIONS)[number];

export interface LaptopSpecInput {
  brand: string;
  ageYears: number;
  processorBrand: string;
  processorSeries: string;
  ramGb: number;
  storageType: string;
  storageGb: number;
  graphicsType: string;
  condition: string;
  // Optional contextual notes (not silently fed as fabricated model inputs unless supported by dataset)
  batteryHealthPct?: number | null;
  warrantyMonths?: number | null;
}

export interface ValidationErrors {
  [field: string]: string;
}

export interface PredictionFactor {
  feature: string;
  impact: 'positive' | 'negative' | 'neutral';
  detail: string;
  weightPct: number;
}

export interface CoverageStatus {
  sufficient: boolean;
  warning: string | null;
  nearbySampleCount: number;
}

export interface MarketTrendPoint {
  dayOffset: number;
  label: string;
  priceInr: number;
}

export interface MarketTrendSummary {
  direction: 'up' | 'down';
  changePct: number;
  changeInr: number;
  previousEstimateInr: number;
  windowDays: 30;
  isSimulated: true;
  note: string;
  historyPoints: MarketTrendPoint[];
}

export interface PredictionResponse {
  estimatedPriceInr: number;
  isDemoMode: boolean;
  algorithm: RegressionAlgorithmName;
  modelTrainedAt: string | null;
  datasetDescription: string;
  coverage: CoverageStatus;
  factors: PredictionFactor[];
  optionalNotes: string[];
  disclaimer: string;
  marketTrend: MarketTrendSummary;
}

export interface CompareResponse {
  laptopA: PredictionResponse;
  laptopB: PredictionResponse;
  priceDifferenceInr: number;
  higherEstimatedDevice: 'A' | 'B' | 'Equal';
  comparisonHighlights: string[];
}

export interface DepreciationPoint {
  ageYears: number;
  estimatedPriceInr: number;
  coverageSufficient: boolean;
}

export interface DepreciationResponse {
  points: DepreciationPoint[];
  isDemoMode: boolean;
  algorithm: RegressionAlgorithmName;
  coverageNote: string | null;
}

export type RegressionAlgorithmName =
  | 'Random Forest Regression'
  | 'Decision Tree Regression'
  | 'Linear Regression';

export interface AlgorithmMetrics {
  algorithm: RegressionAlgorithmName;
  mae: number;
  rmse: number;
  r2: number;
  cvRmse: number;
  isBest: boolean;
}

export interface ActualVsPredictedPoint {
  actual: number;
  predicted: number;
  brand: string;
  ageYears: number;
}

export interface FeatureImportanceItem {
  feature: string;
  importancePct: number;
}

export interface PriceBucket {
  range: string;
  count: number;
}

export interface ModelMetricsResponse {
  hasTrainedRealModel: boolean;
  isDemoMode: boolean;
  datasetSize: number;
  trainSize: number;
  testSize: number;
  selectedAlgorithm: RegressionAlgorithmName | null;
  mae: number | null;
  rmse: number | null;
  r2: number | null;
  trainedAt: string | null;
  datasetDescription: string;
  priceTypeBreakdown: Record<string, number>;
  actualVsPredicted: ActualVsPredictedPoint[];
  featureImportance: FeatureImportanceItem[];
  priceDistribution: PriceBucket[];
  algorithmComparison: AlgorithmMetrics[];
}

export interface ModelStatusResponse {
  ready: boolean;
  isDemoMode: boolean;
  hasTrainedRealModel: boolean;
  selectedAlgorithm: RegressionAlgorithmName;
  datasetSize: number;
  trainedAt: string | null;
  datasetDescription: string;
  supportedFeatures: string[];
  optionalContextFields: string[];
}

export const REQUIRED_DATASET_COLUMNS = [
  'brand',
  'age_years',
  'processor_brand',
  'processor_series',
  'ram_gb',
  'storage_type',
  'storage_gb',
  'graphics_type',
  'condition',
  'resale_price_inr',
] as const;

export const OPTIONAL_DATASET_COLUMNS = [
  'battery_health_pct',
  'warranty_months',
  'region',
  'price_type',
  'source',
  'observed_at',
] as const;

export type RequiredDatasetColumn = (typeof REQUIRED_DATASET_COLUMNS)[number];

export interface ColumnMapping {
  [requiredOrOptionalField: string]: string;
}

export interface DatasetValidationReport {
  valid: boolean;
  totalRows: number;
  validRows: number;
  droppedRows: number;
  duplicateCount: number;
  headers: string[];
  suggestedMapping: ColumnMapping;
  missingRequiredMappings: string[];
  missingValuesByColumn: Record<string, number>;
  priceTypeWarnings: string[];
  errors: string[];
  previewRows: Record<string, string | number | null>[];
}

export interface SavedPrediction {
  id: string;
  createdAt: string;
  specs: LaptopSpecInput;
  estimatedPriceInr: number;
  isDemoMode: boolean;
  algorithm: string;
  coverageWarning: string | null;
}

export interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  source?: 'gemini' | 'fallback';
}
