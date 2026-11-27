import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  Check,
  Cpu,
  Database,
  GitCompare,
  History,
  Laptop,
  ShoppingBag,
  Tag,
  TrendingDown,
  Zap,
} from 'lucide-react';
import {
  CompactLaptopVisual,
  HeroLaptopIllustration,
} from '../components/LaptopIllustration';

const TRUST_CARDS = [
  {
    icon: Database,
    title: 'Data-driven Valuation',
    description:
      'Regression models evaluate brand, processor tier, memory, storage architecture, graphics, age, and condition together.',
  },
  {
    icon: Zap,
    title: 'Instant Estimation',
    description:
      'Receive structured INR resale estimates in moments along with model status, coverage notes, and key value drivers.',
  },
  {
    icon: ShoppingBag,
    title: 'Buyer and Seller Tools',
    description:
      'Compare two laptops side by side, inspect projected value over time, and verify asking prices with an AI assistant.',
  },
];

const STEPS = [
  {
    step: '01',
    icon: Laptop,
    title: 'Enter Laptop Specifications',
    description: 'Select brand, age, CPU series, RAM, SSD/HDD storage, GPU, and physical condition.',
  },
  {
    step: '02',
    icon: Cpu,
    title: 'Our ML Model Analyses Data',
    description: 'The trained regression pipeline encodes specs and evaluates learned depreciation patterns.',
  },
  {
    step: '03',
    icon: Calculator,
    title: 'Generate Price Estimate',
    description: 'Computes an INR resale range with dataset coverage checks and factor attribution.',
  },
  {
    step: '04',
    icon: BarChart3,
    title: 'View Your Valuation',
    description: 'Save to history, compare alternatives, or export a valuation report to Google Docs.',
  },
];

const FEATURE_PREVIEWS = [
  {
    to: '/compare',
    icon: GitCompare,
    title: 'Compare Laptops',
    description: 'Evaluate two used laptops side by side with spec diffs and price charts.',
  },
  {
    to: '/depreciation',
    icon: TrendingDown,
    title: 'Depreciation Analysis',
    description: 'Trace how model-predicted resale value evolves from year 0 through year 8.',
  },
  {
    to: '/assistant',
    icon: Bot,
    title: 'AI Buying Assistant',
    description: 'Ask questions about asking prices, inspection checklists, and hardware tradeoffs.',
  },
  {
    to: '/history',
    icon: History,
    title: 'Prediction History',
    description: 'Keep local valuation records and sync saved estimates with Google Sheets.',
  },
];

export function HomePage() {
  return (
    <div className="relative overflow-hidden">
      {/* Subtle hero radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[540px] w-[1100px] opacity-35 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at 50% 25%, rgba(56, 189, 248, 0.25), rgba(124, 58, 237, 0.18) 50%, transparent 75%)',
        }}
      />

      {/* HERO SECTION */}
      <section className="relative mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-xs font-semibold tracking-[0.18em] text-[#38BDF8] uppercase">
              AI Powered · Smart · Reliable
            </p>

            <h1
              className="text-4xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]"
              style={{ textWrap: 'balance' }}
            >
              Discover Your Laptop&apos;s{' '}
              <span className="revalue-text-gradient">Real Worth.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
              An intelligent platform that estimates the resale value of used laptops using hardware
              specifications, condition, and Machine Learning.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/predict"
                className="revalue-cta-gradient inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(124,58,237,0.3)] transition-all hover:shadow-[0_10px_32px_rgba(56,189,248,0.35)] whitespace-nowrap"
              >
                <span>Predict Laptop Price</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-[#24324B] bg-[#121B2D]/80 px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] hover:border-[#38BDF8]/60 hover:bg-[#121B2D] transition-colors whitespace-nowrap"
              >
                <span>Explore How It Works</span>
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <HeroLaptopIllustration />
          </motion.div>
        </div>

        {/* TRUST & CAPABILITY CARDS */}
        <div className="mt-16 grid grid-cols-1 gap-5 md:grid-cols-3">
          {TRUST_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="revalue-card p-6 transition-colors hover:border-[#38BDF8]/50"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#080D19] border border-[#24324B] text-[#38BDF8]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="text-lg font-semibold text-[#F8FAFC]">{card.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{card.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="border-y border-[#24324B] bg-[#0B1120]/70 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#A78BFA] uppercase">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
              From Hardware Specs to Resale Intelligence
            </h2>
            <p className="mt-3 text-sm text-[#94A3B8] sm:text-base">
              Four structured steps transform laptop configurations into transparent INR resale
              estimates.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="revalue-card relative p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular text-xs font-semibold text-[#38BDF8]">
                        {item.step}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#080D19] border border-[#24324B] text-[#A78BFA]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-5 text-base font-semibold text-[#F8FAFC]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOR BUYERS & FOR SELLERS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="revalue-card p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#38BDF8] uppercase">
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>For Buyers</span>
                </div>
                <h2 className="text-2xl font-bold text-[#F8FAFC]">
                  Evaluate Asking Prices Before You Commit
                </h2>
                <ul className="space-y-2.5 text-sm text-[#94A3B8]">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>Check whether a seller&apos;s asking price is reasonable.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>Compare multiple laptops side by side.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>Understand laptop specifications and value drivers.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>Make more informed purchasing decisions.</span>
                  </li>
                </ul>
              </div>
              <div className="shrink-0 self-center sm:self-start">
                <CompactLaptopVisual accent="#38BDF8" />
              </div>
            </div>
          </div>

          <div className="revalue-card p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#A78BFA] uppercase">
                  <Tag className="h-4 w-4" aria-hidden="true" />
                  <span>For Sellers</span>
                </div>
                <h2 className="text-2xl font-bold text-[#F8FAFC]">
                  Price Your Used Laptop With Clarity
                </h2>
                <ul className="space-y-2.5 text-sm text-[#94A3B8]">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>Estimate resale value in Indian Rupees (₹).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>Understand the effect of laptop age over time.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>Review hardware-related value factors.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>Prepare documentation and checks before listing.</span>
                  </li>
                </ul>
              </div>
              <div className="shrink-0 self-center sm:self-start">
                <CompactLaptopVisual accent="#A78BFA" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ADDITIONAL FEATURE PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#38BDF8] uppercase">
              Platform Suite
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
              Complete Valuation &amp; Decision Toolkit
            </h2>
          </div>
          <Link
            to="/insights"
            className="text-sm font-medium text-[#38BDF8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
          >
            Explore Model Insights &amp; Dataset Training →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURE_PREVIEWS.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.to}
                to={feat.to}
                className="revalue-card group p-6 transition-all hover:border-[#38BDF8]/60 hover:-translate-y-0.5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#080D19] border border-[#24324B] text-[#38BDF8] group-hover:text-[#2DD4BF] transition-colors">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#F8FAFC]">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{feat.description}</p>
              </Link>
            );
          })}
        </div>

        {/* FINAL CTA BANNER */}
        <div className="mt-16 rounded-2xl border border-[#24324B] bg-[#121B2D] p-8 sm:p-10 text-center">
          <h2 className="text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
            Ready to Estimate a Laptop&apos;s Resale Value?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#94A3B8] sm:text-base">
            Enter your hardware configuration to run our regression pipeline and inspect key price
            drivers.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/predict"
              className="revalue-cta-gradient inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white transition-all hover:shadow-[0_8px_28px_rgba(56,189,248,0.3)]"
            >
              <span>Predict Laptop Price</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
