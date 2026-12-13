import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { LiveNewsResponse, NewsCategory } from '../../server/types';
import { pickLang, useI18n } from '../i18n/index';
import { LanguageCode } from '../i18n/types';
import { syncLiveNewsSchema } from '../utils/seo';
import { formatPublicationTimestamp, formatRelativeTime } from '../utils/timeFormat';
import { trackOutboundSourceClick } from '../utils/thirdPartyScripts';

interface NewsCenterSectionProps {
  data: LiveNewsResponse | null;
  loading: boolean;
  error: string | null;
  useUtc: boolean;
  autoRefreshMinutes: number;
  onChangeAutoRefresh: (minutes: number) => void;
  onManualRefresh: () => void;
  compactMode?: boolean;
  mode?: 'section' | 'page';
}

const NEWS_CATEGORIES: Array<'All' | NewsCategory> = [
  'All',
  'Breaking Developments',
  'World',
  'India',
  'Technology',
  'Artificial Intelligence',
  'Business',
  'Science',
  'Space',
  'Entertainment',
  'Climate',
];

function getNewsCategoryLabel(cat: 'All' | NewsCategory, lang: LanguageCode): string {
  if (lang === 'en') return cat;
  const hiMap: Record<'All' | NewsCategory, string> = {
    All: 'सभी',
    'Breaking Developments': 'ताज़ा घटनाक्रम',
    World: 'विश्व',
    India: 'भारत',
    Technology: 'प्रौद्योगिकी',
    'Artificial Intelligence': 'कृत्रिम बुद्धिमत्ता (AI)',
    Business: 'व्यापार',
    Science: 'विज्ञान',
    Space: 'अंतरिक्ष',
    Entertainment: 'मनोरंजन',
    Climate: 'जलवायु',
  };
  const mrMap: Record<'All' | NewsCategory, string> = {
    All: 'सर्व',
    'Breaking Developments': 'ताज्या घडामोडी',
    World: 'जग',
    India: 'भारत',
    Technology: 'तंत्रज्ञान',
    'Artificial Intelligence': 'कृत्रिम बुद्धिमत्ता (AI)',
    Business: 'व्यवसाय',
    Science: 'विज्ञान',
    Space: 'अंतराळ',
    Entertainment: 'मनोरंजन',
    Climate: 'हवामान',
  };
  return lang === 'hi' ? hiMap[cat] : mrMap[cat];
}

export const NewsCenterSection: React.FC<NewsCenterSectionProps> = ({
  data,
  loading,
  error,
  useUtc,
  autoRefreshMinutes,
  onChangeAutoRefresh,
  onManualRefresh,
  compactMode = false,
  mode = 'section',
}) => {
  const { lang, t } = useI18n();
  const [selectedCat, setSelectedCat] = useState<'All' | NewsCategory>('All');
  const [showSources, setShowSources] = useState(false);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  const filteredItems = useMemo(() => {
    const all = data?.items ?? [];
    if (selectedCat === 'All') return all;
    if (selectedCat === 'Breaking Developments') {
      return all.filter((item) => item.isBreakingEligible);
    }
    return all.filter((item) => item.category === selectedCat);
  }, [data, selectedCat]);

  const visibleItems = compactMode ? filteredItems.slice(0, 6) : filteredItems.slice(0, 18);

  useEffect(() => {
    if (mode !== 'page' || visibleItems.length === 0) return;
    syncLiveNewsSchema(
      visibleItems.map((item) => ({
        headline: item.title,
        url: item.url,
        datePublished: item.publishedAt,
        publisher: item.publisher,
        section: item.category,
        description: item.summary,
      }))
    );
    return () => {
      syncLiveNewsSchema(null);
    };
  }, [mode, visibleItems]);

  return (
    <section id="live-news-center" className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12">
      {/* Header & Refresh Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-5 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1.5">
            {t.newsCenter.kicker}
          </p>
          {mode === 'page' ? (
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
              {t.newsCenter.title}
            </h1>
          ) : (
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
              {t.newsCenter.title}
            </h2>
          )}
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            {t.newsCenter.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="text-slate-600">
            {data?.lastSuccessfulRefresh ? (
              <span>
                {t.newsCenter.lastRefresh}: {formatPublicationTimestamp(data.lastSuccessfulRefresh, useUtc, lang)}
              </span>
            ) : (
              <span>{t.newsCenter.notRefreshed}</span>
            )}
            {data && (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="font-medium text-slate-700 uppercase">{data.status}</span>
                {data.duplicatesRemoved > 0 && (
                  <>
                    {' '}
                    <span aria-hidden="true">·</span>{' '}
                    <span className="tabular-nums">
                      {data.duplicatesRemoved} {t.newsCenter.duplicatesFiltered}
                    </span>
                  </>
                )}
              </>
            )}
          </div>

          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-700">
            <span>{t.newsCenter.autoRefreshLabel}:</span>
            <select
              aria-label={t.newsCenter.autoRefreshLabel}
              value={autoRefreshMinutes}
              onChange={(e) => onChangeAutoRefresh(Number(e.target.value))}
              className="bg-transparent font-medium text-slate-900 focus:outline-none cursor-pointer"
            >
              <option value={0}>{t.newsCenter.offOption}</option>
              <option value={1}>1 {t.newsCenter.everyMinutes}</option>
              <option value={5}>5 {t.newsCenter.everyMinutes}</option>
              <option value={15}>15 {t.newsCenter.everyMinutes}</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => setShowSources((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
            <span>
              {t.newsCenter.sourcesBtn} ({data?.sources.length ?? 0})
            </span>
          </button>

          <button
            type="button"
            onClick={onManualRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{loading ? t.common.refreshing : t.newsCenter.refreshBtn}</span>
          </button>
        </div>
      </div>

      {/* Source Health Transparency Panel */}
      {showSources && data?.sources && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              {t.newsCenter.verifiedSourcesHeading}
            </h3>
            <button
              type="button"
              onClick={() => setShowSources(false)}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              {t.common.close}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {data.sources.map((src) => (
              <div
                key={src.id}
                className="rounded-lg border border-slate-200 bg-white p-3 text-xs"
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>{src.name}</span>
                  <span
                    className={
                      src.status === 'ok'
                        ? 'text-blue-600'
                        : src.status === 'cached'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }
                  >
                    {src.status.toUpperCase()}
                  </span>
                </div>
                <div className="mt-1 text-slate-600">
                  {src.category} · {src.itemCount} {pickLang(lang, 'items', 'लेख', 'बातम्या')}
                </div>
                {src.errorMessage && (
                  <div className="mt-1 text-[11px] text-rose-600 truncate">
                    {src.errorMessage}
                  </div>
                )}
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-500">{t.newsCenter.originalHeadlineNote}</p>
        </div>
      )}

      {/* 10 News Categories Filter Bar */}
      <div
        role="tablist"
        aria-label={pickLang(lang, 'Filter live news by category', 'श्रेणी के अनुसार लाइव समाचार फ़िल्टर करें', 'श्रेणीनुसार थेट बातम्या गाळा')}
        className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1.5 mb-8"
      >
        {NEWS_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCat === cat}
            onClick={() => setSelectedCat(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              selectedCat === cat
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {getNewsCategoryLabel(cat, lang)}
          </button>
        ))}
      </div>

      {/* Error / Empty / Grid */}
      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {error}
        </div>
      )}

      {loading && visibleItems.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-xl border border-slate-200 bg-slate-50 animate-pulse" />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
          <p className="text-sm font-medium text-slate-800">
            {selectedCat === 'Breaking Developments'
              ? pickLang(
                  lang,
                  'No verified stories published within the last 6 hours qualify as Breaking Developments.',
                  'पिछले 6 घंटों में प्रकाशित कोई भी सत्यापित समाचार ताज़ा घटनाक्रम श्रेणी में उपलब्ध नहीं है।',
                  'मागील ६ तासांत प्रसिद्ध झालेली कोणतीही सत्यापित बातमी ताज्या घडामोडी वर्गात उपलब्ध नाही.'
                )
              : t.newsCenter.emptyMsg}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {t.newsCenter.loadingMsg}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const hasThumb = Boolean(item.thumbnailUrl) && !failedThumbIds[item.id];
            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors"
              >
                <div>
                  {hasThumb && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackOutboundSourceClick({
                          publisher: item.publisher,
                          destinationUrl: item.url,
                          location: mode === 'page' ? 'news_center_page' : 'news_center_section',
                        })
                      }
                      className="block aspect-[16/9] w-full overflow-hidden bg-slate-100"
                    >
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedThumbIds((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </a>
                  )}

                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mb-2">
                      <span className="font-semibold text-blue-600">{item.publisher}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getNewsCategoryLabel(item.category, lang)}</span>
                      {item.isBreakingEligible && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-900">
                            {pickLang(lang, 'Recent (<6h)', 'ताज़ा (<6घं)', 'ताजी (<6ता)')}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-semibold leading-snug text-slate-900 group-hover:text-blue-600 transition-colors">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackOutboundSourceClick({
                            publisher: item.publisher,
                            destinationUrl: item.url,
                            location: mode === 'page' ? 'news_center_page' : 'news_center_section',
                          })
                        }
                      >
                        {item.title}
                      </a>
                    </h3>

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 line-clamp-3">
                      {item.summary}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600">
                  <div>
                    <time dateTime={item.publishedAt}>
                      {formatPublicationTimestamp(item.publishedAt, useUtc, lang)}
                    </time>
                    <span className="ml-1.5 text-slate-600">
                      ({formatRelativeTime(item.publishedAt, Date.now(), lang)})
                    </span>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackOutboundSourceClick({
                        publisher: item.publisher,
                        destinationUrl: item.url,
                        location: mode === 'page' ? 'news_center_page' : 'news_center_section',
                      })
                    }
                    aria-label={`${t.common.readStory}: ${item.title} (${item.publisher})`}
                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700 shrink-0"
                  >
                    <span>{t.common.readStory}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
