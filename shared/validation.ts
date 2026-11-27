import {
  CONDITIONS,
  GRAPHICS_TYPES,
  LAPTOP_BRANDS,
  LaptopSpecInput,
  PROCESSOR_BRANDS,
  PROCESSOR_SERIES,
  RAM_OPTIONS,
  STORAGE_CAPACITIES,
  STORAGE_TYPES,
  ValidationErrors,
} from './types';

export function formatInr(amount: number): string {
  const rounded = Math.round(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function formatStorageLabel(gb: number): string {
  if (gb >= 1024) {
    const tb = gb / 1024;
    return `${Number.isInteger(tb) ? tb : tb.toFixed(1)}TB`;
  }
  return `${gb}GB`;
}

export function validateLaptopInput(input: Partial<LaptopSpecInput>): {
  valid: boolean;
  errors: ValidationErrors;
  sanitized: LaptopSpecInput | null;
} {
  const errors: ValidationErrors = {};

  const brand = typeof input.brand === 'string' ? input.brand.trim() : '';
  if (!brand || !(LAPTOP_BRANDS as readonly string[]).includes(brand)) {
    errors.brand = 'Select a valid laptop brand.';
  }

  const ageYears = Number(input.ageYears);
  if (
    input.ageYears === undefined ||
    input.ageYears === null ||
    Number.isNaN(ageYears) ||
    !Number.isFinite(ageYears)
  ) {
    errors.ageYears = 'Enter laptop age.';
  } else if (ageYears < 0) {
    errors.ageYears = 'Laptop age cannot be negative.';
  } else if (ageYears > 15) {
    errors.ageYears = 'Laptop age must be 15 years (180 months) or less.';
  }

  const processorBrand =
    typeof input.processorBrand === 'string' ? input.processorBrand.trim() : '';
  if (!processorBrand || !(PROCESSOR_BRANDS as readonly string[]).includes(processorBrand)) {
    errors.processorBrand = 'Select a processor brand.';
  }

  const processorSeries =
    typeof input.processorSeries === 'string' ? input.processorSeries.trim() : '';
  if (!processorSeries || !(PROCESSOR_SERIES as readonly string[]).includes(processorSeries)) {
    errors.processorSeries = 'Select a processor series.';
  }

  const ramGb = Number(input.ramGb);
  if (!(RAM_OPTIONS as readonly number[]).includes(ramGb)) {
    errors.ramGb = 'Select a supported RAM capacity (4GB–64GB).';
  }

  const storageType =
    typeof input.storageType === 'string' ? input.storageType.trim() : '';
  if (!storageType || !(STORAGE_TYPES as readonly string[]).includes(storageType)) {
    errors.storageType = 'Select HDD or SSD storage type.';
  }

  const storageGb = Number(input.storageGb);
  if (!STORAGE_CAPACITIES.some((item) => item.gb === storageGb)) {
    errors.storageGb = 'Select a valid storage capacity.';
  }

  const graphicsType =
    typeof input.graphicsType === 'string' ? input.graphicsType.trim() : '';
  if (!graphicsType || !(GRAPHICS_TYPES as readonly string[]).includes(graphicsType)) {
    errors.graphicsType = 'Select Integrated or Dedicated graphics.';
  }

  const condition =
    typeof input.condition === 'string' ? input.condition.trim() : '';
  if (!condition || !(CONDITIONS as readonly string[]).includes(condition)) {
    errors.condition = 'Select the physical condition.';
  }

  let batteryHealthPct: number | null = null;
  if (
    input.batteryHealthPct !== undefined &&
    input.batteryHealthPct !== null &&
    String(input.batteryHealthPct).trim() !== ''
  ) {
    const b = Number(input.batteryHealthPct);
    if (Number.isNaN(b) || b < 1 || b > 100) {
      errors.batteryHealthPct = 'Battery health must be between 1% and 100%.';
    } else {
      batteryHealthPct = Math.round(b);
    }
  }

  let warrantyMonths: number | null = null;
  if (
    input.warrantyMonths !== undefined &&
    input.warrantyMonths !== null &&
    String(input.warrantyMonths).trim() !== ''
  ) {
    const w = Number(input.warrantyMonths);
    if (Number.isNaN(w) || w < 0 || w > 60) {
      errors.warrantyMonths = 'Remaining warranty must be between 0 and 60 months.';
    } else {
      warrantyMonths = Math.round(w);
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, sanitized: null };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      brand,
      ageYears: Number(ageYears.toFixed(2)),
      processorBrand,
      processorSeries,
      ramGb,
      storageType,
      storageGb,
      graphicsType,
      condition,
      batteryHealthPct,
      warrantyMonths,
    },
  };
}
