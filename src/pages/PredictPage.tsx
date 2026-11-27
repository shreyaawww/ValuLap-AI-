import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BellRing,
  BookmarkCheck,
  Bot,
  FileText,
  GitCompare,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  LaptopSpecInput,
  PredictionResponse,
  ValidationErrors,
} from '../../shared/types';
import { formatStorageLabel, validateLaptopInput } from '../../shared/validation';
import { savePredictionRecord } from '../lib/historyStorage';
import { exportValuationToGoogleDoc } from '../lib/workspaceApi';
import { useWorkspace } from '../context/WorkspaceContext';
import { LaptopSpecFormFields } from '../components/LaptopSpecFormFields';
import {
  AnimatedPriceNumber,
  CompactLaptopVisual,
} from '../components/LaptopIllustration';
import { DemoModeNotice } from '../components/DemoModeNotice';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { ConfirmActionModal } from '../components/ConfirmActionModal';
import { PriceAlertModal } from '../components/PriceAlertModal';
import { MarketTrendIndicator } from '../components/MarketTrendIndicator';

const DEFAULT_SPECS: LaptopSpecInput = {
  brand: 'Dell',
  ageYears: 3,
  processorBrand: 'Intel',
  processorSeries: 'Core i5',
  ramGb: 8,
  storageType: 'SSD',
  storageGb: 512,
  graphicsType: 'Integrated',
  condition: 'Good',
  batteryHealthPct: null,
  warrantyMonths: null,
};

export function PredictPage() {
  const navigate = useNavigate();
  const { accessToken, isConnected, isSigningIn, connectWorkspace } = useWorkspace();

  const [specs, setSpecs] = useState<LaptopSpecInput>(DEFAULT_SPECS);
  const [ageUnit, setAgeUnit] = useState<'years' | 'months'>('years');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [confirmDocOpen, setConfirmDocOpen] = useState(false);
  const [isExportingDoc, setIsExportingDoc] = useState(false);
  const [docExportResult, setDocExportResult] = useState<{
    url?: string;
    error?: string;
  } | null>(null);
  const [priceAlertOpen, setPriceAlertOpen] = useState(false);
  const [alertSubscribed, setAlertSubscribed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSavedNotice(false);
    setDocExportResult(null);
    setAlertSubscribed(false);

    const check = validateLaptopInput(specs);
    if (!check.valid || !check.sanitized) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setIsLoading(true);
    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(check.sanitized),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        throw new Error(data.error || 'Prediction failed.');
      }
      setResult(data as PredictionResponse);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to generate prediction.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToHistory = () => {
    if (!result) return;
    const check = validateLaptopInput(specs);
    if (!check.sanitized) return;

    savePredictionRecord({
      specs: check.sanitized,
      estimatedPriceInr: result.estimatedPriceInr,
      isDemoMode: result.isDemoMode,
      algorithm: result.algorithm,
      coverageWarning: result.coverage.warning,
    });
    setSavedNotice(true);
  };

  const handleReset = () => {
    setResult(null);
    setSavedNotice(false);
    setDocExportResult(null);
    setAlertSubscribed(false);
    setErrors({});
    setSubmitError(null);
  };

  const handleConfirmDocExport = async () => {
    if (!result) return;
    let token = accessToken;
    if (!token) {
      token = await connectWorkspace();
    }
    if (!token) {
      setConfirmDocOpen(false);
      return;
    }

    setIsExportingDoc(true);
    setDocExportResult(null);
    try {
      const created = await exportValuationToGoogleDoc(token, specs, result);
      setDocExportResult({ url: created.url });
    } catch (err) {
      setDocExportResult({
        error: err instanceof Error ? err.message : 'Failed to create Google Doc.',
      });
    } finally {
      setIsExportingDoc(false);
      setConfirmDocOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#38BDF8] uppercase">
          Price Prediction
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
          Enter Your Laptop Details
        </h1>
        <p className="max-w-2xl text-sm text-[#94A3B8] sm:text-base">
          Provide hardware specifications, age, and condition to generate an INR resale estimate.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Specification Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="revalue-card p-6 sm:p-8 lg:col-span-7 space-y-6"
        >
          <LaptopSpecFormFields
            idPrefix="predict"
            value={specs}
            onChange={(next) => {
              setSpecs(next);
              setErrors({});
            }}
            errors={errors}
            ageUnit={ageUnit}
            onAgeUnitChange={setAgeUnit}
            showOptionalFields={true}
          />

          <p className="text-xs leading-relaxed text-[#94A3B8]">
            Battery health and remaining warranty are stored as optional contextual notes; only
            features supported by the trained dataset are fed into the ML regression model.
          </p>

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="revalue-cta-gradient flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold tracking-wide text-white shadow-lg transition-all disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>RUNNING MODEL ESTIMATE...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>GENERATE PRICE ESTIMATE</span>
              </>
            )}
          </button>
        </form>

        {/* RIGHT COLUMN: Prediction Panel */}
        <div className="lg:col-span-5 space-y-5">
          {!result ? (
            <div className="revalue-card p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#F8FAFC]">Valuation Preview</h2>
                <span className="text-xs font-medium text-[#38BDF8]">Ready</span>
              </div>

              <div className="flex justify-center py-4">
                <CompactLaptopVisual accent="#38BDF8" />
              </div>

              <div className="space-y-3 border-t border-[#24324B] pt-5 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Selected Configuration
                </p>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#080D19] px-3 py-2 border border-[#24324B]">
                    <span className="text-[#94A3B8] block">Brand &amp; Age</span>
                    <span className="font-medium text-[#F8FAFC]">
                      {specs.brand} · {Number.isNaN(specs.ageYears) ? '—' : `${specs.ageYears} yrs`}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#080D19] px-3 py-2 border border-[#24324B]">
                    <span className="text-[#94A3B8] block">Processor</span>
                    <span className="font-medium text-[#F8FAFC]">
                      {specs.processorBrand} {specs.processorSeries}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#080D19] px-3 py-2 border border-[#24324B]">
                    <span className="text-[#94A3B8] block">Memory &amp; Storage</span>
                    <span className="font-medium text-[#F8FAFC]">
                      {specs.ramGb}GB · {formatStorageLabel(specs.storageGb)} {specs.storageType}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#080D19] px-3 py-2 border border-[#24324B]">
                    <span className="text-[#94A3B8] block">GPU &amp; Condition</span>
                    <span className="font-medium text-[#F8FAFC]">
                      {specs.graphicsType} · {specs.condition}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Click <strong className="text-[#F8FAFC]">GENERATE PRICE ESTIMATE</strong> to run the
                active regression model and view key value factors.
              </p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="revalue-card p-6 sm:p-8 space-y-5"
            >
              <DemoModeNotice isDemoMode={result.isDemoMode} algorithm={result.algorithm} />

              <div className="rounded-2xl border border-[#2DD4BF]/35 bg-[#080D19] p-6 text-center">
                <div className="mb-3 flex justify-center">
                  <CompactLaptopVisual accent="#2DD4BF" />
                </div>
                <p className="text-xs font-semibold tracking-[0.16em] text-[#94A3B8] uppercase">
                  YOUR ESTIMATED RESALE VALUE
                </p>
                <div
                  data-testid="predicted-price"
                  className="mt-2 text-4xl font-extrabold text-[#2DD4BF] sm:text-5xl"
                >
                  <AnimatedPriceNumber value={result.estimatedPriceInr} />
                </div>

                <MarketTrendIndicator trend={result.marketTrend} />

                <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">{result.disclaimer}</p>
              </div>

              {!result.coverage.sufficient && result.coverage.warning && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3.5 text-xs text-amber-200"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
                  <div>
                    <strong className="block font-semibold">Limited Dataset Coverage</strong>
                    <span className="mt-0.5 block">{result.coverage.warning}</span>
                  </div>
                </div>
              )}

              {/* Laptop Summary */}
              <div className="space-y-1.5 border-t border-[#24324B] pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Laptop Summary
                </h2>
                <p className="text-sm text-[#F8FAFC]">
                  {specs.brand} · {specs.ageYears} yrs · {specs.processorBrand}{' '}
                  {specs.processorSeries} · {specs.ramGb}GB RAM ·{' '}
                  {formatStorageLabel(specs.storageGb)} {specs.storageType} · {specs.graphicsType}{' '}
                  · {specs.condition}
                </p>
              </div>

              {/* Key Factors */}
              <div className="space-y-2.5 border-t border-[#24324B] pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Key Model Factors
                </h2>
                <ul className="space-y-2">
                  {result.factors.slice(0, 4).map((factor) => (
                    <li
                      key={factor.feature}
                      className="flex items-start justify-between gap-3 rounded-xl bg-[#080D19] px-3.5 py-2.5 text-xs border border-[#24324B]"
                    >
                      <div>
                        <span className="font-semibold text-[#F8FAFC]">{factor.feature}</span>
                        <span className="block text-[#94A3B8] mt-0.5">{factor.detail}</span>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[#38BDF8]">
                        {factor.weightPct}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {result.optionalNotes.length > 0 && (
                <div className="rounded-xl border border-[#24324B] bg-[#080D19] p-3 text-xs text-[#94A3B8] space-y-1">
                  {result.optionalNotes.map((note, idx) => (
                    <p key={idx}>{note}</p>
                  ))}
                </div>
              )}

              {/* Primary Result Actions */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-2">
                <button
                  type="button"
                  onClick={handleSaveToHistory}
                  disabled={savedNotice}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#24324B] bg-[#080D19] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#2DD4BF]/60 transition-colors disabled:border-[#2DD4BF]/40 disabled:text-[#2DD4BF]"
                >
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{savedNotice ? 'Saved to History' : 'Save to History'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/compare', { state: { laptopA: specs } })}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#24324B] bg-[#080D19] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#38BDF8]/60 transition-colors"
                >
                  <GitCompare className="h-4 w-4" aria-hidden="true" />
                  <span>Compare Laptop</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigate('/assistant', {
                      state: {
                        laptopContext: {
                          specs,
                          estimatedPriceInr: result.estimatedPriceInr,
                          isDemoMode: result.isDemoMode,
                        },
                      },
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#24324B] bg-[#080D19] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#A78BFA]/60 transition-colors"
                >
                  <Bot className="h-4 w-4" aria-hidden="true" />
                  <span>Ask AI Assistant</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#24324B] bg-[#080D19] px-4 py-2.5 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Predict Another Laptop</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPriceAlertOpen(true)}
                  className={`sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
                    alertSubscribed
                      ? 'border-[#2DD4BF]/50 bg-[#2DD4BF]/10 text-[#2DD4BF] hover:bg-[#2DD4BF]/15'
                      : 'border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8] hover:bg-[#38BDF8]/20'
                  }`}
                >
                  <BellRing className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {alertSubscribed ? 'Price Alert Subscribed' : 'Subscribe to price alerts'}
                  </span>
                </button>
              </div>

              {/* Google Docs Export */}
              <div className="border-t border-[#24324B] pt-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#94A3B8]">
                    Google Docs Valuation Report
                  </span>
                  {isConnected ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDocOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3.5 py-2 text-xs font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/20 transition-colors"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Export to Google Docs</span>
                    </button>
                  ) : (
                    <GoogleSignInButton
                      onClick={() => {
                        connectWorkspace();
                      }}
                      disabled={isSigningIn}
                      label="Connect Google Docs"
                    />
                  )}
                </div>

                {docExportResult?.url && (
                  <p className="text-xs text-[#2DD4BF]">
                    Report created:{' '}
                    <a
                      href={docExportResult.url}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-4 hover:text-white"
                    >
                      Open Valuation Google Doc →
                    </a>
                  </p>
                )}
                {docExportResult?.error && (
                  <p className="text-xs text-rose-400">{docExportResult.error}</p>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <ConfirmActionModal
        open={confirmDocOpen}
        title="Create Valuation Report in Google Docs?"
        description={`ValuLap AI will create a new Google Doc titled "ValuLap AI Valuation — ${specs.brand} ${specs.processorSeries}" in your Google Drive with the estimated price and hardware specifications.`}
        confirmLabel="Create Google Doc"
        isLoading={isExportingDoc}
        onConfirm={handleConfirmDocExport}
        onCancel={() => setConfirmDocOpen(false)}
      />

      {result && (
        <PriceAlertModal
          open={priceAlertOpen}
          specs={specs}
          estimatedPriceInr={result.estimatedPriceInr}
          onClose={() => setPriceAlertOpen(false)}
          onSubscribed={() => setAlertSubscribed(true)}
        />
      )}
    </div>
  );
}
