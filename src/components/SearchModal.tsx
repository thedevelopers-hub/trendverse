import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Clock, Search, TrendingUp, Wrench, X } from 'lucide-react';
import { LiveNewsItem, TrendItem } from '../../server/types';
import { getLocalizedAiTools, getLocalizedArticles } from '../data/localizedContent';
import { pickLang, useI18n } from '../i18n/index';
import { AppRoute, Article, ToolId } from '../types/editorial';
import { formatRelativeTime } from '../utils/timeFormat';
import {
  trackOutboundSourceClick,
  trackSearch,
  trackSearchResultClick,
} from '../utils/thirdPartyScripts';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  articles: Article[];
  liveNews: LiveNewsItem[];
  trends: TrendItem[];
  onNavigate: (route: AppRoute) => void;
}

const TOOL_INDEX: Array<{ id: ToolId; name: string; keywords: string }> = [
  { id: 'word-counter', name: 'Word Counter', keywords: 'words reading time sentences paragraphs density' },
  { id: 'percentage-calculator', name: 'Percentage Calculator', keywords: 'percent ratio discount increase decrease math' },
  { id: 'age-calculator', name: 'Age Calculator', keywords: 'birthday age years months days countdown' },
  { id: 'unit-converter', name: 'Unit Converter', keywords: 'length weight mass temperature celsius fahrenheit data speed' },
  { id: 'text-case-converter', name: 'Text Case Converter', keywords: 'uppercase lowercase title case camel snake kebab' },
  { id: 'character-counter', name: 'Character Counter & SEO Meter', keywords: 'characters bytes utf8 meta title description length' },
];

const RECENT_STORAGE_KEY = 'trendverse_recent_searches';

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  articles,
  liveNews,
  trends,
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'news' | 'articles' | 'trends' | 'ai-tools' | 'utilities'>('all');
  const [dateFilter, setDateFilter] = useState<'any' | '24h' | '7d'>('any');
  const localizedArticles = useMemo(() => getLocalizedArticles(lang, articles), [lang, articles]);
  const localizedAiTools = useMemo(() => getLocalizedAiTools(lang), [lang]);
  const localizedUtilities = useMemo(
    () =>
      TOOL_INDEX.map((tool) => ({
        ...tool,
        name: t.tools.items[tool.id].name,
      })),
    [t]
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const lastTrackedSearchKeyRef = useRef<string>('');

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      window.setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      lastTrackedSearchKeyRef.current = '';
      previousFocusRef.current?.focus?.();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((p) => p.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const normalized = query.trim().toLowerCase();

  const passesDateFilter = (iso: string): boolean => {
    if (dateFilter === 'any') return true;
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) return true;
    const ageHours = (Date.now() - ms) / (1000 * 60 * 60);
    return dateFilter === '24h' ? ageHours <= 24 : ageHours <= 24 * 7;
  };

  const matchingNews = useMemo(() => {
    if (scopeFilter !== 'all' && scopeFilter !== 'news') return [];
    const pool = liveNews.filter((item) => passesDateFilter(item.publishedAt));
    if (!normalized) return pool.slice(0, 4);
    return pool
      .filter(
        (n) =>
          n.title.toLowerCase().includes(normalized) ||
          n.summary.toLowerCase().includes(normalized) ||
          n.publisher.toLowerCase().includes(normalized) ||
          n.category.toLowerCase().includes(normalized)
      )
      .slice(0, 6);
  }, [liveNews, normalized, scopeFilter, dateFilter]);

  const matchingArticles = useMemo(() => {
    if (scopeFilter !== 'all' && scopeFilter !== 'articles') return [];
    const pool = localizedArticles.filter((a) => passesDateFilter(a.publishedAt));
    if (!normalized) return pool.slice(0, 3);
    return pool.filter(
      (a) =>
        a.title.toLowerCase().includes(normalized) ||
        a.summary.toLowerCase().includes(normalized) ||
        a.categoryName.toLowerCase().includes(normalized) ||
        a.labels.some((l) => l.toLowerCase().includes(normalized))
    );
  }, [localizedArticles, normalized, scopeFilter, dateFilter]);

  const matchingTrends = useMemo(() => {
    if (scopeFilter !== 'all' && scopeFilter !== 'trends') return [];
    if (!normalized) return trends.slice(0, 3);
    return trends
      .filter(
        (tr) =>
          tr.query.toLowerCase().includes(normalized) ||
          tr.category.toLowerCase().includes(normalized)
      )
      .slice(0, 5);
  }, [trends, normalized, scopeFilter]);

  const matchingAiTools = useMemo(() => {
    if (scopeFilter !== 'all' && scopeFilter !== 'ai-tools') return [];
    if (!normalized) return localizedAiTools.slice(0, 3);
    return localizedAiTools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(normalized) ||
        tool.category.toLowerCase().includes(normalized) ||
        tool.displayCategory.toLowerCase().includes(normalized) ||
        tool.summary.toLowerCase().includes(normalized)
    ).slice(0, 5);
  }, [localizedAiTools, normalized, scopeFilter]);

  const matchingUtilities = useMemo(() => {
    if (scopeFilter !== 'all' && scopeFilter !== 'utilities') return [];
    if (!normalized) return localizedUtilities.slice(0, 3);
    return localizedUtilities.filter(
      (tool) => tool.name.toLowerCase().includes(normalized) || tool.keywords.includes(normalized)
    );
  }, [localizedUtilities, normalized, scopeFilter]);

  const totalMatches =
    matchingNews.length +
    matchingArticles.length +
    matchingTrends.length +
    matchingAiTools.length +
    matchingUtilities.length;

  const emitSearchOnce = (rawTerm: string) => {
    const clean = rawTerm.trim();
    if (clean.length < 2) return;
    const dedupKey = `${lang}:${scopeFilter}:${dateFilter}:${clean.toLowerCase()}`;
    if (dedupKey === lastTrackedSearchKeyRef.current) return;
    lastTrackedSearchKeyRef.current = dedupKey;
    trackSearch({
      scopeFilter,
      queryLength: clean.length,
      dateFilter,
      resultsCount: totalMatches,
      lang,
    });
  };

  useEffect(() => {
    if (!isOpen || normalized.length < 2) return;
    const timer = window.setTimeout(() => {
      emitSearchOnce(query);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [isOpen, normalized, scopeFilter, dateFilter, totalMatches, lang]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.searchModal.title}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/75 px-4 pt-12 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            recordSearch(query);
            emitSearchOnce(query);
          }}
          className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5"
        >
          <Search className="h-5 w-5 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            aria-label={t.searchModal.placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchModal.placeholder}
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.searchModal.closeBtn}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </form>

        {/* Scope & Date Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap gap-1">
            {(
              [
                ['all', t.searchModal.scopes.all],
                ['news', t.searchModal.scopes.news],
                ['articles', t.searchModal.scopes.articles],
                ['trends', t.searchModal.scopes.trends],
                ['ai-tools', t.searchModal.scopes.aiTools],
                ['utilities', t.searchModal.scopes.utilities],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={scopeFilter === id}
                onClick={() => setScopeFilter(id)}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  scopeFilter === id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 text-slate-600">
            <span>{pickLang(lang, 'Date:', 'तिथि:', 'दिनांक:')}</span>
            <select
              aria-label={pickLang(lang, 'Filter search results by date', 'दिनांक के अनुसार खोज परिणाम फ़िल्टर करें', 'दिनांकानुसार शोध निकाल गाळा')}
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as 'any' | '24h' | '7d')}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:outline-none"
            >
              <option value="any">{t.searchModal.dateFilters.any}</option>
              <option value="24h">{t.searchModal.dateFilters.h24}</option>
              <option value="7d">{t.searchModal.dateFilters.d7}</option>
            </select>
          </label>
        </div>

        <div className="max-h-[68vh] overflow-y-auto p-5 space-y-6">
          {/* Recent Searches */}
          {!normalized && recentSearches.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t.searchModal.recentHeading}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setRecentSearches([]);
                    localStorage.removeItem(RECENT_STORAGE_KEY);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  {t.common.clear}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 hover:border-blue-500 cursor-pointer"
                  >
                    <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {matchingNews.length === 0 &&
            matchingArticles.length === 0 &&
            matchingTrends.length === 0 &&
            matchingAiTools.length === 0 &&
            matchingUtilities.length === 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
                {t.searchModal.emptyMsg}
              </div>
            )}

          {/* Live News Headlines */}
          {matchingNews.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                {t.searchModal.scopes.news}
              </h3>
              <div className="divide-y divide-slate-100">
                {matchingNews.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      recordSearch(query);
                      emitSearchOnce(query);
                      trackSearchResultClick({
                        resultType: 'news',
                        resultId: item.publisher,
                        scopeFilter,
                        contentCategory: item.category,
                        lang,
                      });
                      trackOutboundSourceClick({
                        publisher: item.publisher,
                        destinationUrl: item.url,
                        location: 'search_modal_news',
                        contentCategory: item.category,
                        lang,
                      });
                    }}
                    className="flex items-start justify-between gap-4 py-2.5 px-2 rounded-lg hover:bg-slate-50"
                  >
                    <div>
                      <div className="text-xs text-slate-500">
                        <span className="font-semibold text-blue-600">{item.publisher}</span> ·{' '}
                        {item.category} · {formatRelativeTime(item.publishedAt, Date.now(), lang)}
                      </div>
                      <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Editorial Articles */}
          {matchingArticles.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                {t.searchModal.scopes.articles}
              </h3>
              <div className="divide-y divide-slate-100">
                {matchingArticles.map((article) => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => {
                      recordSearch(query);
                      emitSearchOnce(query);
                      trackSearchResultClick({
                        resultType: 'article',
                        resultId: article.slug,
                        scopeFilter,
                        contentCategory: article.category,
                        lang,
                      });
                      onNavigate({ view: 'article', slug: article.slug });
                      onClose();
                    }}
                    className="flex w-full items-start justify-between gap-4 py-2.5 px-2 text-left rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs text-slate-500">
                        {article.categoryName} · {article.publishedAt}
                      </div>
                      <div className="font-display text-base font-semibold text-slate-900">
                        {article.title}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-blue-600 shrink-0 mt-1" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Trending Topics */}
          {matchingTrends.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                {t.searchModal.scopes.trends}
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {matchingTrends.map((tr) => (
                  <a
                    key={tr.id}
                    href={tr.trendsExploreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      recordSearch(query);
                      emitSearchOnce(query);
                      trackSearchResultClick({
                        resultType: 'trend',
                        resultId: tr.category,
                        scopeFilter,
                        contentCategory: tr.category,
                        lang,
                      });
                      trackOutboundSourceClick({
                        publisher: 'Google Trends',
                        destinationUrl: tr.trendsExploreUrl,
                        location: 'search_modal_trends',
                        contentCategory: tr.category,
                        lang,
                      });
                    }}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs hover:border-blue-500"
                  >
                    <span className="flex items-center gap-2 font-medium text-slate-900">
                      <TrendingUp className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                      {tr.query}
                    </span>
                    <span className="font-mono-tabular text-slate-500">{tr.approxTraffic}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* AI Tools & Free Utilities */}
          {(matchingAiTools.length > 0 || matchingUtilities.length > 0) && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {matchingAiTools.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    {t.searchModal.scopes.aiTools}
                  </h3>
                  <div className="space-y-1.5">
                    {matchingAiTools.map((tool) => (
                      <a
                        key={tool.id}
                        href={tool.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          recordSearch(query);
                          emitSearchOnce(query);
                          trackSearchResultClick({
                            resultType: 'ai-tool',
                            resultId: tool.id,
                            scopeFilter,
                            contentCategory: tool.category,
                            toolName: tool.id,
                            lang,
                          });
                          trackOutboundSourceClick({
                            publisher: tool.name,
                            destinationUrl: tool.officialUrl,
                            location: 'search_modal_ai_tools',
                            contentCategory: tool.category,
                            lang,
                          });
                        }}
                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 hover:border-blue-500"
                      >
                        <span>
                          {tool.name} <span className="text-slate-600">· {tool.displayCategory}</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {matchingUtilities.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    {t.searchModal.scopes.utilities}
                  </h3>
                  <div className="space-y-1.5">
                    {matchingUtilities.map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          recordSearch(query);
                          emitSearchOnce(query);
                          trackSearchResultClick({
                            resultType: 'utility',
                            resultId: tool.id,
                            scopeFilter,
                            contentCategory: 'tools_hub',
                            toolName: tool.id,
                            lang,
                          });
                          onNavigate({ view: 'tools', toolId: tool.id });
                          onClose();
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-xs font-medium text-slate-800 hover:border-blue-500 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Wrench className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                          {tool.name}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
