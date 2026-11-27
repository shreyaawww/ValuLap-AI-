import { Info, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface DemoModeNoticeProps {
  isDemoMode: boolean;
  algorithm?: string;
  compact?: boolean;
}

export function DemoModeNotice({
  isDemoMode,
  algorithm,
  compact = false,
}: DemoModeNoticeProps) {
  if (!isDemoMode) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-4 py-2.5 text-xs text-[#F8FAFC]">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-[#2DD4BF]">Trained Dataset Model Active</strong>
            {algorithm ? ` · ${algorithm}` : ''}
          </span>
        </div>
        {!compact && (
          <Link
            to="/insights"
            className="text-[#2DD4BF] underline underline-offset-4 hover:text-white transition-colors whitespace-nowrap"
          >
            Inspect Metrics
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A78BFA]/35 bg-[#A78BFA]/10 px-4 py-2.5 text-xs text-[#F8FAFC]">
      <div className="flex items-center gap-2">
        <Info className="h-4 w-4 text-[#A78BFA] shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-semibold text-[#A78BFA]">DEMO MODE</strong> · Estimates use an
          illustrative sample model until a real CSV dataset is uploaded and trained.
        </span>
      </div>
      {!compact && (
        <Link
          to="/insights"
          className="text-[#38BDF8] underline underline-offset-4 hover:text-white transition-colors whitespace-nowrap"
        >
          Upload Dataset
        </Link>
      )}
    </div>
  );
}
