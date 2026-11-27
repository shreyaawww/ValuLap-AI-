import {
  ColumnMapping,
  CONDITIONS,
  DatasetValidationReport,
  GRAPHICS_TYPES,
  LAPTOP_BRANDS,
  OPTIONAL_DATASET_COLUMNS,
  PROCESSOR_BRANDS,
  PROCESSOR_SERIES,
  REQUIRED_DATASET_COLUMNS,
  STORAGE_TYPES,
} from '../../shared/types';

export interface NormalizedDatasetRow {
  brand: string;
  ageYears: number;
  processorBrand: string;
  processorSeries: string;
  ramGb: number;
  storageType: string;
  storageGb: number;
  graphicsType: string;
  condition: string;
  resalePriceInr: number;
  batteryHealthPct?: number | null;
  warrantyMonths?: number | null;
  region?: string | null;
  priceType?: string | null;
  source?: string | null;
  observedAt?: string | null;
}

export function parseCsv(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}

const COLUMN_ALIASES: Record<string, string[]> = {
  brand: ['brand', 'laptop_brand', 'manufacturer', 'make'],
  age_years: ['age_years', 'age', 'laptop_age', 'years_old', 'age_yrs'],
  processor_brand: ['processor_brand', 'cpu_brand', 'processor_category'],
  processor_series: ['processor_series', 'cpu_series', 'processor', 'cpu', 'processor_model'],
  ram_gb: ['ram_gb', 'ram', 'memory_gb', 'memory'],
  storage_type: ['storage_type', 'disk_type', 'drive_type'],
  storage_gb: ['storage_gb', 'storage', 'ssd_gb', 'disk_gb', 'storage_capacity'],
  graphics_type: ['graphics_type', 'gpu_type', 'graphics', 'gpu'],
  condition: ['condition', 'physical_condition', 'grade'],
  resale_price_inr: ['resale_price_inr', 'price_inr', 'resale_price', 'price', 'selling_price'],
  battery_health_pct: ['battery_health_pct', 'battery_health', 'battery'],
  warranty_months: ['warranty_months', 'warranty', 'remaining_warranty'],
  region: ['region', 'city', 'location'],
  price_type: ['price_type', 'listing_type'],
  source: ['source', 'dataset_source'],
  observed_at: ['observed_at', 'date', 'listed_at'],
};

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export function suggestColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const normalizedHeaders = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));

  for (const field of [...REQUIRED_DATASET_COLUMNS, ...OPTIONAL_DATASET_COLUMNS]) {
    const aliases = COLUMN_ALIASES[field] || [field];
    const match =
      normalizedHeaders.find((h) => h.norm === field) ||
      normalizedHeaders.find((h) => aliases.includes(h.norm));
    if (match) {
      mapping[field] = match.raw;
    }
  }
  return mapping;
}

function matchEnum(value: string, allowed: readonly string[], fallback: string): string {
  const lower = value.trim().toLowerCase();
  const found = allowed.find((item) => item.toLowerCase() === lower);
  if (found) return found;

  // Helpful fuzzy normalization for common CSV variations
  if (allowed === PROCESSOR_SERIES) {
    if (lower.includes('i3')) return 'Core i3';
    if (lower.includes('i5')) return 'Core i5';
    if (lower.includes('i7')) return 'Core i7';
    if (lower.includes('i9')) return 'Core i9';
    if (lower.includes('ryzen 3') || lower.includes('r3')) return 'Ryzen 3';
    if (lower.includes('ryzen 5') || lower.includes('r5')) return 'Ryzen 5';
    if (lower.includes('ryzen 7') || lower.includes('r7')) return 'Ryzen 7';
    if (lower.includes('ryzen 9') || lower.includes('r9')) return 'Ryzen 9';
    if (lower.includes('m1') || lower.includes('m2') || lower.includes('m3') || lower.includes('m4') || lower.includes('apple')) {
      return 'Apple M-series';
    }
  }
  if (allowed === GRAPHICS_TYPES) {
    if (lower.includes('ded') || lower.includes('nvidia') || lower.includes('rtx') || lower.includes('gtx') || lower.includes('radeon rx')) {
      return 'Dedicated';
    }
    if (lower.includes('int') || lower.includes('uhd') || lower.includes('iris') || lower.includes('uma')) {
      return 'Integrated';
    }
  }
  if (allowed === STORAGE_TYPES) {
    if (lower.includes('nvme') || lower.includes('ssd')) return 'SSD';
    if (lower.includes('hdd') || lower.includes('hard')) return 'HDD';
  }
  if (allowed === CONDITIONS) {
    if (lower.includes('mint') || lower.includes('like new') || lower.includes('exc')) return 'Excellent';
    if (lower.includes('good') || lower.includes('very good')) return 'Good';
    if (lower.includes('fair') || lower.includes('avg') || lower.includes('average')) return 'Fair';
    if (lower.includes('poor') || lower.includes('damaged')) return 'Poor';
  }
  if (allowed === LAPTOP_BRANDS) {
    if (lower === 'asus') return 'ASUS';
    if (lower === 'hp') return 'HP';
    if (lower === 'msi') return 'MSI';
  }
  if (allowed === PROCESSOR_BRANDS) {
    if (lower.includes('intel')) return 'Intel';
    if (lower.includes('amd')) return 'AMD';
    if (lower.includes('apple')) return 'Apple';
  }
  return fallback;
}

function parseNumberField(raw: string): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, '').replace(/(gb|yrs?|years?|months?|%)$/i, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseStorageGb(raw: string): number | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.includes('tb')) {
    const val = parseFloat(trimmed.replace(/[^0-9.]/g, ''));
    return Number.isFinite(val) ? Math.round(val * 1024) : null;
  }
  return parseNumberField(trimmed);
}

export function validateAndNormalizeDataset(
  csvText: string,
  customMapping?: ColumnMapping
): {
  report: DatasetValidationReport;
  rows: NormalizedDatasetRow[];
  priceTypeBreakdown: Record<string, number>;
} {
  const parsed = parseCsv(csvText);
  if (parsed.length < 2) {
    return {
      report: {
        valid: false,
        totalRows: 0,
        validRows: 0,
        droppedRows: 0,
        duplicateCount: 0,
        headers: parsed[0] || [],
        suggestedMapping: {},
        missingRequiredMappings: [...REQUIRED_DATASET_COLUMNS],
        missingValuesByColumn: {},
        priceTypeWarnings: [],
        errors: ['CSV must include a header row and at least one data row.'],
        previewRows: [],
      },
      rows: [],
      priceTypeBreakdown: {},
    };
  }

  const headers = parsed[0];
  const dataRows = parsed.slice(1);
  const suggestedMapping = suggestColumnMapping(headers);
  const activeMapping: ColumnMapping = { ...suggestedMapping, ...(customMapping || {}) };

  const headerIndex: Record<string, number> = {};
  headers.forEach((h, idx) => {
    headerIndex[h] = idx;
  });

  const missingRequiredMappings = REQUIRED_DATASET_COLUMNS.filter(
    (col) => !activeMapping[col] || headerIndex[activeMapping[col]] === undefined
  );

  const missingValuesByColumn: Record<string, number> = {};
  for (const col of REQUIRED_DATASET_COLUMNS) {
    missingValuesByColumn[col] = 0;
  }

  const previewRows = dataRows.slice(0, 8).map((row) => {
    const obj: Record<string, string | number | null> = {};
    headers.forEach((h, i) => {
      obj[h] = row[i] ?? null;
    });
    return obj;
  });

  if (missingRequiredMappings.length > 0) {
    return {
      report: {
        valid: false,
        totalRows: dataRows.length,
        validRows: 0,
        droppedRows: dataRows.length,
        duplicateCount: 0,
        headers,
        suggestedMapping,
        missingRequiredMappings,
        missingValuesByColumn,
        priceTypeWarnings: [],
        errors: [
          `Missing required column mappings: ${missingRequiredMappings.join(', ')}.`,
        ],
        previewRows,
      },
      rows: [],
      priceTypeBreakdown: {},
    };
  }

  const getCell = (row: string[], field: string): string => {
    const mappedHeader = activeMapping[field];
    if (!mappedHeader) return '';
    const idx = headerIndex[mappedHeader];
    return idx !== undefined ? (row[idx] ?? '').trim() : '';
  };

  const validRows: NormalizedDatasetRow[] = [];
  const seenSignatures = new Set<string>();
  let duplicateCount = 0;
  let droppedRows = 0;
  let retailExcludedCount = 0;
  const priceTypeBreakdown: Record<string, number> = {};

  for (const row of dataRows) {
    const rawBrand = getCell(row, 'brand');
    const rawAge = getCell(row, 'age_years');
    const rawProcBrand = getCell(row, 'processor_brand');
    const rawProcSeries = getCell(row, 'processor_series');
    const rawRam = getCell(row, 'ram_gb');
    const rawStorageType = getCell(row, 'storage_type');
    const rawStorageGb = getCell(row, 'storage_gb');
    const rawGraphics = getCell(row, 'graphics_type');
    const rawCondition = getCell(row, 'condition');
    const rawPrice = getCell(row, 'resale_price_inr');
    const rawPriceType = getCell(row, 'price_type');

    if (!rawBrand) missingValuesByColumn.brand++;
    if (!rawAge) missingValuesByColumn.age_years++;
    if (!rawProcBrand) missingValuesByColumn.processor_brand++;
    if (!rawProcSeries) missingValuesByColumn.processor_series++;
    if (!rawRam) missingValuesByColumn.ram_gb++;
    if (!rawStorageType) missingValuesByColumn.storage_type++;
    if (!rawStorageGb) missingValuesByColumn.storage_gb++;
    if (!rawGraphics) missingValuesByColumn.graphics_type++;
    if (!rawCondition) missingValuesByColumn.condition++;
    if (!rawPrice) missingValuesByColumn.resale_price_inr++;

    // Data integrity rule: never mix new-laptop retail prices with used resale prices
    const normalizedPriceType = rawPriceType ? rawPriceType.toLowerCase() : 'unspecified';
    if (
      normalizedPriceType === 'new' ||
      normalizedPriceType === 'retail' ||
      normalizedPriceType === 'mrp'
    ) {
      retailExcludedCount++;
      droppedRows++;
      continue;
    }

    // Never silently invent missing target resale prices or invalid core specs
    const ageYears = parseNumberField(rawAge);
    const ramGb = parseNumberField(rawRam);
    const storageGb = parseStorageGb(rawStorageGb);
    const resalePriceInr = parseNumberField(rawPrice);

    if (
      !rawBrand ||
      !rawProcBrand ||
      !rawProcSeries ||
      !rawStorageType ||
      !rawGraphics ||
      !rawCondition ||
      ageYears === null ||
      ageYears < 0 ||
      ageYears > 20 ||
      ramGb === null ||
      ramGb <= 0 ||
      storageGb === null ||
      storageGb <= 0 ||
      resalePriceInr === null ||
      resalePriceInr <= 1000
    ) {
      droppedRows++;
      continue;
    }

    const normalizedRow: NormalizedDatasetRow = {
      brand: matchEnum(rawBrand, LAPTOP_BRANDS, 'Other'),
      ageYears: Number(ageYears.toFixed(2)),
      processorBrand: matchEnum(rawProcBrand, PROCESSOR_BRANDS, 'Other'),
      processorSeries: matchEnum(rawProcSeries, PROCESSOR_SERIES, 'Other'),
      ramGb: Math.round(ramGb),
      storageType: matchEnum(rawStorageType, STORAGE_TYPES, 'SSD'),
      storageGb: Math.round(storageGb),
      graphicsType: matchEnum(rawGraphics, GRAPHICS_TYPES, 'Integrated'),
      condition: matchEnum(rawCondition, CONDITIONS, 'Good'),
      resalePriceInr: Math.round(resalePriceInr),
      batteryHealthPct: parseNumberField(getCell(row, 'battery_health_pct')),
      warrantyMonths: parseNumberField(getCell(row, 'warranty_months')),
      region: getCell(row, 'region') || null,
      priceType: rawPriceType || null,
      source: getCell(row, 'source') || null,
      observedAt: getCell(row, 'observed_at') || null,
    };

    const sig = [
      normalizedRow.brand,
      normalizedRow.ageYears,
      normalizedRow.processorBrand,
      normalizedRow.processorSeries,
      normalizedRow.ramGb,
      normalizedRow.storageType,
      normalizedRow.storageGb,
      normalizedRow.graphicsType,
      normalizedRow.condition,
      normalizedRow.resalePriceInr,
    ].join('|');

    if (seenSignatures.has(sig)) {
      duplicateCount++;
      continue;
    }
    seenSignatures.add(sig);

    const ptKey = normalizedRow.priceType ? normalizedRow.priceType.toLowerCase() : 'unspecified';
    priceTypeBreakdown[ptKey] = (priceTypeBreakdown[ptKey] || 0) + 1;

    validRows.push(normalizedRow);
  }

  const priceTypeWarnings: string[] = [];
  if (retailExcludedCount > 0) {
    priceTypeWarnings.push(
      `Excluded ${retailExcludedCount} row(s) tagged as new/retail price to prevent mixing retail MRP with used resale values.`
    );
  }
  const hasAsking = Object.keys(priceTypeBreakdown).some((k) => k.includes('ask'));
  const hasTransaction = Object.keys(priceTypeBreakdown).some((k) => k.includes('trans'));
  if (hasAsking && hasTransaction) {
    priceTypeWarnings.push(
      'Dataset mixes advertised asking prices and completed transaction prices; review the price_type breakdown in Model Insights.'
    );
  }

  const errors: string[] = [];
  if (validRows.length < 15) {
    errors.push(
      `At least 15 valid, non-duplicate resale records are required for train/test splitting and evaluation (found ${validRows.length}).`
    );
  }

  return {
    report: {
      valid: errors.length === 0 && missingRequiredMappings.length === 0,
      totalRows: dataRows.length,
      validRows: validRows.length,
      droppedRows,
      duplicateCount,
      headers,
      suggestedMapping,
      missingRequiredMappings,
      missingValuesByColumn,
      priceTypeWarnings,
      errors,
      previewRows,
    },
    rows: validRows,
    priceTypeBreakdown,
  };
}

export function generateCsvTemplate(): string {
  const headers = [...REQUIRED_DATASET_COLUMNS, ...OPTIONAL_DATASET_COLUMNS].join(',');
  const exampleHint =
    'Dell,3,Intel,Core i5,8,SSD,512,Integrated,Good,28500,82,0,Bengaluru,transaction,local_survey,2026-10-15';
  return `${headers}\n${exampleHint}\n`;
}
