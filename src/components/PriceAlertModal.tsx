import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Mail, Trash2, X } from 'lucide-react';
import { LaptopSpecInput } from '../../shared/types';
import { formatInr } from '../../shared/validation';
import {
  AlertFrequency,
  AlertTriggerMode,
  PriceAlertSubscription,
  formatConfigurationSummary,
  listAlertsForConfiguration,
  subscribeToPriceAlert,
  suggestTargetPriceInr,
  unsubscribeFromPriceAlert,
  validatePriceAlertInput,
} from '../lib/priceAlertService';

interface PriceAlertModalProps {
  open: boolean;
  specs: LaptopSpecInput;
  estimatedPriceInr: number;
  onClose: () => void;
  onSubscribed?: (subscription: PriceAlertSubscription) => void;
}

export function PriceAlertModal({
  open,
  specs,
  estimatedPriceInr,
  onClose,
  onSubscribed,
}: PriceAlertModalProps) {
  const [email, setEmail] = useState('');
  const [triggerMode, setTriggerMode] = useState<AlertTriggerMode>('any_change');
  const [targetPriceText, setTargetPriceText] = useState('');
  const [frequency, setFrequency] = useState<AlertFrequency>('weekly');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; targetPriceInr?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedAlert, setConfirmedAlert] = useState<PriceAlertSubscription | null>(null);
  const [existingAlerts, setExistingAlerts] = useState<PriceAlertSubscription[]>([]);

  useEffect(() => {
    if (open) {
      setTriggerMode('any_change');
      setTargetPriceText(String(suggestTargetPriceInr(estimatedPriceInr)));
      setFieldErrors({});
      setSubmitError(null);
      setConfirmedAlert(null);
      setExistingAlerts(listAlertsForConfiguration(specs));
    }
  }, [open, estimatedPriceInr, specs]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const configSummary = formatConfigurationSummary(specs);

  const handleUnsubscribe = (id: string) => {
    unsubscribeFromPriceAlert(id);
    setExistingAlerts(listAlertsForConfiguration(specs));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsedTarget =
      triggerMode === 'target_drop' && targetPriceText.trim() !== ''
        ? Number(targetPriceText.trim())
        : null;

    const validation = validatePriceAlertInput({
      email,
      triggerMode,
      targetPriceInr: parsedTarget,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const created = await subscribeToPriceAlert({
        email: validation.normalizedEmail,
        triggerMode,
        targetPriceInr: parsedTarget,
        frequency,
        specs,
        estimatedPriceInr,
      });
      setConfirmedAlert(created);
      setExistingAlerts(listAlertsForConfiguration(specs));
      onSubscribed?.(created);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save price alert.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="price-alert-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#24324B] bg-[#121B2D] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8]">
              <BellRing className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="price-alert-modal-title" className="text-lg font-semibold text-[#F8FAFC]">
                Subscribe to Price Alerts
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Track market value changes for this configuration over time
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close price alert modal"
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1A263D] hover:text-[#F8FAFC] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Locked Configuration Summary */}
        <div className="mt-5 rounded-xl border border-[#24324B] bg-[#080D19] p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[#94A3B8]">
              Monitored Configuration
            </span>
            <span className="font-semibold text-[#2DD4BF] tabular-nums">
              Baseline: {formatInr(estimatedPriceInr)}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#F8FAFC]">{configSummary}</p>
        </div>

        {confirmedAlert ? (
          <div className="mt-5 space-y-4">
            <div
              role="status"
              className="rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2DD4BF]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Price Alert Subscribed</span>
              </div>
              <p className="text-xs leading-relaxed text-[#F8FAFC]">
                Alerts for{' '}
                <strong>
                  {confirmedAlert.specs.brand} {confirmedAlert.specs.processorSeries}
                </strong>{' '}
                (
                {confirmedAlert.triggerMode === 'target_drop' &&
                confirmedAlert.targetPriceInr !== null
                  ? `at or below ${formatInr(confirmedAlert.targetPriceInr)}`
                  : 'any market value change over time'}
                ) are registered for <strong>{confirmedAlert.email}</strong> (
                {confirmedAlert.frequency === 'instant' ? 'Instant updates' : 'Weekly digest'}).
              </p>
              <p className="text-[11px] text-[#94A3B8]">{confirmedAlert.serviceNote}</p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="revalue-cta-gradient rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-all"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="price-alert-email"
                className="block text-xs font-medium text-[#F8FAFC]"
              >
                Notification Email <span className="text-[#38BDF8]">*</span>
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                  aria-hidden="true"
                />
                <input
                  id="price-alert-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="buyer@example.com"
                  className="w-full rounded-xl border border-[#24324B] bg-[#080D19] py-2.5 pl-10 pr-3.5 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              {fieldErrors.email && (
                <p role="alert" className="text-xs text-rose-400">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="price-alert-trigger"
                  className="block text-xs font-medium text-[#F8FAFC]"
                >
                  Alert Trigger
                </label>
                <select
                  id="price-alert-trigger"
                  value={triggerMode}
                  onChange={(e) => {
                    setTriggerMode(e.target.value as AlertTriggerMode);
                    setFieldErrors((prev) => ({ ...prev, targetPriceInr: undefined }));
                  }}
                  className="w-full rounded-xl border border-[#24324B] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
                >
                  <option value="any_change">Any market value change</option>
                  <option value="target_drop">Drops below target price</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="price-alert-frequency"
                  className="block text-xs font-medium text-[#F8FAFC]"
                >
                  Alert Frequency
                </label>
                <select
                  id="price-alert-frequency"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as AlertFrequency)}
                  className="w-full rounded-xl border border-[#24324B] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
                >
                  <option value="weekly">Weekly digest</option>
                  <option value="instant">Instant valuation alert</option>
                </select>
              </div>
            </div>

            {triggerMode === 'target_drop' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="price-alert-target"
                  className="block text-xs font-medium text-[#F8FAFC]"
                >
                  Target Price Threshold (₹)
                </label>
                <input
                  id="price-alert-target"
                  type="number"
                  min={1000}
                  step={500}
                  value={targetPriceText}
                  onChange={(e) => {
                    setTargetPriceText(e.target.value);
                    if (fieldErrors.targetPriceInr) {
                      setFieldErrors((prev) => ({ ...prev, targetPriceInr: undefined }));
                    }
                  }}
                  placeholder="27000"
                  className="w-full rounded-xl border border-[#24324B] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:border-[#38BDF8] focus:outline-none tabular-nums"
                />
                {fieldErrors.targetPriceInr && (
                  <p role="alert" className="text-xs text-rose-400">
                    {fieldErrors.targetPriceInr}
                  </p>
                )}
              </div>
            )}

            {existingAlerts.length > 0 && (
              <div className="rounded-xl border border-[#24324B] bg-[#080D19] p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Active Alerts for This Spec ({existingAlerts.length})
                </p>
                <ul className="space-y-1.5">
                  {existingAlerts.slice(0, 3).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs text-[#F8FAFC]"
                    >
                      <span className="truncate">
                        {item.email} ·{' '}
                        <span className="text-[#94A3B8]">
                          {item.triggerMode === 'target_drop' && item.targetPriceInr !== null
                            ? `≤ ${formatInr(item.targetPriceInr)}`
                            : 'Any value change'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUnsubscribe(item.id)}
                        aria-label={`Remove alert for ${item.email}`}
                        className="rounded-md p-1 text-[#94A3B8] hover:text-rose-400 transition-colors shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="rounded-xl border border-[#24324B]/80 bg-[#080D19]/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#94A3B8]">
              Placeholder notification service: alert subscriptions are stored locally in your
              browser for preview and do not send real emails.
            </p>

            {submitError && (
              <p role="alert" className="text-xs text-rose-400">
                {submitError}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-xl border border-[#24324B] px-4 py-2.5 text-sm font-medium text-[#F8FAFC] hover:bg-[#1A263D] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="revalue-cta-gradient rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-60"
              >
                {isSubmitting ? 'Subscribing...' : 'Subscribe to Alerts'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
