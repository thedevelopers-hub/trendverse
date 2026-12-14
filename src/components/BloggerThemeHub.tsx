import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  Flame,
  RefreshCw,
  Shield,
  Target,
  Trash2,
} from 'lucide-react';
import bloggerXmlSource from '../../blogger/trendverse-theme.xml?raw';
import { AppRoute, Article, CategorySlug, EditorialDraft } from '../types/editorial';
import { EVERGREEN_ARTICLE_SUMMARIES } from '../data/articleSummaries';
import { getLocalizedCategories, getLocalizedWorkflowSteps } from '../data/localizedContent';
import {
  AI_REFERRAL_SOURCES,
  CONTENT_OPPORTUNITY_TOPICS,
  GA4_KEY_EVENT_SPECS,
  getLiveContentOpportunityMatrix,
  getLocalSeoInventorySummary,
  GOOGLE_DISCOVER_READINESS_ITEMS,
  GSC_SETUP_CHECKLIST,
  LANGUAGE_GROWTH_TRACKS,
  MULTILINGUAL_GA4_REPORTING_SPECS,
  PRIORITY_COUNTRY_FRAMEWORKS,
} from '../data/growthFramework';
import { pickLang, useI18n } from '../i18n/index';
import { fetchIntegrationsHealth, IntegrationsHealth } from '../services/newsroomApi';
import { trackFormSubmit } from '../utils/thirdPartyScripts';
import {
  EditorialQualityReport,
  evaluateEditorialQuality,
} from '../utils/editorialQuality';
import {
  DEFAULT_READER_PREFS,
  DEFAULT_READING_GOAL,
  ReadingGoalConfig,
  VisitorActivityState,
} from '../utils/visitorActivity';
import { getLocalReaderIntelligenceSnapshot } from '../utils/readerRecommendations';
import { routeToUrl } from '../utils/routes';

interface BloggerThemeHubProps {
  connectedBlogUrl: string;
  connectedBlogTitle: string | null;
  feedLoading: boolean;
  feedError: string | null;
  drafts: EditorialDraft[];
  visitorState?: VisitorActivityState;
  articles?: Article[];
  onUpdateReadingGoal?: (patch: Partial<ReadingGoalConfig>) => void;
  onToggleFollowCategory?: (category: CategorySlug) => void;
  onClearLocalHistory?: () => void;
  onApproveDraft: (id: string) => void;
  onRemoveDraft: (id: string) => void;
  onConnectBlog: (url: string) => Promise<void>;
  onResetFeed: () => void;
  onNavigate: (route: AppRoute) => void;
}

type HubTab =
  | 'reader-intelligence'
  | 'growth-seo'
  | 'architecture'
  | 'blogger-xml'
  | 'draft-queue'
  | 'workflow'
  | 'seo-adsense'
  | 'testing';

const FALLBACK_VISITOR_STATE: VisitorActivityState = {
  isReturningVisitor: false,
  firstVisitAt: '',
  previousVisitAt: null,
  currentVisitAt: '',
  readMap: {},
  savedItems: [],
  readingHistory: [],
  articleProgress: {},
  followedCategories: [],
  readerPrefs: DEFAULT_READER_PREFS,
  readingGoal: DEFAULT_READING_GOAL,
  dailyReadLog: [],
};

export const BloggerThemeHub: React.FC<BloggerThemeHubProps> = ({
  connectedBlogUrl,
  connectedBlogTitle,
  feedLoading,
  feedError,
  drafts,
  visitorState = FALLBACK_VISITOR_STATE,
  articles = EVERGREEN_ARTICLE_SUMMARIES,
  onUpdateReadingGoal,
  onToggleFollowCategory,
  onClearLocalHistory,
  onApproveDraft,
  onRemoveDraft,
  onConnectBlog,
  onResetFeed,
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  const [activeTab, setActiveTab] = useState<HubTab>('reader-intelligence');
  const [topicTierFilter, setTopicTierFilter] = useState<
    'All' | 'Core Pillar' | 'Growth Expansion' | 'Evergreen Utility'
  >('All');
  const [blogUrlInput, setBlogUrlInput] = useState(connectedBlogUrl || '');
  const [copiedXml, setCopiedXml] = useState(false);
  const [copiedDraftId, setCopiedDraftId] = useState<string | null>(null);
  const [health, setHealth] = useState<IntegrationsHealth | null>(null);
  const [qualityReport, setQualityReport] = useState<EditorialQualityReport | null>(null);
  const workflowSteps = getLocalizedWorkflowSteps(lang);
  const seoInventory = getLocalSeoInventorySummary();
  const localizedCategories = useMemo(() => getLocalizedCategories(lang), [lang]);
  const readerSnapshot = useMemo(
    () => getLocalReaderIntelligenceSnapshot(articles, visitorState, lang),
    [articles, visitorState, lang]
  );
  const liveOpportunityRows = useMemo(
    () => getLiveContentOpportunityMatrix(qualityReport?.articles),
    [qualityReport]
  );
  const filteredTopics =
    topicTierFilter === 'All'
      ? liveOpportunityRows
      : liveOpportunityRows.filter((item) => item.priorityTier === topicTierFilter);

  useEffect(() => {
    fetchIntegrationsHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    if (activeTab !== 'growth-seo' || qualityReport) return;
    Promise.all([import('../data/articlesHi'), import('../data/articlesMr')])
      .then(([hiMod, mrMod]) => {
        setQualityReport(evaluateEditorialQuality(hiMod.ARTICLES_HI, mrMod.ARTICLES_MR));
      })
      .catch(() => {
        setQualityReport(evaluateEditorialQuality());
      });
  }, [activeTab, qualityReport]);

  const handleDownloadXml = () => {
    const blob = new Blob([bloggerXmlSource], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trendverse-theme.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyXml = async () => {
    try {
      await navigator.clipboard.writeText(bloggerXmlSource);
      setCopiedXml(true);
      window.setTimeout(() => setCopiedXml(false), 2000);
    } catch {
      setCopiedXml(false);
    }
  };

  const handleCopyBloggerHtml = async (draft: EditorialDraft) => {
    const html = [
      `<h2>${draft.headline}</h2>`,
      `<p><strong>Category:</strong> ${draft.category}</p>`,
      `<p>${draft.summary}</p>`,
      `<h3>Why It Matters</h3>`,
      `<p>${draft.whyItMatters}</p>`,
      `<h3>Primary Source</h3>`,
      `<p><a href="${draft.sourceUrl}" rel="noopener noreferrer" target="_blank">${draft.sourceName}</a></p>`,
    ].join('\n');
    await navigator.clipboard.writeText(html);
    setCopiedDraftId(draft.id);
    window.setTimeout(() => setCopiedDraftId(null), 2000);
  };

  const handleFeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (blogUrlInput.trim()) {
      trackFormSubmit({ formName: 'connect_blogger_feed', formLocation: 'blogger_hub' });
    }
    void onConnectBlog(blogUrlInput);
  };

  return (
    <div>
      <section className="bg-[#0b1324] text-white border-b border-white/10 py-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-400 mb-3">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'home' })}
              className="hover:text-white cursor-pointer"
            >
              {t.common.home}
            </button>{' '}
            / <span className="text-slate-200">{t.seoRoutes.bloggerHubTitle}</span>
          </nav>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            {pickLang(
              lang,
              'Blogger Integration, Editorial Draft Queue & Architecture',
              'ब्लॉगर एकीकरण, संपादकीय ड्राफ्ट कतार और आर्किटेक्चर',
              'ब्लॉगर एकत्रीकरण, संपादकीय मसुदा रांग आणि आर्किटेक्चर'
            )}
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-300">
            {t.seoRoutes.bloggerHubDescription}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 space-y-8">
        {/* Live Blogger Feed Connector */}
        <section className="rounded-xl border border-slate-200 bg-slate-50 p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Live Blogger Feed Connector
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Connect any public Blogger or custom Blogspot domain to load live posts, labels,
                thumbnails, and pagination directly into TRENDVERSE via Blogger&apos;s public
                JSON-in-Script feed.
              </p>
              {connectedBlogTitle && (
                <p className="mt-2 text-xs font-semibold text-blue-600">
                  Active Feed: {connectedBlogTitle}
                </p>
              )}
              {feedError && (
                <p role="alert" className="mt-2 text-xs font-medium text-amber-700">
                  {feedError}
                </p>
              )}
            </div>

            <form onSubmit={handleFeedSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label htmlFor="blogger-url-input" className="sr-only">
                Public Blogger URL
              </label>
              <input
                id="blogger-url-input"
                type="url"
                value={blogUrlInput}
                onChange={(e) => setBlogUrlInput(e.target.value)}
                placeholder="https://yourblog.blogspot.com"
                className="w-full sm:w-72 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={feedLoading}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${feedLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{feedLoading ? 'Connecting...' : 'Connect Feed'}</span>
              </button>
              {connectedBlogTitle && (
                <button
                  type="button"
                  onClick={() => {
                    setBlogUrlInput('');
                    onResetFeed();
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                >
                  Use Built-in Library
                </button>
              )}
            </form>
          </div>
        </section>

        {/* Modular Backend Integration Status */}
        {health && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">RSS News Adapters</div>
              <div className="mt-1 font-mono-tabular text-xl font-semibold text-slate-900">
                {health.rssFeedCount} active feeds
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Google Trends RSS</div>
              <div className="mt-1 font-mono-tabular text-xl font-semibold text-slate-900">
                {health.trendRegionsCount} regions
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Server Gemini Adapter</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {health.geminiServerConfigured ? 'Configured (Server-side)' : 'Awaiting GEMINI_API_KEY'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">NASA Space Feed</div>
              <div className="mt-1 text-sm font-semibold text-blue-600">
                {health.nasaFeedActive ? 'Connected' : 'Standby'}
              </div>
            </div>
          </section>
        )}

        {/* Deliverable Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Platform documentation and reader intelligence sections"
          className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1.5"
        >
          {[
            {
              id: 'reader-intelligence' as const,
              label: pickLang(
                lang,
                'Reader Intelligence',
                'पाठक इनसाइट्स',
                'वाचक आकडेवारी'
              ),
            },
            { id: 'growth-seo' as const, label: 'Growth & Search Console' },
            { id: 'architecture' as const, label: 'Architecture & Design' },
            { id: 'draft-queue' as const, label: `Human Draft Queue (${drafts.length})` },
            { id: 'blogger-xml' as const, label: 'Blogger XML Theme' },
            { id: 'workflow' as const, label: '9-Step AI Workflow' },
            { id: 'seo-adsense' as const, label: 'SEO & AdSense' },
            { id: 'testing' as const, label: 'Setup & Testing' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 0: Privacy-First Reader Intelligence Dashboard */}
        {activeTab === 'reader-intelligence' && (
          <div className="space-y-6">
            {/* Local Privacy Guarantee Banner */}
            <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    {pickLang(
                      lang,
                      'Reader Intelligence Dashboard (100% Browser-Local)',
                      'पाठक बुद्धिमत्ता डैशबोर्ड (पूर्णतः ब्राउज़र-स्थानीय)',
                      'वाचक बुद्धिमत्ता डॅशबोर्ड (१००% ब्राउझर-स्थानिक)'
                    )}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {pickLang(
                      lang,
                      'Reading streaks, rolling 7-day summaries, weekly targets, followed topics, and recommendations are computed directly in localStorage. Private reading history is never sent to GA4 or external servers.',
                      'पठन स्ट्रीक, 7-दिवसीय सारांश, साप्ताहिक लक्ष्य और अनुसरण किए गए विषय केवल आपके ब्राउज़र में सहेजे जाते हैं। निजी पठन इतिहास कभी बाहर नहीं भेजा जाता।',
                      'वाचन स्ट्रीक, ७-दिवसांचा सारांश, साप्ताहिक उद्दिष्टे आणि फॉलो केलेले विषय फक्त तुमच्या ब्राउझरमध्ये जतन केले जातात.'
                    )}
                  </p>
                </div>
              </div>
              {onClearLocalHistory && (
                <button
                  type="button"
                  onClick={onClearLocalHistory}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.whatsNew.clearHistoryBtn}</span>
                </button>
              )}
            </section>

            {/* 4 Key Local Metrics Cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{pickLang(lang, 'Reading Streak', 'पठन स्ट्रीक', 'वाचन स्ट्रीक')}</span>
                  <Flame className="h-4 w-4 text-amber-600" aria-hidden="true" />
                </div>
                <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                  {readerSnapshot.streaks.currentStreakDays}{' '}
                  <span className="text-sm font-normal text-slate-500">
                    {pickLang(lang, 'days', 'दिन', 'दिवस')}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {pickLang(
                    lang,
                    `Longest: ${readerSnapshot.streaks.longestStreakDays}d · Active days: ${readerSnapshot.streaks.totalActiveDays}`,
                    `सर्वोच्च: ${readerSnapshot.streaks.longestStreakDays} दिन · सक्रिय दिन: ${readerSnapshot.streaks.totalActiveDays}`,
                    `सर्वोच्च: ${readerSnapshot.streaks.longestStreakDays} दि. · सक्रिय: ${readerSnapshot.streaks.totalActiveDays}`
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{pickLang(lang, '7-Day Weekly Goal', 'साप्ताहिक लक्ष्य', 'साप्ताहिक ध्येय')}</span>
                  <Target className="h-4 w-4 text-blue-600" aria-hidden="true" />
                </div>
                <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                  {readerSnapshot.weeklySummary.uniqueStoriesThisWeek} /{' '}
                  {readerSnapshot.weeklySummary.weeklyGoalTarget}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-blue-600 transition-[width] duration-200"
                    style={{ width: `${readerSnapshot.weeklySummary.goalProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{pickLang(lang, 'Weekly Reading Volume', 'साप्ताहिक पठन समय', 'साप्ताहिक वाचन')}</span>
                  <BookOpen className="h-4 w-4 text-blue-600" aria-hidden="true" />
                </div>
                <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                  ~{readerSnapshot.weeklySummary.estimatedMinutesThisWeek}{' '}
                  <span className="text-sm font-normal text-slate-500">min</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {pickLang(
                    lang,
                    `Completed: ${readerSnapshot.completedExplainersCount} · In progress: ${readerSnapshot.inProgressCount}`,
                    `पूर्ण: ${readerSnapshot.completedExplainersCount} · जारी: ${readerSnapshot.inProgressCount}`,
                    `पूर्ण: ${readerSnapshot.completedExplainersCount} · सुरू: ${readerSnapshot.inProgressCount}`
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">
                  {pickLang(lang, 'Saved & Followed Desks', 'सहेजे गए व विषय', 'जतन व विषय')}
                </div>
                <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                  {readerSnapshot.savedCount}{' '}
                  <span className="text-sm font-normal text-slate-500">
                    {pickLang(lang, 'saved', 'सहेजे गए', 'जतन')}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {pickLang(
                    lang,
                    `Following ${readerSnapshot.followedCount} / ${localizedCategories.length} desks`,
                    `${readerSnapshot.followedCount} / ${localizedCategories.length} विषय अनुसरित`,
                    `${readerSnapshot.followedCount} / ${localizedCategories.length} विषय फॉलो`
                  )}
                </div>
              </div>
            </section>

            {/* 7-Day Activity Breakdown + Goal Customizer */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-slate-900">
                      {pickLang(
                        lang,
                        'Rolling 7-Day Reading Activity',
                        'पिछले 7 दिनों की पठन गतिविधि',
                        'मागील ७ दिवसांचा वाचन आढावा'
                      )}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {readerSnapshot.weeklySummary.weekStartKey} →{' '}
                      {readerSnapshot.weeklySummary.weekEndKey}
                      {readerSnapshot.weeklySummary.topCategory
                        ? ` · ${pickLang(lang, 'Top topic:', 'शीर्ष विषय:', 'मुख्य विषय:')} ${readerSnapshot.weeklySummary.topCategory}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-2 items-end pt-2">
                  {readerSnapshot.weeklySummary.days.map((day) => {
                    const maxCount = Math.max(
                      1,
                      ...readerSnapshot.weeklySummary.days.map((d) => d.storiesRead)
                    );
                    const heightPct =
                      day.storiesRead === 0 ? 8 : Math.max(20, Math.round((day.storiesRead / maxCount) * 100));
                    return (
                      <div key={day.dateKey} className="flex flex-col items-center gap-1.5 text-center">
                        <span className="font-mono-tabular text-[11px] font-semibold text-slate-700">
                          {day.storiesRead}
                        </span>
                        <div className="flex h-24 w-full items-end justify-center rounded-md bg-slate-100 p-1">
                          <div
                            className={`w-full rounded ${
                              day.storiesRead > 0 ? 'bg-blue-600' : 'bg-slate-300'
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="font-mono-tabular text-[10px] text-slate-500">
                          {day.dateKey.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  {pickLang(
                    lang,
                    'Weekly Reading Goal & Topics',
                    'साप्ताहिक लक्ष्य व रुचि विषय',
                    'साप्ताहिक ध्येय व आवडते विषय'
                  )}
                </h3>

                {onUpdateReadingGoal && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label htmlFor="weekly-goal-select" className="font-semibold text-slate-800">
                        {pickLang(
                          lang,
                          'Weekly stories target',
                          'साप्ताहिक लेख लक्ष्य',
                          'साप्ताहिक लेख उद्दिष्ट'
                        )}
                      </label>
                      <select
                        id="weekly-goal-select"
                        value={visitorState.readingGoal.weeklyArticlesTarget}
                        onChange={(e) =>
                          onUpdateReadingGoal({
                            weeklyArticlesTarget: Number(e.target.value),
                            enabled: true,
                          })
                        }
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-900"
                      >
                        {[1, 2, 3, 5, 7, 10, 14].map((num) => (
                          <option key={num} value={num}>
                            {num} / {pickLang(lang, 'week', 'सप्ताह', 'आठवडा')}
                          </option>
                        ))}
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={visitorState.readingGoal.enabled}
                        onChange={(e) => onUpdateReadingGoal({ enabled: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600"
                      />
                      <span>
                        {pickLang(
                          lang,
                          'Show goal progress in recommendations and Reader Hub',
                          'सुझावों और रीडर हब में लक्ष्य प्रगति दिखाएँ',
                          'शिफारसी आणि वाचक केंद्रात ध्येय प्रगती दाखवा'
                        )}
                      </span>
                    </label>
                  </div>
                )}

                {onToggleFollowCategory && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700">
                      {pickLang(lang, 'Followed Editorial Desks:', 'अनुसरित विषय:', 'फॉलो केलेले विभाग:')}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {localizedCategories.map((cat) => {
                        const followed = visitorState.followedCategories.includes(cat.slug);
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            aria-pressed={followed}
                            onClick={() => onToggleFollowCategory(cat.slug)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                              followed
                                ? 'border-blue-600 bg-blue-50 text-blue-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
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
              </section>
            </div>

            {/* Personalized Local Recommendations Preview */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-semibold text-slate-900">
                    {pickLang(
                      lang,
                      'Personalized Local Next-Read Queue',
                      'व्यक्तिगत स्थानीय पठन सुझाव',
                      'वैयक्तिक स्थानिक वाचन शिफारसी'
                    )}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {pickLang(
                      lang,
                      'Derived strictly from followed topics, scroll depth, and weekly goal momentum.',
                      'अनुसरित विषयों, पठन प्रगति और साप्ताहिक लक्ष्य के आधार पर स्थानीय चयन।',
                      'फॉलो केलेले विषय, वाचन प्रगती आणि साप्ताहिक उद्दिष्टांवर आधारित.'
                    )}
                  </p>
                </div>
                <a
                  href={routeToUrl({ view: 'whats-new' }, lang)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    onNavigate({ view: 'whats-new' });
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  <span>{t.whatsNew.title}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {readerSnapshot.topRecommendations.map(({ article, reasonText, progressPct }) => (
                  <a
                    key={article.id}
                    href={routeToUrl({ view: 'article', slug: article.slug }, lang)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      onNavigate({ view: 'article', slug: article.slug });
                    }}
                    className="group rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600 mb-1">
                      <span className="font-semibold text-blue-700">{article.categoryName}</span>
                      {progressPct >= 5 && (
                        <span className="font-mono-tabular font-semibold text-slate-800">
                          {progressPct}%
                        </span>
                      )}
                    </div>
                    <div className="font-display text-base font-semibold text-slate-900 group-hover:text-blue-600">
                      {article.title}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{reasonText}</p>
                  </a>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB: Human Editorial Draft Queue */}
        {activeTab === 'draft-queue' && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                Human-Approved Blogger Draft Queue
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                AI Daily Briefing items queued for editorial review remain pending until a human
                editor explicitly approves them for Blogger publication.
              </p>
            </div>

            {drafts.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
                No drafts queued yet. Generate an <strong>AI Daily Global Briefing</strong> on the
                Newsroom homepage and click <em>Queue for Human Review</em> on any story.
              </div>
            ) : (
              <div className="space-y-4">
                {drafts.map((draft) => (
                  <div
                    key={draft.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-blue-600">
                        {draft.category} · {draft.sourceName}
                      </span>
                      <span
                        className={`font-semibold ${
                          draft.status === 'approved-for-blogger'
                            ? 'text-blue-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {draft.status === 'approved-for-blogger'
                          ? 'Approved by Human Editor'
                          : 'Pending Human Approval'}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {draft.headline}
                    </h3>
                    <p className="text-sm text-slate-700">{draft.summary}</p>
                    <p className="text-xs text-slate-600">
                      <strong>Context:</strong> {draft.whyItMatters}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {draft.status !== 'approved-for-blogger' && (
                        <button
                          type="button"
                          onClick={() => onApproveDraft(draft.id)}
                          className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                        >
                          Approve Draft for Blogger
                        </button>
                      )}
                      {draft.status === 'approved-for-blogger' && (
                        <button
                          type="button"
                          onClick={() => void handleCopyBloggerHtml(draft)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                        >
                          {copiedDraftId === draft.id ? (
                            <Check className="h-3.5 w-3.5 text-blue-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedDraftId === draft.id
                              ? 'Copied Blogger Post HTML'
                              : 'Copy Blogger Post HTML'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveDraft(draft.id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Discard
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: Architecture & Design System */}
        {activeTab === 'architecture' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-2xl font-semibold text-slate-900 mb-3">
                  TRENDVERSE 2.0 Modular Architecture
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 mb-4">
                  Each external data source runs in an isolated server-side adapter with caching,
                  deduplication, and graceful offline fallbacks, paired with Blogger XML publishing
                  and React client tools.
                </p>
                <div className="rounded-lg bg-[#0b1324] p-4 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed">
                  <pre>{`trendverse/
├── server.ts                            # Express + Vite server (port 3000)
├── server/services/
│   ├── rssNewsAdapter.ts                # BBC, NPR, Hindu, NASA, Google AI, MIT AI, UN Climate
│   ├── googleTrendsAdapter.ts           # Official Google Trends public RSS (10 regions)
│   ├── trendBattleAdapter.ts            # Wikimedia Pageviews + Suggest + Trends RSS
│   ├── geminiBriefingAdapter.ts         # Server-side @google/genai (gemini-4-hydrogen)
│   └── careers/                         # Free Jobs, Internships, Scholarships & Gov Portals
├── blogger/
│   ├── trendverse-theme.xml             # Production Blogger XML theme (Search/404/Schema/Widgets)
│   ├── trendverse-theme.css             # External/GitHub CDN CSS3 stylesheet
│   └── trendverse-app.js                # Vanilla JS (Nav, TOC, JSONP Related Posts, Share)
├── docs/                                # Setup (A-J), Founder, Update Workflow, SEO & AdSense
└── src/                                 # React + TypeScript Newsroom, Trends, Careers & Tools`}</pre>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-2xl font-semibold text-slate-900 mb-4">
                  Design System Tokens
                </h2>
                <div className="space-y-4">
                  {[
                    { name: 'Global Intelligence Navy', hex: '#060B16', swatch: 'bg-[#060b16]' },
                    { name: 'Newsroom Navy Surface', hex: '#0B1324', swatch: 'bg-[#0b1324]' },
                    { name: 'Electric Blue Accent', hex: '#2563EB', swatch: 'bg-[#2563eb]' },
                    { name: 'Editorial Reading Canvas', hex: '#FFFFFF', swatch: 'bg-white border border-slate-300' },
                  ].map((token) => (
                    <div key={token.hex} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <span className={`h-7 w-7 rounded-md ${token.swatch}`} aria-hidden="true" />
                        <span className="font-medium text-slate-800">{token.name}</span>
                      </div>
                      <span className="font-mono-tabular text-xs text-slate-500">{token.hex}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Blogger XML Theme */}
        {activeTab === 'blogger-xml' && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-900">
                  trendverse-theme.xml
                </h2>
                <p className="text-sm text-slate-600">
                  Complete responsive Blogger XML theme ready to upload via Blogger → Theme → Edit
                  HTML.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyXml}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedXml ? <Check className="h-4 w-4 text-blue-600" /> : <Copy className="h-4 w-4" />}
                  <span>{copiedXml ? 'Copied XML' : 'Copy XML'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadXml}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download trendverse-theme.xml</span>
                </button>
              </div>
            </div>

            <div className="max-h-[480px] overflow-auto rounded-lg bg-[#0b1324] p-4 font-mono text-xs text-slate-200">
              <pre>{bloggerXmlSource}</pre>
            </div>
          </div>
        )}

        {/* TAB 3: 9-Step AI Content Workflow */}
        {activeTab === 'workflow' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {workflowSteps.map((step) => (
              <div key={step.stepNumber} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-mono-tabular font-semibold text-blue-600">
                    {pickLang(lang, 'Step', 'चरण', 'टप्पा')} {step.stepNumber}
                  </span>
                  <span className="text-slate-500">{step.owner}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{step.description}</p>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: SEO & AdSense */}
        {activeTab === 'seo-adsense' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                International SEO Standards
              </h2>
              <p className="text-sm text-slate-700">
                Outputs Organization, Person (Founder &amp; Developer: Vicky), WebSite, WebPage,
                Article/NewsArticle, BreadcrumbList, and WebApplication JSON-LD with clean
                canonical URLs, smart noindex on Blogger search/archive/404 views, and zero
                synthetic duplicate pages.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                AdSense Compliance &amp; CLS Safety
              </h2>
              <p className="text-sm text-slate-700">
                All reserved ad units use explicit min-height containers labeled{' '}
                <em>Advertisement</em> alongside full About, Contact, Privacy Policy, Terms,
                Disclaimer, and Editorial Policy documentation.
              </p>
            </div>
          </div>
        )}

        {/* TAB 5: Setup & Testing */}
        {activeTab === 'testing' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                Blogger Setup Steps (A–J)
              </h2>
              <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700">
                <li>Back up existing Blogger theme and content XML via Theme &amp; Settings.</li>
                <li>Open Theme → Edit HTML and install <strong>trendverse-theme.xml</strong>.</li>
                <li>Set Theme → Mobile Settings to <strong>Desktop</strong> for responsive mode.</li>
                <li>Enable HTTPS redirect, Full Site Feed, and Custom robots.txt.</li>
                <li>Connect custom domain, verify in Google Search Console &amp; Bing Webmaster Tools, and submit <code>/sitemap.xml</code> &amp; <code>/atom.xml</code>.</li>
              </ol>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                Verification Tools
              </h2>
              <ul className="space-y-2.5 text-sm text-slate-700">
                <li>
                  <a
                    href="https://search.google.com/test/rich-results"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-blue-600 hover:underline"
                  >
                    <span>Google Rich Results Test</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://pagespeed.web.dev/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-blue-600 hover:underline"
                  >
                    <span>PageSpeed Insights</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        )}
        {/* TAB 6: Audience Growth, GSC & Analytics Readiness (Read-Only, Zero Mock Stats) */}
        {activeTab === 'growth-seo' && (
          <div className="space-y-8">
            {/* External Connection Banner */}
            <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    External Search Console &amp; GA4 Reporting Status: Pending External Connection
                  </h2>
                  <p className="mt-1 text-sm text-slate-700">
                    Google Search Console API and Google Analytics Data API credentials are not
                    configured in this environment. Only verified local codebase/build inventory and
                    tracking specifications are shown below—zero fabricated traffic, impression, or
                    keyword numbers are generated.
                  </p>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-amber-900 whitespace-nowrap shrink-0">
                  GA4: {seoInventory.ga4MeasurementId} · GSC: Meta Verified
                </span>
              </div>
            </section>

            {/* Real Local Verified SEO Inventory */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Canonical Sitemap URLs</div>
                <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                  {seoInventory.expectedSitemapUrls}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  EN / HI / MR ({seoInventory.totalLanguages} editions)
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Prerendered Clean HTMLs</div>
                <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                  {seoInventory.expectedPrerenderHtmlCount}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Includes {seoInventory.expectedNoindexHtmlCount} noindex utility routes
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Evergreen Explainers</div>
                <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                  {seoInventory.totalEvergreenArticles}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Across {seoInventory.totalCategories} editorial desks
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">AdSense Verification</div>
                <div className="mt-1 font-mono-tabular text-sm font-semibold text-slate-900">
                  {seoInventory.adsensePublisherId}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Ads Enabled: {seoInventory.adsenseAdsEnabled ? 'true' : 'false (verification only)'}
                </div>
              </div>
            </section>

            {/* Search Console Verification & Discover Readiness */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  Google Search Console Verification Checklist
                </h3>
                <div className="divide-y divide-slate-100">
                  {GSC_SETUP_CHECKLIST.map((item) => (
                    <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-slate-900">{item.stepTitle}</span>
                        <span
                          className={`text-xs font-medium whitespace-nowrap ${
                            item.automatedStatus === 'Verified in Build'
                              ? 'text-blue-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {item.automatedStatus}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  Google Discover Readiness Audit
                </h3>
                <div className="divide-y divide-slate-100">
                  {GOOGLE_DISCOVER_READINESS_ITEMS.map((item) => (
                    <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-slate-900">{item.criterion}</span>
                        <span
                          className={`font-mono-tabular text-xs font-semibold whitespace-nowrap ${
                            item.status === 'PASS'
                              ? 'text-blue-700'
                              : item.status === 'IMPROVE'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.evidence}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* International Growth Tracks & Priority Country Matrix */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  Multilingual Editions (/, /hi, /mr)
                </h3>
                <div className="divide-y divide-slate-100">
                  {LANGUAGE_GROWTH_TRACKS.map((track) => (
                    <div key={track.lang} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-900">
                          {track.label} ({track.nativeLabel})
                        </span>
                        <span className="font-mono-tabular text-xs text-blue-700">
                          {track.basePath}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{track.editorialFocus}</p>
                      <p className="text-xs text-slate-500">
                        Markets: {track.primaryMarkets.join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  Country-Level Measurement Structure (Pending External Data)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Market</th>
                        <th className="py-2 pr-3 font-medium">Primary Editions</th>
                        <th className="py-2 pr-3 font-medium">Top Desks</th>
                        <th className="py-2 font-medium text-right">GSC / GA4 Live Metrics</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {PRIORITY_COUNTRY_FRAMEWORKS.map((row) => (
                        <tr key={row.code}>
                          <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                            {row.countryName} ({row.code})
                          </td>
                          <td className="py-2.5 pr-3">{row.preferredLanguages}</td>
                          <td className="py-2.5 pr-3">{row.keyDesks.join(', ')}</td>
                          <td className="py-2.5 text-right font-mono-tabular text-slate-500 whitespace-nowrap">
                            Pending Connection
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            {/* 12-Pillar Content Opportunity Engine & Live Coverage */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-xl font-semibold text-slate-900">
                    {CONTENT_OPPORTUNITY_TOPICS.length}-Pillar Content Opportunity Engine &amp; Cluster Coverage
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Editorial cluster map prioritized by search intent, primary institutional sources,
                    and real local article coverage without synthetic keyword volumes.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
                  {(['All', 'Core Pillar', 'Growth Expansion', 'Evergreen Utility'] as const).map(
                    (tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setTopicTierFilter(tier)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                          topicTierFilter === tier
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tier}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Topic Pillar</th>
                      <th className="py-2 pr-3 font-medium">Priority / Intent</th>
                      <th className="py-2 pr-3 font-medium">Live Coverage</th>
                      <th className="py-2 pr-3 font-medium">Primary Sources</th>
                      <th className="py-2 font-medium">Existing TRENDVERSE Cluster</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredTopics.map((topic) => (
                      <tr key={topic.id}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                          {topic.pillar}
                        </td>
                        <td className="py-2.5 pr-3">
                          {topic.priorityTier} · {topic.primaryIntent}
                        </td>
                        <td className="py-2.5 pr-3 font-mono-tabular whitespace-nowrap">
                          {topic.liveExplainersCount} desk explainers · {topic.coverageStatus}
                        </td>
                        <td className="py-2.5 pr-3">{topic.primarySources.join(', ')}</td>
                        <td className="py-2.5">
                          <button
                            type="button"
                            onClick={() => onNavigate(topic.suggestedClusterRoute)}
                            className="font-medium text-blue-700 hover:underline text-left cursor-pointer"
                          >
                            {topic.clusterRouteLabel}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* EN / HI / MR Multilingual GA4 Audience & Editorial Reporting Matrix */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-xl font-semibold text-slate-900">
                    EN / HI / MR Audience &amp; Editorial Performance Reporting (GA4 Spec)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Zero-PII GA4 segmentation spec (`G-TN4QF7535G`) for comparing English, Hindi, and Marathi retention cleanly—live traffic counts pending GA4 Data API connection.
                  </p>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-amber-800 whitespace-nowrap">
                  Live Sessions: Pending GA4 Connection
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {MULTILINGUAL_GA4_REPORTING_SPECS.map((spec) => (
                  <div key={spec.lang} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">{spec.editionLabel}</span>
                      <span className="font-mono-tabular text-blue-700">{spec.urlPrefix}</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong>Dimensions:</strong> {spec.pageViewDimensions.join(', ')}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong>Key Events:</strong> {spec.keyEventsTracked.join(', ')}
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      {spec.editorialComparisonNote}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* GA4 Key Events & AI Referral Tracking Spec */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  GA4 Key Events &amp; Zero-PII Policy
                </h3>
                <div className="divide-y divide-slate-100">
                  {GA4_KEY_EVENT_SPECS.map((ev) => (
                    <div key={ev.eventName} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono-tabular font-semibold text-slate-900">
                          {ev.eventName}
                        </span>
                        <span
                          className={`font-semibold whitespace-nowrap ${
                            ev.markAsKeyEvent ? 'text-blue-700' : 'text-slate-500'
                          }`}
                        >
                          {ev.markAsKeyEvent ? 'Key Event: YES' : 'Key Event: NEVER'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{ev.triggerCondition}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Params: {ev.piiSafeParameters.join(', ')} · {ev.exclusions}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  AI Referral Traffic Monitoring (Native GA4 Referrers)
                </h3>
                <p className="text-xs text-slate-600">
                  Measured cleanly via native GA4 session source/referrer attribution once traffic
                  arrives—no artificial client referral events or synthetic metrics are generated.
                </p>
                <div className="divide-y divide-slate-100">
                  {AI_REFERRAL_SOURCES.map((src) => (
                    <div key={src.domain} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900">{src.platformName}</span>
                        <span className="font-mono-tabular text-blue-700">{src.domain}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600">{src.measurementMethod}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Phase 17 Editorial Authority, Cluster Links & Content Quality Monitor */}
            {qualityReport && (
              <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-slate-900">
                      Editorial Authority, Cluster Graph &amp; Multilingual Audit
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Deterministic inspection of original sourcing, human review dates, 1600x900
                      featured media, incoming cluster links, and EN/HI/MR localization parity.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs font-mono-tabular text-slate-700">
                    <span>
                      Passed: {qualityReport.summary.passedCount}/
                      {qualityReport.summary.totalArticles}
                    </span>
                    <span>Orphans: {qualityReport.summary.orphanSlugs.length}</span>
                    <span>Sources: {qualityReport.summary.totalPrimarySources}</span>
                    <span>Cluster Edges: {qualityReport.summary.totalClusterEdges}</span>
                    <span>Weak Links: {qualityReport.summary.weakClusterSlugs.length}</span>
                  </div>
                </div>

                {/* Category-level Internal Editorial Cluster Health */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-1">
                  {qualityReport.clusterByCategory.map((catHealth) => (
                    <div
                      key={catHealth.category}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
                        <span>{catHealth.categoryName}</span>
                        <span className="font-mono-tabular text-blue-700">
                          {catHealth.articleCount}{' '}
                          {catHealth.articleCount === 1 ? 'article' : 'articles'}
                        </span>
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-600 font-mono-tabular">
                        In: {catHealth.totalIncomingLinks} · Out: {catHealth.totalOutgoingLinks} ·
                        Sources: {catHealth.totalPrimarySources} · Avg {catHealth.avgWordsEn} words
                      </div>
                    </div>
                  ))}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Article</th>
                        <th className="py-2 pr-3 font-medium">Reviewer &amp; Verified</th>
                        <th className="py-2 pr-3 font-medium">Words (EN/HI/MR)</th>
                        <th className="py-2 pr-3 font-medium">In-Links / Sources</th>
                        <th className="py-2 pr-3 font-medium">Featured Asset</th>
                        <th className="py-2 font-medium text-right">Audit Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {qualityReport.articles.map((row) => (
                        <tr key={row.slug}>
                          <td className="py-2.5 pr-3">
                            <button
                              type="button"
                              onClick={() => onNavigate({ view: 'article', slug: row.slug })}
                              className="font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                            >
                              {row.title}
                            </button>
                            <div className="text-[11px] text-slate-500">{row.categoryName}</div>
                          </td>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <div>{row.authorName}</div>
                            <div className="text-[11px] text-slate-500">
                              Updated {row.updatedAt} · Verified {row.sourceVerifiedAt}
                            </div>
                          </td>
                          <td className="py-2.5 pr-3 font-mono-tabular whitespace-nowrap">
                            {row.wordCounts.en} / {row.wordCounts.hi ?? '—'} /{' '}
                            {row.wordCounts.mr ?? '—'}
                          </td>
                          <td className="py-2.5 pr-3 font-mono-tabular whitespace-nowrap">
                            {row.incomingArticleLinks} in · {row.sourceCount} src · {row.faqCount} FAQ
                          </td>
                          <td className="py-2.5 pr-3 font-mono-tabular whitespace-nowrap">
                            {row.imageWidth}x{row.imageHeight} PNG+WebP
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            <span
                              className={`font-mono-tabular font-semibold ${
                                row.status === 'PASS' ? 'text-blue-700' : 'text-amber-700'
                              }`}
                            >
                              {row.status === 'PASS' ? 'PASS' : 'NEEDS REVIEW'}
                            </span>
                            {row.flags.length > 0 && (
                              <div className="text-[11px] text-amber-700 mt-0.5">
                                {row.flags.join('; ')}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
