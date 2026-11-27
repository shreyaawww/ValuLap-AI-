import { useId } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { MarketTrendSummary } from '../../shared/types';
import { formatInr } from '../../shared/validation';

interface MarketTrendIndicatorProps {
  trend: MarketTrendSummary;
}

export function MarketTrendIndicator({ trend }: MarketTrendIndicatorProps) {
  const gradientId = useId();
  const isUp = trend.direction === 'up';
  const strokeColor = isUp ? '#2DD4BF' : '#FB7185';
  const points = trend.historyPoints;

  // Build normalized SVG sparkline coordinates (width 76, height 24)
  const width = 76;
  const height = 24;
  const padX = 3;
  const padY = 3;

  const prices = points.map((p) => p.priceInr);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const span = Math.max(1, maxPrice - minPrice);

  const coords = points.map((point, index) => {
    const x =
      points.length <= 1
        ? width / 2
        : padX + (index / (points.length - 1)) * (width - padX * 2);
    const y =
      height -
      padY -
      ((point.priceInr - minPrice) / span) * (height - padY * 2);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x},${c.y}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L${coords[coords.length - 1].x},${height} L${coords[0].x},${height} Z`
      : '';
  const endCoord = coords[coords.length - 1];

  return (
    <div
      data-testid="market-trend-indicator"
      className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#24324B] bg-[#121B2D]/80 px-3.5 py-2.5 text-left text-xs"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-[#F8FAFC]">Market Trend</span>
          <span className="text-[11px] text-[#94A3B8]">· 30d</span>
        </div>
        <span className="block truncate text-[11px] text-[#94A3B8] tabular-nums">
          Simulated: {formatInr(trend.previousEstimateInr)} →{' '}
          {formatInr(trend.previousEstimateInr + trend.changeInr)}
        </span>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {coords.length >= 2 && (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`30-day simulated price sparkline trending ${trend.direction}`}
            className="overflow-visible shrink-0"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {endCoord && (
              <circle cx={endCoord.x} cy={endCoord.y} r="2.75" fill={strokeColor} />
            )}
          </svg>
        )}

        <div
          className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
            isUp ? 'text-[#2DD4BF]' : 'text-rose-400'
          }`}
        >
          {isUp ? (
            <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <TrendingDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {trend.changePct > 0 ? '+' : ''}
            {trend.changePct.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}
