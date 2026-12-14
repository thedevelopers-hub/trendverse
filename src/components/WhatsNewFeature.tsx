import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BellRing,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { LiveNewsItem, TrendItem } from '../../server/types';
import { getLocalizedArticles, getLocalizedCategories } from '../data/localizedContent';
import { pickLang, useI18n } from '../i18n/index';
import { AppRoute, Article, CategorySlug } from '../types/editorial';
import { routeToUrl } from '../utils/routes';
import { formatPublicationTimestamp, formatRelativeTime } from '../utils/timeFormat';
import {
  computeReadingStreaks,
  computeWeeklyReadingSummary,
  VisitorActivityState,
} from '../utils/visitorActivity';
import {
  getContinueReadingQueue,
  getPersonalizedRecommendations,
  resolveStoredStory,
} from '../utils/readerRecommendations';

interface WhatsNewFeatureProps {
  mode: 'section' | 'page';
  visitorState: VisitorActivityState;
  liveNews: LiveNewsItem[];
  articles: Article[];
  trends: TrendItem[];
  useUtc: boolean;
  onMarkRead: (item: {
    id: string;
    title: string;
    category: string;
    publisher: string;
    url: string;
    isInternalSlug?: string;
  }) => void;
  onToggleSave: (item: {
    id: string;
    title: string;
    category: string;
    publisher: string;
    url: string;
    publishedAt: string;
    isInternalSlug?: string;
  }) => void;
  onToggleFollowCategory?: (category: CategorySlug) => void;
  onClearLocalHistory: () => void;
  onUpdateVisitCheckpoint: () => void;
  onNavigate: (route: AppRoute) => void;
}

type FeedViewTab = 'new' | 'for-you' | 'unread' | 'saved' | 'history';

export const WhatsNewFeature: React.FC<WhatsNewFeatureProps> = ({
  mode,
  visitorState,
  liveNews,
  articles,
  trends,
  useUtc,
  onMarkRead,
  onToggleSave,
  onToggleFollowCategory,
  onClearLocalHistory,
  onUpdateVisitCheckpoint,
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  const [activeTab, setActiveTab] = useState<FeedViewTab>('new');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');

  const localizedArticles = useMemo(() => getLocalizedArticles(lang, articles), [lang, articles]);
  const localizedCategories = useMemo(() => getLocalizedCategories(lang), [lang]);
  const streaks = useMemo(() => computeReadingStreaks(visitorState), [visitorState]);
  const weeklySummary = useMemo(() => computeWeeklyReadingSummary(visitorState), [visitorState]);

  const previousVisitMs = visitorState.previousVisitAt
    ? Date.parse(visitorState.previousVisitAt)
    : null;

  // Merge live RSS dispatches + evergreen updated stories into a unified feed for catch-up
  const unifiedFeed = useMemo(() => {
    const newsRows = liveNews.map((n) => ({
      id: n.id,
      title: n.title,
      category: n.category,
      publisher: n.publisher,
      url: n.url,
      publishedAt: n.publishedAt,
      updatedAt: n.publishedAt,
      isInternalSlug: undefined as string | undefined,
    }));
    const articleRows = localizedArticles.map((a) => ({
      id: a.id,
      title: a.title,
      category: a.categoryName,
      publisher: a.authorName,
      url: routeToUrl({ view: 'article', slug: a.slug }, lang),
      publishedAt: a.publishedAt,
      updatedAt: a.updatedAt,
      isInternalSlug: a.slug,
    }));
    return [...newsRows, ...articleRows].sort(
      (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
    );
  }, [liveNews, localizedArticles, lang]);

  const newStories = useMemo(() => {
    if (!previousVisitMs || Number.isNaN(previousVisitMs)) {
      return unifiedFeed.slice(0, 12);
    }
    return unifiedFeed.filter((item) => {
      const ts = Date.parse(item.updatedAt);
      return !Number.isNaN(ts) && ts > previousVisitMs;
    });
  }, [unifiedFeed, previousVisitMs]);

  const newTrends = useMemo(() => {
    if (!previousVisitMs || Number.isNaN(previousVisitMs)) return trends.slice(0, 4);
    return trends.filter((tr) => Date.parse(tr.publishedAt) > previousVisitMs).slice(0, 6);
  }, [trends, previousVisitMs]);

  const continueQueue = useMemo(
    () =>
      getContinueReadingQueue({
        articles: localizedArticles,
        visitorState,
        lang,
        limit: mode === 'section' ? 2 : 4,
      }),
    [localizedArticles, visitorState, lang, mode]
  );

  const personalizedRecs = useMemo(
    () =>
      getPersonalizedRecommendations({
        articles: localizedArticles,
        visitorState,
        lang,
        limit: mode === 'section' ? 4 : 6,
      }),
    [localizedArticles, visitorState, lang, mode]
  );

  const resolvedSavedItems = useMemo(
    () =>
      visitorState.savedItems.map((saved) => ({
        raw: saved,
        resolved: resolveStoredStory(saved, localizedArticles, visitorState, lang),
      })),
    [visitorState, localizedArticles, lang]
  );

  const resolvedHistoryItems = useMemo(
    () =>
      visitorState.readingHistory.map((h) => ({
        raw: h,
        resolved: resolveStoredStory(h, localizedArticles, visitorState, lang),
      })),
    [visitorState, localizedArticles, lang]
  );

  const recentlyUpdatedExplainers = useMemo(() => {
    return [...localizedArticles]
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      .slice(0, 3);
  }, [localizedArticles]);

  const categoriesAvailable = useMemo(() => {
    const set = new Set<string>(['All']);
    unifiedFeed.forEach((i) => set.add(i.category));
    return Array.from(set).slice(0, 10);
  }, [unifiedFeed]);

  const displayedStories = useMemo(() => {
    const source =
      activeTab === 'new'
        ? newStories.length > 0
          ? newStories
          : unifiedFeed.slice(0, 12)
        : unifiedFeed;

    return source
      .filter((item) => catFilter === 'All' || item.category === catFilter)
      .filter((item) => {
        const isRead = Boolean(visitorState.readMap[item.id]);
        if (activeTab === 'unread') return !isRead;
        if (readFilter === 'unread') return !isRead;
        if (readFilter === 'read') return isRead;
        return true;
      })
      .slice(0, mode === 'section' ? 6 : 24);
  }, [activeTab, newStories, unifiedFeed, catFilter, readFilter, visitorState.readMap, mode]);

  const savedIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const s of visitorState.savedItems) {
      set.add(s.id);
      if (s.isInternalSlug) set.add(s.isInternalSlug);
    }
    return set;
  }, [visitorState.savedItems]);

  return (
    <section
      id="whats-new-section"
      aria-label={t.whatsNew.kicker}
      className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12"
    >
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
        {/* Top Greeting Banner: First Visit vs Returning Visit */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between border-b border-slate-200 pb-6 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-2">
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>{t.whatsNew.title}</span>
            </div>

            {visitorState.isReturningVisitor ? (
              <>
                {mode === 'page' ? (
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
                    {t.whatsNew.kicker}
                  </h1>
                ) : (
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
                    {t.whatsNew.kicker}
                  </h2>
                )}
                <p className="mt-1.5 text-sm text-slate-600">
                  {pickLang(lang, 'Last checkpoint:', 'पिछला विज़िट:', 'मागील भेट:')}{' '}
                  <strong>
                    {visitorState.previousVisitAt
                      ? formatPublicationTimestamp(visitorState.previousVisitAt, useUtc, lang)
                      : pickLang(lang, 'earlier', 'पहले', 'पूर्वी')}
                  </strong>{' '}
                  · <span className="font-mono-tabular font-semibold text-blue-600">{newStories.length}</span>{' '}
                  {pickLang(lang, 'new stories', 'नए समाचार', 'नव्या बातम्या')},{' '}
                  <span className="font-mono-tabular font-semibold text-slate-900">{newTrends.length}</span>{' '}
                  {pickLang(lang, 'trending signals', 'ट्रेंडिंग विषय', 'ट्रेंडिंग विषय')},{' '}
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {visitorState.savedItems.length}
                  </span>{' '}
                  {t.whatsNew.savedBtn}
                </p>
              </>
            ) : (
              <>
                {mode === 'page' ? (
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
                    {t.whatsNew.kicker}
                  </h1>
                ) : (
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
                    {t.whatsNew.kicker}
                  </h2>
                )}
                <p className="mt-1.5 text-sm text-slate-600">{t.whatsNew.subtitle}</p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'blogger-hub' })}
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
            >
              {pickLang(
                lang,
                `Insights · ${streaks.currentStreakDays}d streak · ${weeklySummary.uniqueStoriesThisWeek}/${weeklySummary.weeklyGoalTarget}`,
                `इनसाइट्स · ${streaks.currentStreakDays} दिन स्ट्रीक · ${weeklySummary.uniqueStoriesThisWeek}/${weeklySummary.weeklyGoalTarget}`,
                `आकडेवारी · ${streaks.currentStreakDays} दिवस स्ट्रीक · ${weeklySummary.uniqueStoriesThisWeek}/${weeklySummary.weeklyGoalTarget}`
              )}
            </button>
            <button
              type="button"
              onClick={onUpdateVisitCheckpoint}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {t.whatsNew.markCheckpointBtn}
            </button>
            <button
              type="button"
              onClick={onClearLocalHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.whatsNew.clearHistoryBtn}</span>
            </button>
            {mode === 'section' && (
              <a
                href={routeToUrl({ view: 'whats-new' }, lang)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onNavigate({ view: 'whats-new' });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <span>{t.whatsNew.title}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Continue Reading Strip (Only appears naturally when visitor has active partially read articles) */}
        {continueQueue.length > 0 && (
          <div className="mb-6 rounded-xl border border-blue-200/80 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700 mb-3">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {pickLang(lang, 'Continue Reading', 'पढ़ना जारी रखें', 'वाचन सुरू ठेवा')}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {continueQueue.map(({ article, progress }) => (
                <a
                  key={article.id}
                  href={routeToUrl({ view: 'article', slug: article.slug }, lang)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    onNavigate({ view: 'article', slug: article.slug });
                  }}
                  className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-3 hover:border-blue-500 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 mb-1">
                      <span className="font-semibold text-blue-700">{article.categoryName}</span>
                      <span className="font-mono-tabular font-semibold text-slate-800">
                        {progress.scrollPct}%
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 line-clamp-1">
                      {article.title}
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-blue-600"
                      style={{ width: `${progress.scrollPct}%` }}
                    />
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Navigation Tabs + Category / Read Filters */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-6">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-200/70 p-1">
            {[
              {
                id: 'new' as const,
                label: `${t.whatsNew.tabNew} (${visitorState.isReturningVisitor ? newStories.length : unifiedFeed.length})`,
              },
              {
                id: 'for-you' as const,
                label: `${pickLang(lang, 'For You', 'आपके लिए', 'तुमच्यासाठी')} (${personalizedRecs.length})`,
              },
              {
                id: 'unread' as const,
                label: `${t.whatsNew.tabUnread} (${unifiedFeed.filter((i) => !visitorState.readMap[i.id]).length})`,
              },
              {
                id: 'saved' as const,
                label: `${t.whatsNew.tabSaved} (${visitorState.savedItems.length})`,
              },
              {
                id: 'history' as const,
                label: `${t.whatsNew.tabHistory} (${visitorState.readingHistory.length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {(activeTab === 'new' || activeTab === 'unread') && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label="Filter updates by category"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                {categoriesAvailable.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? t.common.all : c}
                  </option>
                ))}
              </select>

              {activeTab === 'new' && (
                <select
                  aria-label={t.whatsNew.tabUnread}
                  value={readFilter}
                  onChange={(e) => setReadFilter(e.target.value as 'all' | 'unread' | 'read')}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  <option value="all">{t.common.all}</option>
                  <option value="unread">{pickLang(lang, 'Unread Only', 'केवल अपठित', 'फक्त न वाचलेले')}</option>
                  <option value="read">{pickLang(lang, 'Read Only', 'केवल पठित', 'फक्त वाचलेले')}</option>
                </select>
              )}
            </div>
          )}
        </div>

        {/* Personalized Recommendations & Followed Topics Tab */}
        {activeTab === 'for-you' && (
          <div className="space-y-6">
            {/* Topic / Desk Follow Selector */}
            {onToggleFollowCategory && (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
                    <Sparkles className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                    <span>
                      {pickLang(
                        lang,
                        'Follow Editorial Topics (Stored Locally)',
                        'संपादकीय विषय फ़ॉलो करें (ब्राउज़र में सुरक्षित)',
                        'संपादकीय विषय फॉलो करा (ब्राउझरमध्ये जतन)'
                      )}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {visitorState.followedCategories.length}{' '}
                    {pickLang(lang, 'followed', 'अनुसरित', 'फॉलो केलेले')}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {localizedCategories.map((cat) => {
                    const followed = visitorState.followedCategories.includes(cat.slug);
                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        aria-pressed={followed}
                        onClick={() => onToggleFollowCategory(cat.slug)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          followed
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {followed ? (
                          <BellRing className="h-3 w-3 text-blue-600" aria-hidden="true" />
                        ) : (
                          <Bell className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {personalizedRecs.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                {t.whatsNew.emptyTab}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {personalizedRecs.map(({ article, reasonText, progressPct }) => {
                  const isSaved = savedIdSet.has(article.id) || savedIdSet.has(article.slug);
                  const articleUrl = routeToUrl({ view: 'article', slug: article.slug }, lang);
                  return (
                    <article
                      key={article.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 mb-1.5">
                          <span className="font-semibold text-blue-600">
                            {article.categoryName} · {article.readTimeMinutes} {t.common.minRead}
                          </span>
                          {progressPct >= 5 && (
                            <span className="font-mono-tabular font-semibold text-blue-700">
                              {progressPct}%
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-base font-semibold text-slate-900 leading-snug">
                          <a
                            href={articleUrl}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                              e.preventDefault();
                              onNavigate({ view: 'article', slug: article.slug });
                            }}
                            className="hover:text-blue-600 cursor-pointer"
                          >
                            {article.title}
                          </a>
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-600">{reasonText}</p>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                        <a
                          href={articleUrl}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            onNavigate({ view: 'article', slug: article.slug });
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          <span>
                            {progressPct >= 5 && progressPct < 95
                              ? pickLang(lang, 'Continue Reading', 'पढ़ना जारी रखें', 'वाचन सुरू ठेवा')
                              : t.common.readExplainer}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>

                        <button
                          type="button"
                          onClick={() =>
                            onToggleSave({
                              id: article.id,
                              title: article.title,
                              category: article.categoryName,
                              publisher: article.authorName,
                              url: articleUrl,
                              publishedAt: article.publishedAt,
                              isInternalSlug: article.slug,
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            isSaved
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{isSaved ? t.whatsNew.savedBtn : t.whatsNew.saveBtn}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Main New / Unread Tab Content */}
        {(activeTab === 'new' || activeTab === 'unread') && (
          <div className="space-y-6">
            {displayedStories.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                {t.whatsNew.emptyTab}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {displayedStories.map((item) => {
                  const isRead = Boolean(visitorState.readMap[item.id]);
                  const isSaved =
                    savedIdSet.has(item.id) ||
                    (item.isInternalSlug ? savedIdSet.has(item.isInternalSlug) : false);
                  const progPct = item.isInternalSlug
                    ? visitorState.articleProgress[item.isInternalSlug]?.scrollPct ?? 0
                    : 0;

                  return (
                    <article
                      key={item.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between transition-colors ${
                        isRead
                          ? 'border-slate-200 bg-slate-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 mb-1.5">
                          <span>
                            <strong className="text-blue-600">{item.publisher}</strong> ·{' '}
                            {item.category}
                          </span>
                          <span>
                            {progPct >= 5 && progPct < 95
                              ? `${progPct}% · `
                              : isRead
                              ? `${pickLang(lang, 'Read', 'पठित', 'वाचले')} · `
                              : `${pickLang(lang, 'Unread', 'अपठित', 'न वाचलेले')} · `}
                            {formatRelativeTime(item.updatedAt, Date.now(), lang)}
                          </span>
                        </div>

                        <h3 className="font-display text-base font-semibold text-slate-900 leading-snug">
                          {item.isInternalSlug ? (
                            <a
                              href={item.url}
                              onClick={(e) => {
                                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                                e.preventDefault();
                                onMarkRead(item);
                                onNavigate({ view: 'article', slug: item.isInternalSlug! });
                              }}
                              className="text-left hover:text-blue-600 cursor-pointer"
                            >
                              {item.title}
                            </a>
                          ) : (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => onMarkRead(item)}
                              className="hover:text-blue-600"
                            >
                              {item.title}
                            </a>
                          )}
                        </h3>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onMarkRead(item)}
                            disabled={isRead}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                            <span>
                              {isRead
                                ? pickLang(lang, 'Read', 'पठित', 'वाचले')
                                : pickLang(lang, 'Mark Read', 'पठित चिह्नित करें', 'वाचलेले चिन्हांकित करा')}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleSave(item)}
                            className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                              isSaved
                                ? 'border-blue-600 bg-blue-50 text-blue-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isSaved ? t.whatsNew.savedBtn : t.whatsNew.saveBtn}</span>
                          </button>
                        </div>

                        {!item.isInternalSlug && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onMarkRead(item)}
                            aria-label={`${t.common.readStory}: ${item.title}`}
                            className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                          >
                            <span>{t.common.readStory}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  {t.newsCenter.radarTitle}
                </h3>
                {newTrends.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.newsCenter.radarEmpty}</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {newTrends.map((trend) => (
                      <li key={trend.id} className="flex items-center justify-between gap-2">
                        <a
                          href={trend.trendsExploreUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-slate-900 hover:text-blue-600"
                        >
                          {trend.query}
                        </a>
                        <span className="font-mono-tabular text-slate-500">{trend.approxTraffic}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">
                  {t.article.relatedHeading}
                </h3>
                <ul className="space-y-2 text-xs">
                  {recentlyUpdatedExplainers.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3">
                      <a
                        href={routeToUrl({ view: 'article', slug: a.slug }, lang)}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                          e.preventDefault();
                          onNavigate({ view: 'article', slug: a.slug });
                        }}
                        className="text-left font-medium text-slate-900 hover:text-blue-600 truncate cursor-pointer"
                      >
                        {a.title}
                      </a>
                      <span className="font-mono-tabular text-slate-600 shrink-0">
                        {a.updatedAt}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Saved Articles Tab (Multilingual Live Resolution + Graceful Missing Handling) */}
        {activeTab === 'saved' && (
          <div>
            {resolvedSavedItems.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                <p>{t.whatsNew.emptyTab}</p>
                <p className="mt-1.5 text-xs text-slate-500">
                  {pickLang(
                    lang,
                    'Use the Save button on any article or news dispatch to build a local reading list.',
                    'स्थानीय पठन सूची बनाने के लिए किसी भी लेख या समाचार पर सहेजें बटन का उपयोग करें।',
                    'स्थानिक वाचन यादी तयार करण्यासाठी कोणत्याही लेखावरील जतन करा बटणावर क्लिक करा.'
                  )}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {resolvedSavedItems.map(({ raw, resolved }) => (
                  <div
                    key={raw.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                        <span>
                          <strong className="text-blue-600">{resolved.publisher}</strong> ·{' '}
                          {resolved.categoryName} · {t.whatsNew.savedBtn}{' '}
                          {formatRelativeTime(raw.savedAt, Date.now(), lang)}
                        </span>
                        {resolved.progressPct >= 5 && (
                          <span className="font-mono-tabular font-semibold text-blue-700">
                            {resolved.progressPct}%
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {!resolved.isAvailable ? (
                          <span className="text-slate-500">
                            {resolved.title} ({pickLang(lang, 'Unavailable in current feed', 'वर्तमान फ़ीड में उपलब्ध नहीं', 'सध्याच्या फीडमध्ये अनुपलब्ध')})
                          </span>
                        ) : resolved.route ? (
                          <a
                            href={resolved.url}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                              e.preventDefault();
                              onNavigate(resolved.route!);
                            }}
                            className="text-left hover:text-blue-600 cursor-pointer"
                          >
                            {resolved.title}
                          </a>
                        ) : (
                          <a
                            href={resolved.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-blue-600"
                          >
                            {resolved.title}
                          </a>
                        )}
                      </h3>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => onToggleSave(raw)}
                        className="text-rose-600 hover:underline cursor-pointer"
                      >
                        {t.common.clear}
                      </button>
                      {resolved.isAvailable && (
                        resolved.route ? (
                          <a
                            href={resolved.url}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                              e.preventDefault();
                              onNavigate(resolved.route!);
                            }}
                            className="font-semibold text-blue-600 hover:underline cursor-pointer"
                          >
                            {resolved.progressPct >= 5 && resolved.progressPct < 95
                              ? pickLang(lang, 'Continue Reading →', 'पढ़ना जारी रखें →', 'वाचन सुरू ठेवा →')
                              : `${t.common.readStory} →`}
                          </a>
                        ) : (
                          <a
                            href={resolved.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${t.common.readStory}: ${resolved.title}`}
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            {t.common.readStory} →
                          </a>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Reading History Tab (Interactive Clickable History + Progress + Multilingual Resolution) */}
        {activeTab === 'history' && (
          <div>
            {resolvedHistoryItems.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                <p>{t.whatsNew.emptyTab}</p>
                <p className="mt-1.5 text-xs text-slate-500">
                  {pickLang(
                    lang,
                    'Articles and news updates you open appear here automatically for quick recall.',
                    'आपके द्वारा खोले गए लेख और समाचार त्वरित संदर्भ के लिए स्वतः यहाँ सहेजे जाते हैं।',
                    'तुम्ही उघडलेले लेख व बातम्या सहज संदर्भासाठी येथे आपोआप नोंदवल्या जातात.'
                  )}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                {resolvedHistoryItems.map(({ raw, resolved }) => {
                  const isSaved =
                    savedIdSet.has(raw.id) ||
                    (raw.isInternalSlug ? savedIdSet.has(raw.isInternalSlug) : false);
                  return (
                    <div
                      key={`${raw.id}-${raw.readAt}`}
                      className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-600 flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-blue-700">{resolved.publisher}</span>
                          <span aria-hidden="true">·</span>
                          <span>{resolved.categoryName}</span>
                          {resolved.progressPct >= 5 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular font-semibold text-slate-800">
                                {resolved.progressPct >= 95
                                  ? pickLang(lang, 'Completed', 'पूर्ण', 'पूर्ण')
                                  : `${resolved.progressPct}%`}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-slate-900 mt-0.5">
                          {!resolved.isAvailable ? (
                            <span className="text-slate-500">{resolved.title}</span>
                          ) : resolved.route ? (
                            <a
                              href={resolved.url}
                              onClick={(e) => {
                                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                                e.preventDefault();
                                onNavigate(resolved.route!);
                              }}
                              className="hover:text-blue-600 cursor-pointer"
                            >
                              {resolved.title}
                            </a>
                          ) : (
                            <a
                              href={resolved.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-blue-600"
                            >
                              {resolved.title}
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleSave({
                              id: raw.id,
                              title: resolved.title,
                              category: resolved.categoryName,
                              publisher: resolved.publisher,
                              url: resolved.url,
                              publishedAt: raw.readAt,
                              isInternalSlug: raw.isInternalSlug,
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                            isSaved
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Bookmark className="h-3 w-3" aria-hidden="true" />
                          <span>{isSaved ? t.whatsNew.savedBtn : t.whatsNew.saveBtn}</span>
                        </button>
                        <span className="text-slate-600 whitespace-nowrap">
                          {formatPublicationTimestamp(raw.readAt, useUtc, lang)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Anonymous Privacy Guarantee */}
        <div className="mt-6 pt-4 border-t border-slate-200 flex items-start gap-2 text-xs text-slate-500">
          <Shield className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t.whatsNew.privacyNote}</span>
        </div>
      </div>
    </section>
  );
};
