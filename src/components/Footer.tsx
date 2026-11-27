import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[#24324B] bg-[#080D19] mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <Link
              to="/"
              aria-label="ValuLap AI Home"
              className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
            >
              <img
                src="/assets/aistudio/image_26deaa7a.png"
                alt="ValuLap AI"
                className="h-9 w-auto object-contain select-none"
                referrerPolicy="no-referrer"
              />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#94A3B8]">
              Intelligent used-laptop resale valuation and buyer decision platform tailored for the
              Indian secondary market (INR ₹).
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Platform</h3>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              <li>
                <Link to="/predict" className="hover:text-[#38BDF8] transition-colors">
                  Predict Laptop Price
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-[#38BDF8] transition-colors">
                  Compare Two Laptops
                </Link>
              </li>
              <li>
                <Link to="/depreciation" className="hover:text-[#38BDF8] transition-colors">
                  Depreciation Analysis
                </Link>
              </li>
              <li>
                <Link to="/assistant" className="hover:text-[#38BDF8] transition-colors">
                  AI Buying Assistant
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Analytics &amp; Records</h3>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              <li>
                <Link to="/history" className="hover:text-[#38BDF8] transition-colors">
                  Prediction History
                </Link>
              </li>
              <li>
                <Link to="/insights" className="hover:text-[#38BDF8] transition-colors">
                  Model Insights &amp; Dataset Training
                </Link>
              </li>
            </ul>
            <p className="pt-2 text-xs text-[#94A3B8]/80">
              Valuations are analytical estimates based on model training data, not guaranteed
              transaction prices.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#24324B] pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-[#94A3B8]">
            © {new Date().getFullYear()} ValuLap AI. All rights reserved.
          </p>
          <p className="text-xs text-[#94A3B8]">
            Built for Indian used-laptop buyers and sellers · Currency: INR (₹)
          </p>
        </div>
      </div>
    </footer>
  );
}
