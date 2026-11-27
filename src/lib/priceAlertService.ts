import { LaptopSpecInput } from '../../shared/types';
import { formatStorageLabel } from '../../shared/validation';

const PRICE_ALERTS_STORAGE_KEY = 'revalue_ai_price_alerts_v1';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type AlertFrequency = 'instant' | 'weekly';
export type AlertTriggerMode = 'any_change' | 'target_drop';

export interface PriceAlertInput {
  email: string;
  triggerMode?: AlertTriggerMode;
  targetPriceInr: number | null;
  frequency: AlertFrequency;
  specs: LaptopSpecInput;
  estimatedPriceInr: number;
}

export interface PriceAlertSubscription {
  id: string;
  createdAt: string;
  email: string;
  triggerMode: AlertTriggerMode;
  targetPriceInr: number | null;
  frequency: AlertFrequency;
  estimatedPriceInr: number;
  configurationLabel: string;
  specs: LaptopSpecInput;
  status: 'active_placeholder';
  serviceNote: string;
}

export interface PriceAlertValidationResult {
  valid: boolean;
  errors: {
    email?: string;
    targetPriceInr?: string;
  };
  normalizedEmail: string;
}

export function formatConfigurationSummary(specs: LaptopSpecInput): string {
  return `${specs.brand} · ${specs.ageYears} yrs · ${specs.processorBrand} ${specs.processorSeries} · ${specs.ramGb}GB RAM · ${formatStorageLabel(specs.storageGb)} ${specs.storageType} · ${specs.graphicsType} · ${specs.condition}`;
}

export function suggestTargetPriceInr(estimatedPriceInr: number): number {
  const rounded = Math.round((estimatedPriceInr * 0.95) / 500) * 500;
  return Math.max(1000, rounded);
}

export function validatePriceAlertInput(input: {
  email: string;
  triggerMode?: AlertTriggerMode;
  targetPriceInr: number | null;
}): PriceAlertValidationResult {
  const errors: PriceAlertValidationResult['errors'] = {};
  const normalizedEmail = input.email.trim().toLowerCase();
  const mode = input.triggerMode ?? (input.targetPriceInr !== null ? 'target_drop' : 'any_change');

  if (!normalizedEmail) {
    errors.email = 'Please enter an email address for price alerts.';
  } else if (!EMAIL_PATTERN.test(normalizedEmail)) {
    errors.email = 'Please enter a valid email address (e.g., name@example.com).';
  }

  if (mode === 'target_drop') {
    if (
      input.targetPriceInr === null ||
      !Number.isFinite(input.targetPriceInr) ||
      input.targetPriceInr < 1000
    ) {
      errors.targetPriceInr = 'Enter a target threshold of at least ₹1,000.';
    }
  } else if (input.targetPriceInr !== null) {
    if (!Number.isFinite(input.targetPriceInr) || input.targetPriceInr < 1000) {
      errors.targetPriceInr = 'Target price must be at least ₹1,000 (or switch to any change).';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedEmail,
  };
}

function readStoredAlerts(): PriceAlertSubscription[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(PRICE_ALERTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredAlerts(alerts: PriceAlertSubscription[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(PRICE_ALERTS_STORAGE_KEY, JSON.stringify(alerts));
  } catch {
    // Ignore storage quota issues in placeholder mode
  }
}

export function listPriceAlertSubscriptions(): PriceAlertSubscription[] {
  return readStoredAlerts();
}

export function listAlertsForConfiguration(specs: LaptopSpecInput): PriceAlertSubscription[] {
  const label = formatConfigurationSummary(specs);
  return readStoredAlerts().filter((item) => item.configurationLabel === label);
}

export function unsubscribeFromPriceAlert(id: string): PriceAlertSubscription[] {
  const updated = readStoredAlerts().filter((item) => item.id !== id);
  writeStoredAlerts(updated);
  return updated;
}

export async function subscribeToPriceAlert(
  input: PriceAlertInput,
  options?: { skipDelay?: boolean }
): Promise<PriceAlertSubscription> {
  const triggerMode: AlertTriggerMode =
    input.triggerMode ?? (input.targetPriceInr !== null ? 'target_drop' : 'any_change');
  const effectiveTarget =
    triggerMode === 'any_change'
      ? null
      : input.targetPriceInr !== null
        ? Math.round(input.targetPriceInr)
        : null;

  const check = validatePriceAlertInput({
    email: input.email,
    triggerMode,
    targetPriceInr: effectiveTarget,
  });
  if (!check.valid) {
    const firstError = check.errors.email || check.errors.targetPriceInr || 'Invalid alert details.';
    throw new Error(firstError);
  }

  if (!options?.skipDelay) {
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  const subscription: PriceAlertSubscription = {
    id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    email: check.normalizedEmail,
    triggerMode,
    targetPriceInr: effectiveTarget,
    frequency: input.frequency,
    estimatedPriceInr: Math.round(input.estimatedPriceInr),
    configurationLabel: formatConfigurationSummary(input.specs),
    specs: input.specs,
    status: 'active_placeholder',
    serviceNote:
      'Saved with the placeholder notification service (browser-local demo; no live email dispatch).',
  };

  const existing = readStoredAlerts();
  writeStoredAlerts([subscription, ...existing].slice(0, 50));

  return subscription;
}
