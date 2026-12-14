import React, { lazy, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Calendar,
  Check,
  FileText,
  Hash,
  Scale,
  Type,
} from 'lucide-react';
import {
  DailyBriefingResponse,
  LiveNewsResponse,
  NewsCategory,
  TrendGeoCode,
  TrendsResponse,
} from '../../server/types';
import { AppRoute, Article, CategorySlug, EditorialDraft, ToolId } from '../types/editorial';
import { routeToUrl } from '../utils/routes';
import {
  trackCategoryClick,
  trackCtaClick,
  trackFormSubmit,
  trackOutboundSourceClick,
} from '../utils/thirdPartyScripts';
import { formatPublicationTimestamp, formatRelativeTime } from '../utils/timeFormat';
import { VisitorActivityState } from '../utils/visitorActivity';
import { EditorialVisual } from './EditorialVisual';
import { AdSlot } from './AdSlot';
import { LiveWorldClock } from './LiveWorldClock';
import { BreakingTicker } from './BreakingTicker';
import { DeferredSection } from './DeferredSection';
import { pickLang, useI18n } from '../i18n/index';
import { getLocalizedArticles, getLocalizedCategories } from '../data/localizedContent';

const WhatsNewFeature = lazy(() =>
  import('./WhatsNewFeature').then((m) => ({ default: m.WhatsNewFeature }))
);
const WorldIn60SecondsFeature = lazy(() =>
  import('./WorldIn60SecondsFeature').then((m) => ({ default: m.WorldIn60SecondsFeature }))
);
const TrendBattleFeature = lazy(() =>
  import('./TrendBattleFeature').then((m) => ({ default: m.TrendBattleFeature }))
);
const TrendsRadar = lazy(() =>
  import('./TrendsRadar').then((m) => ({ default: m.TrendsRadar }))
);
const NewsCenterSection = lazy(() =>
  import('./NewsCenterSection').then((m) => ({ default: m.NewsCenterSection }))
);
const AIIntelligenceCenter = lazy(() =>
  import('./AIIntelligenceCenter').then((m) => ({ default: m.AIIntelligenceCenter }))
);
const GlobalNewsMap = lazy(() =>
  import('./GlobalNewsMap').then((m) => ({ default: m.GlobalNewsMap }))
);
const CareersHomeHighlight = lazy(() =>
  import('./CareersHomeHighlight').then((m) => ({ default: m.CareersHomeHighlight }))
);

interface HomePageProps {
  articles: Article[];
  liveBlogTitle?: string | null;
  useUtc: boolean;
  onToggleUtc: (next: boolean) => void;
  newsData: LiveNewsResponse | null;
  newsLoading: boolean;
  newsError: string | null;
  autoRefreshMinutes: number;
  onChangeAutoRefresh: (minutes: number) => void;
  onRefreshNews: () => void;
  trendsData: TrendsResponse | null;
  selectedTrendGeo: TrendGeoCode;
  trendsLoading: boolean;
  onSelectTrendGeo: (geo: TrendGeoCode) => void;
  onRefreshTrends: () => void;
  briefingData: DailyBriefingResponse | null;
  briefingHistory: DailyBriefingResponse[];
  briefingLoading: boolean;
  briefingCountryPref: string;
  briefingCategoryPref: string;
  briefingCountPref: number;
  onChangeBriefingCountry: (c: string) => void;
  onChangeBriefingCategory: (c: string) => void;
  onChangeBriefingCount: (n: number) => void;
  onGenerateBriefing: () => void;
  onSelectBriefingHistory: (item: DailyBriefingResponse) => void;
  onClearBriefingHistory: () => void;
  onSaveDraft: (draft: EditorialDraft) => void;
  savedDraftUrls: string[];
  visitorState: VisitorActivityState;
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

const TOOL_ICONS: Record<ToolId, React.ComponentType<{ className?: string }>> = {
  'word-counter': FileText,
  'percentage-calculator': Calculator,
  'age-calculator': Calendar,
  'unit-converter': Scale,
  'text-case-converter': Type,
  'character-counter': Hash,
};

export const HomePage: React.FC<HomePageProps> = ({
  articles,
  liveBlogTitle,
  useUtc,
  onToggleUtc,
  newsData,
  newsLoading,
  newsError,
  autoRefreshMinutes,
  onChangeAutoRefresh,
  onRefreshNews,
  trendsData,
  selectedTrendGeo,
  trendsLoading,
  onSelectTrendGeo,
  onRefreshTrends,
  briefingData,
  briefingHistory,
  briefingLoading,
  briefingCountryPref,
  briefingCategoryPref,
  briefingCountPref,
  onChangeBriefingCountry,
  onChangeBriefingCategory,
  onChangeBriefingCount,
  onGenerateBriefing,
  onSelectBriefingHistory,
  onClearBriefingHistory,
  onSaveDraft,
  savedDraftUrls,
  visitorState,
  onMarkRead,
  onToggleSave,
  onToggleFollowCategory,
  onClearLocalHistory,
  onUpdateVisitCheckpoint,
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  const [discoverTab, setDiscoverTab] = useState<'popular' | 'editors-pick' | 'most-read'>('editors-pick');
  const [email, setEmail] = useState('');
  const [newsletterError, setNewsletterError] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  const localizedArticles = useMemo(() => getLocalizedArticles(lang, articles), [articles, lang]);
  const localizedCategories = useMemo(() => getLocalizedCategories(lang), [lang]);

  const newsroomDesks: Array<{ label: string; categories: NewsCategory[] }> = useMemo(
    () => [
      { label: t.home.latestWorldNews, categories: ['World'] },
      { label: t.home.indiaNews, categories: ['India'] },
      { label: t.home.techAndAi, categories: ['Technology', 'Artificial Intelligence'] },
      { label: t.home.businessAndMarkets, categories: ['Business'] },
      { label: t.home.scienceAndSpace, categories: ['Science', 'Space', 'Climate'] },
      { label: t.categories.entertainment.name, categories: ['Entertainment'] },
    ],
    [t]
  );

  const toolCards = useMemo(
    () =>
      (Object.keys(TOOL_ICONS) as ToolId[]).map((id) => ({
        id,
        name: t.tools.items[id].name,
        description: t.tools.items[id].description,
        icon: TOOL_ICONS[id],
      })),
    [t]
  );

  const heroArticle = useMemo(
    () => localizedArticles.find((a) => a.featured) || localizedArticles[0],
    [localizedArticles]
  );

  const topLiveDispatches = useMemo(
    () => (newsData?.items ?? []).slice(0, 4),
    [newsData]
  );

  const discoverList = useMemo(() => {
    const grouped = localizedArticles.filter((a) => a.discoverGroup === discoverTab);
    return (grouped.length > 0 ? grouped : localizedArticles).slice(0, 4);
  }, [localizedArticles, discoverTab]);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterError(
        pickLang(
          lang,
          'Please enter a valid international email address.',
          'कृपया एक मान्य ईमेल पता दर्ज करें।',
          'कृपया वैध ईमेल पत्ता प्रविष्ट करा.'
        )
      );
      return;
    }
    setNewsletterError('');
    setNewsletterSubscribed(true);
    setEmail('');
    trackFormSubmit({ formName: 'newsletter_digest', formLocation: 'homepage' });
  };

  const handleSpaNav = (e: React.MouseEvent, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <div>
      {/* 2. Live Date, Time & World Clock */}
      <LiveWorldClock useUtc={useUtc} onToggleUtc={onToggleUtc} />

      {/* 3. Breaking Developments Ticker */}
      <BreakingTicker
        items={newsData?.items ?? []}
        loading={newsLoading}
        error={newsError}
        onRefresh={onRefreshNews}
      />

      {/* 4. Hero Editorial Story + Live Wire */}
      {heroArticle && (
        <section className="bg-[#0b1324] text-white border-b border-white/10">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 lg:py-12">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <p className="text-sm font-medium tracking-wide text-blue-400">
                TRENDVERSE — {t.common.tagline}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                {liveBlogTitle && (
                  <span>
                    {pickLang(lang, 'Connected Blogger Feed:', 'कनेक्टेड ब्लॉगर फ़ीड:', 'जोडलेले ब्लॉगर फीड:')}{' '}
                    {liveBlogTitle}
                  </span>
                )}
                <a
                  href={routeToUrl({ view: 'ai-center' }, lang)}
                  onClick={(e) => handleSpaNav(e, { view: 'ai-center' })}
                  className="hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  {t.footer.aiCenter}
                </a>
                <a
                  href={routeToUrl({ view: 'blogger-hub' }, lang)}
                  onClick={(e) => handleSpaNav(e, { view: 'blogger-hub' })}
                  className="hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  {pickLang(
                    lang,
                    'Blogger Theme & Drafts',
                    'ब्लॉगर थीम और ड्राफ्ट',
                    'ब्लॉगर थीम व मसुदे'
                  )}
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mb-3">
                    <span className="font-semibold text-blue-400">{heroArticle.categoryName}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={heroArticle.publishedAt}>{heroArticle.publishedAt}</time>
                    <span aria-hidden="true">·</span>
                    <span>
                      {heroArticle.readTimeMinutes} {t.common.minRead}
                    </span>
                  </div>

                  <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-[1.14] tracking-tight text-white">
                    {heroArticle.title}
                  </h1>

                  <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-300">
                    {heroArticle.summary}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={routeToUrl({ view: 'article', slug: heroArticle.slug }, lang)}
                    onClick={(e) => {
                      trackCtaClick({
                        ctaName: 'read_featured_editorial',
                        ctaLocation: 'hero',
                        destination: routeToUrl({ view: 'article', slug: heroArticle.slug }, lang),
                      });
                      handleSpaNav(e, { view: 'article', slug: heroArticle.slug });
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer"
                  >
                    <span>{t.home.readFeaturedStory}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href={routeToUrl({ view: 'briefing' }, lang)}
                    onClick={(e) => {
                      trackCtaClick({
                        ctaName: 'open_60s_briefing',
                        ctaLocation: 'hero',
                        destination: routeToUrl({ view: 'briefing' }, lang),
                      });
                      handleSpaNav(e, { view: 'briefing' });
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {t.briefing.kicker}
                  </a>
                </div>
              </div>

              <div className="lg:col-span-4">
                <a
                  href={routeToUrl({ view: 'article', slug: heroArticle.slug }, lang)}
                  onClick={(e) => handleSpaNav(e, { view: 'article', slug: heroArticle.slug })}
                  aria-label={`${t.home.readFeaturedStory}: ${heroArticle.title}`}
                  className="group block w-full h-full overflow-hidden rounded-xl border border-white/10 text-left cursor-pointer"
                >
                  <EditorialVisual
                    motif={heroArticle.visualMotif}
                    imageUrl={heroArticle.imageUrl}
                    featuredImage={heroArticle.featuredImage}
                    alt={heroArticle.imageAlt}
                    sizes="(max-width: 1024px) 100vw, 400px"
                    aspectClass="aspect-[16/10] lg:h-full"
                    priority
                  />
                </a>
              </div>

              <div className="lg:col-span-3 rounded-xl border border-white/10 bg-[#13203b]/60 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5 mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="live-wire-dot-wrap" aria-hidden="true">
                        <span className="live-wire-pulse-ring" />
                        <span className="live-wire-dot" />
                      </span>
                      <h2 className="live-wire-heading-blink text-xs font-bold uppercase tracking-wider">
                        {pickLang(lang, 'Live Global Wire', 'लाइव ग्लोबल वायर', 'थेट जागतिक बातम्या')}
                      </h2>
                    </div>
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-semibold tracking-wide shrink-0 ${
                        newsData?.status === 'live'
                          ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                          : 'border-white/15 bg-white/5 text-slate-300'
                      }`}
                      aria-label={`${pickLang(lang, 'Feed status', 'फ़ीड स्थिति', 'फीड स्थिती')}: ${
                        newsData?.status ? newsData.status.toUpperCase() : 'SYNC'
                      }`}
                    >
                      {newsData?.status ? newsData.status.toUpperCase() : 'SYNC'}
                    </span>
                  </div>
                  <div className="min-h-[288px]">
                    {topLiveDispatches.length === 0 ? (
                      newsLoading ? (
                        <div className="divide-y divide-white/10" aria-label={t.common.loading}>
                          {[0, 1, 2, 3].map((idx) => (
                            <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                              <div className="h-3 w-28 rounded bg-white/10" />
                              <div className="h-4 w-full rounded bg-white/10" />
                              <div className="h-4 w-3/4 rounded bg-white/10" />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-300">
                          {pickLang(lang, 'No live items cached.', 'कोई लाइव समाचार उपलब्ध नहीं है।', 'थेट बातम्या उपलब्ध नाहीत.')}
                        </p>
                      )
                    ) : (
                      <div className="divide-y divide-white/10">
                        {topLiveDispatches.map((item, idx) => (
                          <a
                            key={item.id}
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() =>
                              trackOutboundSourceClick({
                                publisher: item.publisher,
                                destinationUrl: item.url,
                                location: 'home_live_wire',
                              })
                            }
                            className={`block py-2.5 first:pt-0 last:pb-0 group transition-colors ${
                              idx === 0 ? 'border-l-2 border-emerald-400/75 pl-2.5' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                              <span className="truncate">
                                <span className="text-blue-400 font-medium">{item.publisher}</span> ·{' '}
                                <span className={idx === 0 ? 'text-emerald-300 font-medium' : ''}>
                                  {formatRelativeTime(item.publishedAt, Date.now(), lang)}
                                </span>
                              </span>
                              {idx === 0 && (
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300 shrink-0">
                                  {pickLang(lang, 'Latest', 'ताज़ा', 'ताजी')}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 text-xs font-medium text-slate-100 group-hover:text-blue-300 line-clamp-2 leading-snug">
                              {item.title}
                            </div>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <a
                  href={routeToUrl({ view: 'news-center' }, lang)}
                  onClick={(e) => {
                    trackCtaClick({
                      ctaName: 'browse_news_desks',
                      ctaLocation: 'hero_wire',
                      destination: routeToUrl({ view: 'news-center' }, lang),
                    });
                    handleSpaNav(e, { view: 'news-center' });
                  }}
                  className="mt-3 pt-2.5 border-t border-white/10 inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  <span>{t.home.viewFullWire}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* FEATURE 3 (Homepage Section): What's New Since Your Last Visit */}
      <DeferredSection
        id="whats-new-section"
        eyebrow={t.whatsNew.title}
        title={t.whatsNew.kicker}
        description={t.whatsNew.subtitle}
        actionLabel={pickLang(lang, 'Open Full Digest', 'पूर्ण संग्रह खोलें', 'संपूर्ण संग्रह उघडा')}
        actionRoute={{ view: 'whats-new' }}
        minHeightClass="min-h-[720px]"
        onNavigate={onNavigate}
      >
        <WhatsNewFeature
          mode="section"
          visitorState={visitorState}
          liveNews={newsData?.items ?? []}
          articles={localizedArticles}
          trends={trendsData?.trends ?? []}
          useUtc={useUtc}
          onMarkRead={onMarkRead}
          onToggleSave={onToggleSave}
          onToggleFollowCategory={onToggleFollowCategory}
          onClearLocalHistory={onClearLocalHistory}
          onUpdateVisitCheckpoint={onUpdateVisitCheckpoint}
          onNavigate={onNavigate}
        />
      </DeferredSection>

      {/* FEATURE 1 (Homepage Section): Your World in 60 Seconds */}
      <DeferredSection
        id="world-in-60-seconds"
        eyebrow={t.briefing.kicker}
        title={t.briefing.title}
        description={t.briefing.subtitle}
        actionLabel={pickLang(lang, 'Open Briefing Page', 'ब्रीफ़िंग पृष्ठ खोलें', 'सारांश पृष्ठ उघडा')}
        actionRoute={{ view: 'briefing' }}
        dark
        minHeightClass="min-h-[560px]"
        onNavigate={onNavigate}
      >
        <WorldIn60SecondsFeature
          mode="section"
          briefing={briefingData}
          history={briefingHistory}
          loading={briefingLoading}
          useUtc={useUtc}
          countryPref={briefingCountryPref}
          categoryPref={briefingCategoryPref}
          countPref={briefingCountPref}
          onChangeCountry={onChangeBriefingCountry}
          onChangeCategory={onChangeBriefingCategory}
          onChangeCount={onChangeBriefingCount}
          onGenerate={onGenerateBriefing}
          onSelectHistoryItem={onSelectBriefingHistory}
          onClearHistory={onClearBriefingHistory}
          onSaveDraft={onSaveDraft}
          savedDraftUrls={savedDraftUrls}
          onNavigate={onNavigate}
        />
      </DeferredSection>

      {/* FEATURE 2 (Homepage Section): Trend Battle */}
      <DeferredSection
        id="trend-battle"
        eyebrow={t.trendBattle.kicker}
        title={t.trendBattle.title}
        description={t.trendBattle.subtitle}
        actionLabel={pickLang(lang, 'Open Trend Battle Page', 'ट्रेंड बैटल खोलें', 'ट्रेंड बॅटल उघडा')}
        actionRoute={{ view: 'trend-battle' }}
        minHeightClass="min-h-[520px]"
        onNavigate={onNavigate}
      >
        <TrendBattleFeature mode="section" useUtc={useUtc} onNavigate={onNavigate} />
      </DeferredSection>

      {/* 5. Global Trend Radar */}
      <DeferredSection
        id="trends-radar"
        eyebrow={t.newsCenter.radarKicker}
        title={t.newsCenter.radarTitle}
        description={t.newsCenter.radarSubtitle}
        actionLabel={t.footer.liveNewsCenter}
        actionRoute={{ view: 'news-center' }}
        dark
        minHeightClass="min-h-[520px]"
        onNavigate={onNavigate}
      >
        <TrendsRadar
          data={trendsData}
          selectedGeo={selectedTrendGeo}
          loading={trendsLoading}
          useUtc={useUtc}
          onSelectGeo={onSelectTrendGeo}
          onRefresh={onRefreshTrends}
        />
      </DeferredSection>

      {/* 6. Live Global News Center */}
      <DeferredSection
        id="live-news-center"
        eyebrow={t.newsCenter.kicker}
        title={t.newsCenter.title}
        description={t.newsCenter.subtitle}
        actionLabel={t.home.viewFullWire}
        actionRoute={{ view: 'news-center' }}
        minHeightClass="min-h-[680px]"
        onNavigate={onNavigate}
      >
        <NewsCenterSection
          data={newsData}
          loading={newsLoading}
          error={newsError}
          useUtc={useUtc}
          autoRefreshMinutes={autoRefreshMinutes}
          onChangeAutoRefresh={onChangeAutoRefresh}
          onManualRefresh={onRefreshNews}
          compactMode
        />
      </DeferredSection>

      {/* Reserved Leaderboard AdSense Container */}
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-8">
        <AdSlot variant="leaderboard" slotName="home-newsroom-leaderboard" />
      </div>

      {/* 7-12. Regional & Vertical Newsroom Desks Grid */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-14">
        <div className="border-b border-slate-200 pb-3 mb-7 flex items-baseline justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              {t.home.deskSectionsHeading}
            </h2>
            <p className="text-xs text-slate-600 mt-1">{t.home.deskSectionsSubtitle}</p>
          </div>
          <a
            href={routeToUrl({ view: 'news-center' }, lang)}
            onClick={(e) => handleSpaNav(e, { view: 'news-center' })}
            className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer shrink-0"
          >
            {t.home.viewFullWire} →
          </a>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {newsroomDesks.map((desk) => {
            const deskStories = (newsData?.items ?? [])
              .filter((item) => desk.categories.includes(item.category))
              .slice(0, 3);

            return (
              <div
                key={desk.label}
                className="min-h-[290px] rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 border-b border-slate-100 pb-2.5 mb-3">
                    {desk.label}
                  </h3>
                  {deskStories.length === 0 ? (
                    <p className="text-xs text-slate-600 py-3">
                      {pickLang(
                        lang,
                        `Awaiting verified dispatches for ${desk.label}.`,
                        `${desk.label} के लिए सत्यापित समाचार लोड हो रहे हैं।`,
                        `${desk.label} साठी पडताळलेल्या बातम्या प्रतीक्षेत आहेत.`
                      )}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {deskStories.map((story) => (
                        <a
                          key={story.id}
                          href={story.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackOutboundSourceClick({
                              publisher: story.publisher,
                              destinationUrl: story.url,
                              location: 'home_newsroom_desks',
                            })
                          }
                          className="group block py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                            <span className="font-semibold text-blue-600">{story.publisher}</span>
                            <span>{formatPublicationTimestamp(story.publishedAt, useUtc, lang)}</span>
                          </div>
                          <div className="text-sm font-medium text-slate-900 group-hover:text-blue-600 leading-snug line-clamp-2 flex items-start justify-between gap-2">
                            <span>{story.title}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-500 mt-0.5" aria-hidden="true" />
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. AI Intelligence Center */}
      <DeferredSection
        id="ai-intelligence-center"
        eyebrow={t.aiCenter.kicker}
        title={t.aiCenter.title}
        description={t.aiCenter.subtitle}
        actionLabel={t.footer.aiCenter}
        actionRoute={{ view: 'ai-center' }}
        minHeightClass="min-h-[560px]"
        onNavigate={onNavigate}
      >
        <AIIntelligenceCenter
          newsItems={newsData?.items ?? []}
          articles={localizedArticles}
          useUtc={useUtc}
          onNavigate={onNavigate}
        />
      </DeferredSection>

      {/* 13. Global News Map */}
      <DeferredSection
        id="global-news-map"
        eyebrow={t.newsCenter.mapKicker}
        title={t.newsCenter.mapTitle}
        description={t.newsCenter.mapSubtitle}
        actionLabel={t.footer.liveNewsCenter}
        actionRoute={{ view: 'news-center' }}
        minHeightClass="min-h-[560px]"
        onNavigate={onNavigate}
      >
        <GlobalNewsMap items={newsData?.items ?? []} useUtc={useUtc} />
      </DeferredSection>

      {/* 15 & 16. Editorial Archives + Most Read & Editor's Picks */}
      <section className="bg-slate-50 border-y border-slate-200 py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold text-slate-900 mb-2">
              {t.home.editorialDesksHeading}
            </h2>
            <p className="text-sm text-slate-600 mb-6">{t.home.editorialDesksSubtitle}</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {localizedCategories.map((cat) => {
                const isFollowed = visitorState.followedCategories.includes(cat.slug);
                return (
                  <a
                    key={cat.slug}
                    href={routeToUrl({ view: 'category', slug: cat.slug }, lang)}
                    onClick={(e) => {
                      trackCategoryClick({
                        categorySlug: cat.slug,
                        location: 'home_editorial_desks',
                        lang,
                      });
                      handleSpaNav(e, { view: 'category', slug: cat.slug });
                    }}
                    className={`group block rounded-xl border bg-white p-5 text-left hover:border-blue-500 transition-colors cursor-pointer ${
                      isFollowed ? 'border-blue-400' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {cat.name}
                      </h3>
                      <div className="flex items-center gap-2">
                        {isFollowed && (
                          <span className="text-[11px] font-semibold text-blue-600">
                            {pickLang(lang, 'Following', 'अनुसरित', 'फॉलो केले')}
                          </span>
                        )}
                        <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600" aria-hidden="true" />
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {cat.shortDescription}
                    </p>
                  </a>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-2xl font-semibold text-slate-900 mb-4">
                {t.home.editorsPicksHeading}
              </h2>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 mb-5">
                {[
                  { id: 'editors-pick' as const, label: t.home.editorsPicksHeading },
                  { id: 'popular' as const, label: pickLang(lang, 'Popular', 'लोकप्रिय', 'लोकप्रिय') },
                  { id: 'most-read' as const, label: t.home.mostReadHeading },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDiscoverTab(tab.id)}
                    className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      discoverTab === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-slate-100">
                {discoverList.map((item, idx) => (
                  <a
                    key={item.id}
                    href={routeToUrl({ view: 'article', slug: item.slug }, lang)}
                    onClick={(e) => handleSpaNav(e, { view: 'article', slug: item.slug })}
                    className="flex w-full items-start gap-4 py-3.5 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <span className="font-mono-tabular text-sm font-semibold text-blue-600 mt-0.5">
                      0{idx + 1}
                    </span>
                    <div>
                      <div className="text-xs text-slate-600">
                        {item.categoryName} <span aria-hidden="true">·</span> {item.readTimeMinutes}{' '}
                        {t.common.minRead}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 leading-snug">
                        {item.title}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 16b. TRENDVERSE CAREERS 1.0 Portal Highlight */}
      <DeferredSection
        id="trendverse-careers-highlight"
        eyebrow={t.careers.highlightKicker}
        title={t.careers.highlightHeading}
        description={t.careers.highlightSubtitle}
        actionLabel={t.careers.highlightOpenBtn}
        actionRoute={{ view: 'careers', tab: 'overview' }}
        dark
        minHeightClass="min-h-[420px]"
        onNavigate={onNavigate}
      >
        <CareersHomeHighlight onNavigate={onNavigate} />
      </DeferredSection>

      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-14">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
              {t.home.toolsHeading}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t.home.toolsSubtitle}</p>
          </div>
          <a
            href={routeToUrl({ view: 'tools', toolId: 'word-counter' }, lang)}
            onClick={(e) => {
              trackCtaClick({
                ctaName: 'open_tool_suite',
                ctaLocation: 'home_tools',
                destination: routeToUrl({ view: 'tools', toolId: 'word-counter' }, lang),
              });
              handleSpaNav(e, { view: 'tools', toolId: 'word-counter' });
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer shrink-0"
          >
            <span>{t.home.exploreAllTools}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {toolCards.map((tool) => {
            const Icon = tool.icon;
            return (
              <a
                key={tool.id}
                href={routeToUrl({ view: 'tools', toolId: tool.id }, lang)}
                onClick={(e) => handleSpaNav(e, { view: 'tools', toolId: tool.id })}
                className="group block rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-blue-500 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{tool.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{tool.description}</p>
              </a>
            );
          })}
        </div>
      </section>

      {/* 18. Newsletter Subscription */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-16">
        <div className="rounded-2xl bg-[#0b1324] px-6 py-10 sm:px-10 sm:py-12 text-white">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {pickLang(
                  lang,
                  'The Daily Global Intelligence Digest',
                  'दैनिक वैश्विक समाचार एवं ज्ञान सारांश',
                  'दैनिक जागतिक बातम्या व ज्ञान सारांश'
                )}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300 max-w-xl">
                {pickLang(
                  lang,
                  'Receive verified international news summaries, trend radar highlights, and evergreen explainers. No spam or automated noise.',
                  'सत्यापित अंतरराष्ट्रीय समाचार सारांश, ट्रेंड रडार हाइलाइट्स और सदाबहार विश्लेषक लेख पढ़ें। बिना किसी स्पैम या अवांछित संदेश के।',
                  'पडताळलेले आंतरराष्ट्रीय बातम्यांचे सारांश, ट्रेंड रडार ठळक मुद्दे आणि सखोल संदर्भ लेख मिळवा. कोणताही स्पॅम नाही.'
                )}
              </p>
            </div>

            <div className="lg:col-span-5">
              {newsletterSubscribed ? (
                <div className="flex items-start gap-3 rounded-xl border border-blue-400/40 bg-blue-950/50 p-4 text-sm text-slate-100">
                  <Check className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">
                      {pickLang(
                        lang,
                        'Digest preference saved in browser',
                        'सारांश प्राथमिकता ब्राउज़र में सहेजी गई',
                        'सारांश पसंती ब्राउझरमध्ये जतन केली'
                      )}
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      {pickLang(
                        lang,
                        'Your digest preference has been recorded locally on this device. No external mailing-list record is transmitted automatically.',
                        'आपकी प्राथमिकता केवल इसी डिवाइस के ब्राउज़र में स्थानीय रूप से सहेजी गई है। किसी बाहरी मेलिंग सूची में स्वचालित रूप से डेटा नहीं भेजा जाता।',
                        'तुमची पसंती या डिव्हाइसवर स्थानिक पातळीवर नोंदवली गेली आहे. बाह्य मेलिंग यादीत कोणताही डेटा पाठवला जात नाही.'
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} noValidate className="space-y-2.5">
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <label htmlFor="newsletter-email" className="sr-only">
                      {t.policy.emailLabel}
                    </label>
                    <input
                      id="newsletter-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-300 focus:border-blue-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {pickLang(lang, 'Subscribe', 'सदस्यता लें', 'सदस्य व्हा')}
                    </button>
                  </div>
                  {newsletterError && (
                    <p role="alert" className="text-xs text-amber-300">
                      {newsletterError}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-300">
                    <a
                      href={routeToUrl({ view: 'policy', pageId: 'privacy-policy' }, lang)}
                      onClick={(e) =>
                        handleSpaNav(e, { view: 'policy', pageId: 'privacy-policy' })
                      }
                      className="underline hover:text-white cursor-pointer"
                    >
                      {t.consent.privacyPolicyLink}
                    </a>
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
