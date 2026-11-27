import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, Loader2, TrendingDown } from 'lucide-react';
import { DepreciationResponse, LaptopSpecInput } from '../../shared/types';
import { formatInr } from '../../shared/validation';
import { LaptopSpecFormFields } from '../components/LaptopSpecFormFields';
import { DemoModeNotice } from '../components/DemoModeNotice';

const INITIAL_CONFIG: LaptopSpecInput = {
  brand: 'Dell',
  ageYears: 1,
  processorBrand: 'Intel',
  processorSeries: 'Core i5',
  ramGb: 16,
  storageType: 'SSD',
  storageGb: 512,
  graphicsType: 'Integrated',
  condition: 'Good',
};

const DEPRECIATION_REASONS = [
  {
    title: 'Hardware Age & Generational Shifts',
    detail:
      'New processor architectures improve performance-per-watt each year, pushing older generations into lower price brackets.',
  },
  {
    title: 'Battery Deterioration',
    detail:
      'Lithium-ion cells lose charge capacity over 300–600 cycles, creating expected replacement costs for second-hand buyers.',
  },
  {
    title: 'Physical Condition & Wear',
    detail:
      'Keyboard shine, hinge looseness, thermal paste aging, and screen marks directly reduce buyer willingness to pay.',
  },
  {
    title: 'Hardware Relevance',
    detail:
      'Configurations with 16GB RAM and NVMe SSDs hold utility longer than 4GB or mechanical HDD systems.',
  },
];

export function DepreciationPage() {
  const [config, setConfig] = useState<LaptopSpecInput>(INITIAL_CONFIG);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [curve, setCurve] = useState<DepreciationResponse | null>(null);

  const fetchCurve = async (targetConfig: LaptopSpecInput) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/depreciation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(targetConfig),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to compute depreciation curve.');
      }
      setCurve(data as DepreciationResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze depreciation.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCurve(INITIAL_CONFIG);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCurve(config);
  };

  const chartData =
    curve?.points.map((p) => ({
      ageLabel: `${p.ageYears} yr`,
      ageYears: p.ageYears,
      estimatedPriceInr: p.estimatedPriceInr,
      coverage: p.coverageSufficient ? 'Covered' : 'Sparse coverage',
    })) ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#38BDF8] uppercase">
          Depreciation Trend
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
          Understand Your Laptop&apos;s Value Over Time.
        </h1>
        <p className="max-w-2xl text-sm text-[#94A3B8] sm:text-base">
          Inspect how the active ML model projects resale value across ages 0 to 8 years while
          holding all hardware specifications constant.
        </p>
      </div>

      {curve && <DemoModeNotice isDemoMode={curve.isDemoMode} algorithm={curve.algorithm} />}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleSubmit}
          className="revalue-card p-6 lg:col-span-5 space-y-5"
        >
          <h2 className="text-lg font-semibold text-[#F8FAFC]">Laptop Configuration</h2>
          <LaptopSpecFormFields
            idPrefix="depreciation"
            value={config}
            onChange={setConfig}
            hideAgeField={true}
          />
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={isLoading}
            className="revalue-cta-gradient flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>UPDATING CURVE...</span>
              </>
            ) : (
              <>
                <TrendingDown className="h-4 w-4" aria-hidden="true" />
                <span>UPDATE DEPRECIATION GRAPH</span>
              </>
            )}
          </button>
        </form>

        <div className="revalue-card p-6 lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#F8FAFC]">
              Model-Projected Resale Curve (0–8 Years)
            </h2>
            {curve && (
              <span className="text-xs text-[#94A3B8] font-mono-tabular">
                {curve.algorithm}
              </span>
            )}
          </div>

          {curve?.coverageNote && (
            <div className="flex items-start gap-2 rounded-xl border border-[#24324B] bg-[#080D19] p-3 text-xs text-[#94A3B8]">
              <Info className="h-4 w-4 shrink-0 text-[#A78BFA] mt-0.5" aria-hidden="true" />
              <span>{curve.coverageNote}</span>
            </div>
          )}

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 16, right: 16, left: 10, bottom: 8 }}>
                <defs>
                  <linearGradient id="depreciationFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#24324B" vertical={false} />
                <XAxis dataKey="ageLabel" stroke="#94A3B8" fontSize={12} />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={12}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080D19',
                    borderColor: '#24324B',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                  }}
                  formatter={(value) => [formatInr(Number(value ?? 0)), 'Model Estimate']}
                  labelFormatter={(label) => `Laptop Age: ${label}`}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="estimatedPriceInr"
                  name="Estimated Resale Value (INR)"
                  stroke="#38BDF8"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#depreciationFill)"
                  activeDot={{ r: 6, fill: '#2DD4BF', stroke: '#080D19', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Explanation Card */}
      <section className="revalue-card p-6 sm:p-8 space-y-5">
        <h2 className="text-xl font-bold text-[#F8FAFC]">Why Does Laptop Value Decrease?</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DEPRECIATION_REASONS.map((reason) => (
            <div
              key={reason.title}
              className="rounded-xl border border-[#24324B] bg-[#080D19] p-4 space-y-2"
            >
              <h3 className="text-sm font-semibold text-[#38BDF8]">{reason.title}</h3>
              <p className="text-xs leading-relaxed text-[#94A3B8]">{reason.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
