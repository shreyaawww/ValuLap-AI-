import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/predict', label: 'Predict Price' },
  { to: '/compare', label: 'Compare Laptops' },
  { to: '/depreciation', label: 'Depreciation' },
  { to: '/assistant', label: 'AI Assistant' },
  { to: '/history', label: 'History' },
  { to: '/insights', label: 'Model Insights' },
] as const;

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#24324B] bg-[#080D19]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand logo & wordmark */}
        <Link
          to="/"
          aria-label="ValuLap AI Home"
          className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-[#38BDF8] rounded-lg"
        >
          <img
            src="/assets/aistudio/image_26deaa7a.png"
            alt="ValuLap AI"
            className="h-9 sm:h-10 w-auto object-contain select-none"
            referrerPolicy="no-referrer"
          />
        </Link>

        {/* Zone 2: Navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  isActive
                    ? 'text-[#38BDF8] border-[#38BDF8]'
                    : 'text-[#94A3B8] border-transparent hover:text-[#F8FAFC]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Primary CTA + Mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/predict"
            className="hidden sm:inline-flex items-center gap-1.5 revalue-cta-gradient rounded-xl px-4 py-2 text-sm font-semibold text-white transition-all hover:shadow-[0_0_20px_rgba(56,189,248,0.28)] whitespace-nowrap shrink-0"
          >
            <span>Get Started</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#24324B] bg-[#121B2D] text-[#F8FAFC] hover:border-[#38BDF8]/60 transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#24324B] bg-[#080D19] px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center rounded-xl px-4 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#121B2D] text-[#38BDF8] border border-[#24324B]'
                      : 'text-[#94A3B8] hover:bg-[#121B2D]/60 hover:text-[#F8FAFC]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <Link
              to="/predict"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex min-h-[44px] items-center justify-center gap-2 revalue-cta-gradient rounded-xl px-4 text-sm font-semibold text-white"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
