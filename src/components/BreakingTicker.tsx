import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Radio, RefreshCw } from 'lucide-react';
import { LiveNewsItem } from '../../server/types';
import { formatRelativeTime } from '../utils/timeFormat';
import { useI18n } from '../i18n/index';
import { trackOutboundSourceClick } from '../utils/thirdPartyScripts';

interface BreakingTickerProps {
  items: LiveNewsItem[];
  loading: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

export const BreakingTicker: React.FC<BreakingTickerProps> = ({
  items,
  loading,
  error,
  onRefresh,
}) => {
  const { lang, t } = useI18n();
  const [activeIndex, setActiveIndex] = useState(0);

  const breakingOnly = items.filter((item) => item.isBreakingEligible);
  const tickerItems = (breakingOnly.length > 0 ? breakingOnly : items).slice(0, 8);
  const isRecentBreaking = breakingOnly.length > 0;

  useEffect(() => {
    if (tickerItems.length === 0) {
      setActiveIndex(0);
      return;
    }
    setActiveIndex((prev) => prev % tickerItems.length);
    if (tickerItems.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % tickerItems.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [tickerItems.length]);

  const currentItem = tickerItems[activeIndex % Math.max(1, tickerItems.length)];

  return (
    <div className="bg-[#0b1324] border-b border-white/10 text-white">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-2.5 min-h-[70px] sm:min-h-[44px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-400 whitespace-nowrap shrink-0">
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isRecentBreaking ? t.ticker.breaking : t.ticker.latest}</span>
          </span>

          {loading && tickerItems.length === 0 ? (
            <span className="text-xs text-slate-300 truncate">{t.ticker.syncing}</span>
          ) : currentItem ? (
            <a
              href={currentItem.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackOutboundSourceClick({
                  publisher: currentItem.publisher,
                  destinationUrl: currentItem.url,
                  location: 'breaking_ticker',
                })
              }
              className="group flex items-center gap-2 min-w-0 text-xs sm:text-sm text-slate-100 hover:text-blue-300 transition-colors"
            >
              <span className="truncate font-medium">{currentItem.title}</span>
              <span className="text-xs text-slate-300 whitespace-nowrap shrink-0 hidden md:inline">
                {currentItem.publisher} · {formatRelativeTime(currentItem.publishedAt, Date.now(), lang)}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-blue-400 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <div className="flex items-center gap-2 min-w-0 text-xs text-amber-200">
              <span className="truncate">{error || t.ticker.standby}</span>
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={loading}
                  className="inline-flex items-center gap-1 rounded border border-white/20 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-white/10 shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{t.ticker.retry}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {(tickerItems.length > 1 || (onRefresh && tickerItems.length > 0)) && (
          <div className="flex items-center gap-1.5 shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                aria-label={t.ticker.refreshAria}
                title={t.ticker.refreshAria}
                className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
            )}
            {tickerItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev - 1 + tickerItems.length) % tickerItems.length)
                  }
                  aria-label={t.ticker.prev}
                  className="rounded border border-white/15 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  {t.ticker.prev}
                </button>
                <span className="font-mono-tabular text-[11px] text-slate-300">
                  {(activeIndex % tickerItems.length) + 1}/{tickerItems.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % tickerItems.length)}
                  aria-label={t.ticker.next}
                  className="rounded border border-white/15 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  {t.ticker.next}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
