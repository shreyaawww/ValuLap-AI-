import React, { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, FileText, GitCompare, Loader2 } from 'lucide-react';
import {
  CompareResponse,
  LaptopSpecInput,
  ValidationErrors,
} from '../../shared/types';
import { formatInr, formatStorageLabel, validateLaptopInput } from '../../shared/validation';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportComparisonToGoogleDoc } from '../lib/workspaceApi';
import { LaptopSpecFormFields } from '../components/LaptopSpecFormFields';
import { DemoModeNotice } from '../components/DemoModeNotice';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { ConfirmActionModal } from '../components/ConfirmActionModal';

const DEFAULT_A: LaptopSpecInput = {
  brand: 'Dell',
  ageYears: 3,
  processorBrand: 'Intel',
  processorSeries: 'Core i5',
  ramGb: 8,
  storageType: 'SSD',
  storageGb: 512,
  graphicsType: 'Integrated',
  condition: 'Good',
};

const DEFAULT_B: LaptopSpecInput = {
  brand: 'HP',
  ageYears: 2,
  processorBrand: 'AMD',
  processorSeries: 'Ryzen 5',
  ramGb: 16,
  storageType: 'SSD',
  storageGb: 512,
  graphicsType: 'Integrated',
  condition: 'Excellent',
};

export function ComparePage() {
  const location = useLocation();
  const state = location.state as { laptopA?: LaptopSpecInput } | null;
  const { accessToken, isConnected, isSigningIn, connectWorkspace } = useWorkspace();

  const [specA, setSpecA] = useState<LaptopSpecInput>(state?.laptopA || DEFAULT_A);
  const [specB, setSpecB] = useState<LaptopSpecInput>(DEFAULT_B);
  const [errorsA, setErrorsA] = useState<ValidationErrors>({});
  const [errorsB, setErrorsB] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<CompareResponse | null>(null);

  const [confirmDocOpen, setConfirmDocOpen] = useState(false);
  const [isExportingDoc, setIsExportingDoc] = useState(false);
  const [docResult, setDocResult] = useState<{ url?: string; error?: string } | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setDocResult(null);

    const valA = validateLaptopInput(specA);
    const valB = validateLaptopInput(specB);

    if (!valA.valid || !valB.valid || !valA.sanitized || !valB.sanitized) {
      setErrorsA(valA.errors);
      setErrorsB(valB.errors);
      return;
    }

    setErrorsA({});
    setErrorsB({});
    setIsLoading(true);
    try {
      const response = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ laptopA: valA.sanitized, laptopB: valB.sanitized }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Comparison failed.');
      }
      setResult(data as CompareResponse);
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to compare laptops.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmDocExport = async () => {
    if (!result) return;
    let token = accessToken;
    if (!token) token = await connectWorkspace();
    if (!token) {
      setConfirmDocOpen(false);
      return;
    }

    setIsExportingDoc(true);
    setDocResult(null);
    try {
      const created = await exportComparisonToGoogleDoc(token, specA, specB, result);
      setDocResult({ url: created.url });
    } catch (err) {
      setDocResult({
        error: err instanceof Error ? err.message : 'Failed to create comparison doc.',
      });
    } finally {
      setIsExportingDoc(false);
      setConfirmDocOpen(false);
    }
  };

  const chartData = result
    ? [
        { name: `Laptop A (${specA.brand})`, price: result.laptopA.estimatedPriceInr, fill: '#38BDF8' },
        { name: `Laptop B (${specB.brand})`, price: result.laptopB.estimatedPriceInr, fill: '#A78BFA' },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#38BDF8] uppercase">
          Side-by-Side Comparison
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
          Compare Laptops. Choose Wisely.
        </h1>
        <p className="max-w-2xl text-sm text-[#94A3B8] sm:text-base">
          Evaluate two candidate laptops through the same trained regression model to compare resale
          estimates and specification tradeoffs.
        </p>
      </div>

      <form onSubmit={handleCompare} noValidate className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-11 items-stretch">
          {/* Laptop A */}
          <div className="revalue-card p-6 lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[#24324B] pb-3">
              <h2 className="text-lg font-semibold text-[#38BDF8]">Laptop A</h2>
              <span className="text-xs text-[#94A3B8]">Candidate 1</span>
            </div>
            <LaptopSpecFormFields
              idPrefix="compare-a"
              value={specA}
              onChange={(next) => {
                setSpecA(next);
                setErrorsA({});
              }}
              errors={errorsA}
            />
          </div>

          {/* VS divider */}
          <div className="flex items-center justify-center lg:col-span-1">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#38BDF8]/40 bg-[#121B2D] font-display text-sm font-bold text-[#F8FAFC] shadow-[0_0_24px_rgba(56,189,248,0.2)]">
              VS
            </div>
          </div>

          {/* Laptop B */}
          <div className="revalue-card p-6 lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[#24324B] pb-3">
              <h2 className="text-lg font-semibold text-[#A78BFA]">Laptop B</h2>
              <span className="text-xs text-[#94A3B8]">Candidate 2</span>
            </div>
            <LaptopSpecFormFields
              idPrefix="compare-b"
              value={specB}
              onChange={(next) => {
                setSpecB(next);
                setErrorsB({});
              }}
              errors={errorsB}
            />
          </div>
        </div>

        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {submitError}
          </div>
        )}

        <div className="flex justify-center">
          <button
            type="submit"
            disabled={isLoading}
            className="revalue-cta-gradient inline-flex items-center gap-2 rounded-xl px-8 py-3.5 text-sm font-semibold text-white shadow-lg transition-all disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>COMPARING CONFIGURATIONS...</span>
              </>
            ) : (
              <>
                <GitCompare className="h-4 w-4" aria-hidden="true" />
                <span>COMPARE BOTH LAPTOPS</span>
              </>
            )}
          </button>
        </div>
      </form>

      {result && (
        <div ref={resultsRef} className="mt-12 space-y-8 scroll-mt-20">
          <DemoModeNotice
            isDemoMode={result.laptopA.isDemoMode}
            algorithm={result.laptopA.algorithm}
          />

          {/* Summary Value Cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="revalue-card p-6">
              <p className="text-xs font-medium text-[#38BDF8] uppercase tracking-wider">
                Laptop A Estimate
              </p>
              <p className="mt-2 font-mono-tabular text-3xl font-bold text-[#F8FAFC]">
                {formatInr(result.laptopA.estimatedPriceInr)}
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                {specA.brand} · {specA.processorSeries} · {specA.ramGb}GB · {specA.ageYears} yrs
              </p>
              {!result.laptopA.coverage.sufficient && result.laptopA.coverage.warning && (
                <p className="mt-3 flex items-start gap-1.5 text-xs text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{result.laptopA.coverage.warning}</span>
                </p>
              )}
            </div>

            <div className="revalue-card p-6 flex flex-col justify-center text-center">
              <p className="text-xs font-medium text-[#94A3B8] uppercase tracking-wider">
                Estimated Price Difference
              </p>
              <p className="mt-2 font-mono-tabular text-3xl font-bold text-[#2DD4BF]">
                {formatInr(result.priceDifferenceInr)}
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                {result.higherEstimatedDevice === 'Equal'
                  ? 'Both configurations have equal estimated value'
                  : `Laptop ${result.higherEstimatedDevice} carries the higher estimated resale price`}
              </p>
            </div>

            <div className="revalue-card p-6">
              <p className="text-xs font-medium text-[#A78BFA] uppercase tracking-wider">
                Laptop B Estimate
              </p>
              <p className="mt-2 font-mono-tabular text-3xl font-bold text-[#F8FAFC]">
                {formatInr(result.laptopB.estimatedPriceInr)}
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                {specB.brand} · {specB.processorSeries} · {specB.ramGb}GB · {specB.ageYears} yrs
              </p>
              {!result.laptopB.coverage.sufficient && result.laptopB.coverage.warning && (
                <p className="mt-3 flex items-start gap-1.5 text-xs text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{result.laptopB.coverage.warning}</span>
                </p>
              )}
            </div>
          </div>

          {/* Bar Chart & Spec Differences */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="revalue-card p-6 lg:col-span-6">
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Estimated Resale Price Comparison (INR)
              </h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 12, right: 16, left: 10, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#24324B" vertical={false} />
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                    <YAxis
                      stroke="#94A3B8"
                      fontSize={12}
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(56,189,248,0.08)' }}
                      contentStyle={{
                        backgroundColor: '#080D19',
                        borderColor: '#24324B',
                        borderRadius: '12px',
                        color: '#F8FAFC',
                      }}
                      formatter={(val) => [formatInr(Number(val ?? 0)), 'Estimated Value']}
                    />
                    <Bar dataKey="price" radius={[8, 8, 0, 0]} maxBarSize={76}>
                      {chartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="revalue-card p-6 lg:col-span-6 flex flex-col justify-between space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[#F8FAFC]">Key Differences Explained</h2>
                <ul className="mt-4 space-y-2.5 text-sm text-[#94A3B8]">
                  {result.comparisonHighlights.map((highlight, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl bg-[#080D19] border border-[#24324B] px-3.5 py-2.5 text-xs leading-relaxed"
                    >
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#24324B] pt-4">
                {isConnected ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDocOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 py-2 text-xs font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/20 transition-colors"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export Comparison to Google Docs</span>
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
                {docResult?.url && (
                  <a
                    href={docResult.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[#2DD4BF] underline underline-offset-4"
                  >
                    Open Comparison Google Doc →
                  </a>
                )}
                {docResult?.error && <p className="text-xs text-rose-400">{docResult.error}</p>}
              </div>
            </div>
          </div>

          {/* Specification Table */}
          <div className="revalue-card overflow-hidden">
            <div className="border-b border-[#24324B] px-6 py-4">
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Specification Comparison Matrix
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#080D19] text-xs uppercase text-[#94A3B8]">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Attribute</th>
                    <th className="px-6 py-3.5 font-medium text-[#38BDF8]">Laptop A</th>
                    <th className="px-6 py-3.5 font-medium text-[#A78BFA]">Laptop B</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#24324B]">
                  {[
                    ['Brand', specA.brand, specB.brand],
                    ['Age', `${specA.ageYears} years`, `${specB.ageYears} years`],
                    [
                      'Processor',
                      `${specA.processorBrand} ${specA.processorSeries}`,
                      `${specB.processorBrand} ${specB.processorSeries}`,
                    ],
                    ['RAM', `${specA.ramGb}GB`, `${specB.ramGb}GB`],
                    ['Storage Type', specA.storageType, specB.storageType],
                    [
                      'Storage Capacity',
                      formatStorageLabel(specA.storageGb),
                      formatStorageLabel(specB.storageGb),
                    ],
                    ['Graphics', specA.graphicsType, specB.graphicsType],
                    ['Physical Condition', specA.condition, specB.condition],
                    [
                      'Estimated Resale Price',
                      formatInr(result.laptopA.estimatedPriceInr),
                      formatInr(result.laptopB.estimatedPriceInr),
                    ],
                  ].map(([attr, valA, valB]) => (
                    <tr key={attr} className="hover:bg-[#18233A]/50 transition-colors">
                      <td className="px-6 py-3 text-[#94A3B8]">{attr}</td>
                      <td className="px-6 py-3 font-medium text-[#F8FAFC] font-mono-tabular">
                        {valA}
                      </td>
                      <td className="px-6 py-3 font-medium text-[#F8FAFC] font-mono-tabular">
                        {valB}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ConfirmActionModal
        open={confirmDocOpen}
        title="Export Comparison to Google Docs?"
        description="ValuLap AI will create a new Google Doc summarizing both laptops, their estimated INR values, and key specification differences."
        confirmLabel="Create Google Doc"
        isLoading={isExportingDoc}
        onConfirm={handleConfirmDocExport}
        onCancel={() => setConfirmDocOpen(false)}
      />
    </div>
  );
}
