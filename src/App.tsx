import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  DailyBriefingResponse,
  LiveNewsResponse,
  TrendGeoCode,
  TrendsResponse,
} from '../server/types';
import { selectStrictMatchingCandidates } from '../server/services/briefingFilter';
import {
  AppRoute,
  Article,
  CareersTab,
  CareerToolId,
  CategorySlug,
  EditorialDraft,
  PolicyPageId,
  ToolId,
} from './types/editorial';
import { EVERGREEN_ARTICLE_SUMMARIES, findArticleBySlug } from './data/articleSummaries';
import { getCategoryBySlug, mapBloggerLabelsToCategory } from './data/categories';
import { POLICY_PAGE_ID_SET } from './data/brandIdentity';
import { fetchBloggerPosts } from './services/bloggerFeed';
import {
  fetchGoogleTrendsFeed,
  fetchLiveNewsFeed,
  requestDailyBriefing,
} from './services/newsroomApi';
import {
  detectLanguageFromPath,
  routeToUrl,
  savePreferredLanguage,
} from './utils/routes';
import {
  ensureDictionaryLoaded,
  getLoadedDictionary,
  I18nProvider,
  LANGUAGE_META,
  LanguageCode,
  pickLang,
} from './i18n/index';
import {
  ensureLocaleContentLoaded,
  getLocalizedArticles,
} from './data/localizedContent';
import {
  applySeoForAICenter,
  applySeoForArticle,
  applySeoForBloggerHub,
  applySeoForBriefing,
  applySeoForCareers,
  applySeoForCategory,
  applySeoForHome,
  applySeoForNewsCenter,
  applySeoForNotFound,
  applySeoForPolicy,
  applySeoForTools,
  applySeoForTrendBattle,
  applySeoForWhatsNew,
  applyVerificationMetaTags,
} from './utils/seo';
import {
  clearVisitorActivity,
  initVisitorActivity,
  ReaderPreferences,
  ReadingGoalConfig,
  recordDailyReadActivity,
  saveVisitorActivity,
  toggleFollowedCategory,
  updateReaderPreferences,
  updateReadingGoal,
  upsertArticleProgress,
  VisitorActivityState,
} from './utils/visitorActivity';
import { trackReaderInteraction, trackSpaPageView } from './utils/thirdPartyScripts';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ConsentBanner } from './components/ConsentBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './components/HomePage';
import { LiveWorldClock } from './components/LiveWorldClock';

const SearchModal = lazy(() =>
  import('./components/SearchModal').then((m) => ({ default: m.SearchModal }))
);
const AIIntelligenceCenter = lazy(() =>
  import('./components/AIIntelligenceCenter').then((m) => ({ default: m.AIIntelligenceCenter }))
);
const NewsCenterSection = lazy(() =>
  import('./components/NewsCenterSection').then((m) => ({ default: m.NewsCenterSection }))
);
const TrendsRadar = lazy(() =>
  import('./components/TrendsRadar').then((m) => ({ default: m.TrendsRadar }))
);
const WorldIn60SecondsFeature = lazy(() =>
  import('./components/WorldIn60SecondsFeature').then((m) => ({ default: m.WorldIn60SecondsFeature }))
);
const TrendBattleFeature = lazy(() =>
  import('./components/TrendBattleFeature').then((m) => ({ default: m.TrendBattleFeature }))
);
const WhatsNewFeature = lazy(() =>
  import('./components/WhatsNewFeature').then((m) => ({ default: m.WhatsNewFeature }))
);
const ArticlePage = lazy(() =>
  import('./components/ArticlePage').then((m) => ({ default: m.ArticlePage }))
);
const CategoryPage = lazy(() =>
  import('./components/CategoryPage').then((m) => ({ default: m.CategoryPage }))
);
const ToolsHub = lazy(() =>
  import('./components/ToolsHub').then((m) => ({ default: m.ToolsHub }))
);
const BloggerThemeHub = lazy(() =>
  import('./components/BloggerThemeHub').then((m) => ({ default: m.BloggerThemeHub }))
);
const PolicyPages = lazy(() =>
  import('./components/PolicyPages').then((m) => ({ default: m.PolicyPages }))
);
const CareersPortal = lazy(() =>
  import('./components/careers/CareersPortal').then((m) => ({ default: m.CareersPortal }))
);

const DRAFTS_STORAGE_KEY = 'trendverse_editorial_drafts';
const BRIEFING_HISTORY_KEY = 'trendverse_briefing_history_v1';

const VALID_CAREERS_TABS: CareersTab[] = [
  'overview',
  'jobs',
  'internships',
  'remote',
  'fresher',
  'scholarships',
  'government',
  'tools',
];

function parseCareersTab(segment?: string): CareersTab {
  if (!segment) return 'overview';
  return VALID_CAREERS_TABS.includes(segment as CareersTab)
    ? (segment as CareersTab)
    : 'overview';
}

function resolveLabelRoute(rawLabel: string): AppRoute {
  const decoded = decodeURIComponent(rawLabel).trim();
  const lower = decoded.toLowerCase();
  if (!lower) return { view: 'home' };

  if (lower === 'careers' || lower === 'jobs' || lower === 'careers & jobs') {
    return { view: 'careers', tab: 'overview' };
  }
  if (lower === 'internships' || lower === 'student internships') {
    return { view: 'careers', tab: 'internships' };
  }
  if (lower === 'remote' || lower === 'remote jobs') {
    return { view: 'careers', tab: 'remote' };
  }
  if (lower === 'scholarships') {
    return { view: 'careers', tab: 'scholarships' };
  }
  if (lower === 'government jobs' || lower === 'government') {
    return { view: 'careers', tab: 'government' };
  }

  const exactSlug = getCategoryBySlug(lower);
  if (exactSlug) return { view: 'category', slug: exactSlug.slug };
  const mapped = mapBloggerLabelsToCategory([decoded]);
  return { view: 'category', slug: mapped.slug };
}

function resolvePolicyPageId(segment?: string): PolicyPageId {
  const cleaned = (segment || '').replace(/\.html$/i, '').toLowerCase();
  if (cleaned === 'about-us') return 'about';
  if (cleaned === 'contact-us') return 'contact';
  if (cleaned === 'privacy') return 'privacy-policy';
  if (cleaned === 'terms') return 'terms-and-conditions';
  if (POLICY_PAGE_ID_SET.has(cleaned)) return cleaned as PolicyPageId;
  return 'about';
}

function parseCurrentRoute(): { route: AppRoute; lang: LanguageCode } {
  const rawPathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const { lang, cleanPathname } = detectLanguageFromPath(rawPathname);
  const parts = cleanPathname.split('/').filter(Boolean);

  // 1. Path-based routing (/..., /hi/..., /mr/...)
  if (cleanPathname !== '/') {
    if (parts[0] === 'careers') {
      const tab = parseCareersTab(parts[1]);
      return {
        lang,
        route: {
          view: 'careers',
          tab,
          toolId: parts[2] as CareerToolId | undefined,
        },
      };
    }

    if (parts[0] === 'search' && parts[1] === 'label' && parts[2]) {
      return { lang, route: resolveLabelRoute(parts.slice(2).join('/')) };
    }

    if (parts[0] === 'category' && parts[1]) {
      const cat = getCategoryBySlug(decodeURIComponent(parts[1]).toLowerCase());
      return {
        lang,
        route: cat
          ? { view: 'category', slug: cat.slug }
          : { view: 'not-found', attemptedPath: rawPathname },
      };
    }

    if (parts[0] === 'article') {
      if (parts[1]) return { lang, route: { view: 'article', slug: decodeURIComponent(parts[1]) } };
      return { lang, route: { view: 'not-found', attemptedPath: rawPathname } };
    }

    if (parts[0] === 'tools') {
      return { lang, route: { view: 'tools', toolId: (parts[1] as ToolId) || 'word-counter' } };
    }

    if (parts[0] === 'policy' || parts[0] === 'p') {
      if (parts[1]?.replace(/\.html$/i, '').toLowerCase() === 'free-tools') {
        return { lang, route: { view: 'tools', toolId: 'word-counter' } };
      }
      return { lang, route: { view: 'policy', pageId: resolvePolicyPageId(parts[1]) } };
    }

    if (parts[0] === 'briefing') return { lang, route: { view: 'briefing' } };
    if (parts[0] === 'trend-battle') return { lang, route: { view: 'trend-battle' } };
    if (parts[0] === 'whats-new') return { lang, route: { view: 'whats-new' } };
    if (parts[0] === 'ai-center') return { lang, route: { view: 'ai-center' } };
    if (parts[0] === 'news-center') return { lang, route: { view: 'news-center' } };
    if (parts[0] === 'blogger-theme') return { lang, route: { view: 'blogger-hub' } };

    return { lang, route: { view: 'not-found', attemptedPath: rawPathname } };
  }

  // 2. Legacy Hash Route Support (never falls back to any category on empty/unknown hash)
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return { lang, route: { view: 'home' } };
  const [segment, param, subParam] = hash.split('/');
  if (segment === 'careers') {
    return {
      lang,
      route: {
        view: 'careers',
        tab: parseCareersTab(param),
        toolId: subParam as CareerToolId | undefined,
      },
    };
  }
  if (segment === 'article' && param) {
    return { lang, route: { view: 'article', slug: decodeURIComponent(param) } };
  }
  if (segment === 'category' && param) {
    const cat = getCategoryBySlug(decodeURIComponent(param).toLowerCase());
    return { lang, route: cat ? { view: 'category', slug: cat.slug } : { view: 'home' } };
  }
  if (segment === 'tools') {
    return { lang, route: { view: 'tools', toolId: (param as ToolId) || 'word-counter' } };
  }
  if (segment === 'ai-center') return { lang, route: { view: 'ai-center' } };
  if (segment === 'news-center') return { lang, route: { view: 'news-center' } };
  if (segment === 'briefing') return { lang, route: { view: 'briefing' } };
  if (segment === 'trend-battle') return { lang, route: { view: 'trend-battle' } };
  if (segment === 'whats-new') return { lang, route: { view: 'whats-new' } };
  if (segment === 'blogger-theme') return { lang, route: { view: 'blogger-hub' } };
  if (segment === 'policy' && param) {
    return { lang, route: { view: 'policy', pageId: resolvePolicyPageId(param) } };
  }
  return { lang, route: { view: 'home' } };
}

export default function App() {
  const [initialParsed] = useState(() => parseCurrentRoute());
  const [lang, setLang] = useState<LanguageCode>(initialParsed.lang);
  const [route, setRoute] = useState<AppRoute>(initialParsed.route);
  const [localeVersion, setLocaleVersion] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [useUtc, setUseUtc] = useState(false);

  // Evergreen / Blogger Articles State
  const [articles, setArticles] = useState<Article[]>(EVERGREEN_ARTICLE_SUMMARIES);
  const [connectedBlogUrl, setConnectedBlogUrl] = useState('');
  const [connectedBlogTitle, setConnectedBlogTitle] = useState<string | null>(null);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Live Global News Center State
  const [newsData, setNewsData] = useState<LiveNewsResponse | null>(null);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [autoRefreshMinutes, setAutoRefreshMinutes] = useState(5);

  // Google Trends Radar State
  const [selectedTrendGeo, setSelectedTrendGeo] = useState<TrendGeoCode>('WORLD');
  const [trendsData, setTrendsData] = useState<TrendsResponse | null>(null);
  const [trendsLoading, setTrendsLoading] = useState(true);

  // Feature 1: Your World in 60 Seconds State & History
  const [briefingCountryPref, setBriefingCountryPref] = useState('All Countries');
  const [briefingCategoryPref, setBriefingCategoryPref] = useState('All Categories');
  const [briefingCountPref, setBriefingCountPref] = useState(7);
  const [briefingHistory, setBriefingHistory] = useState<DailyBriefingResponse[]>(() => {
    try {
      const raw = localStorage.getItem(BRIEFING_HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as DailyBriefingResponse[];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          item.aiAvailable === true &&
          !item.fallbackMode &&
          !item.errorMessage &&
          Array.isArray(item.stories) &&
          item.stories.length > 0
      );
    } catch {
      return [];
    }
  });
  const [briefingData, setBriefingData] = useState<DailyBriefingResponse | null>(
    () => briefingHistory[0] ?? null
  );
  const [briefingLoading, setBriefingLoading] = useState(false);

  // Feature 3: What's New Since Your Last Visit State
  const [visitorState, setVisitorState] = useState<VisitorActivityState>(() =>
    initVisitorActivity()
  );

  // Human Editorial Draft Queue State
  const [drafts, setDrafts] = useState<EditorialDraft[]>(() => {
    try {
      const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as EditorialDraft[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.lang = LANGUAGE_META[lang].htmlLang;
    if (lang === 'en') return;
    let active = true;
    void Promise.all([
      ensureDictionaryLoaded(lang),
      ensureLocaleContentLoaded(lang),
    ]).then(() => {
      if (active) setLocaleVersion((v) => v + 1);
    });
    return () => {
      active = false;
    };
  }, [lang]);

  const navigate = useCallback(
    (nextRoute: AppRoute) => {
      setRoute(nextRoute);
      const nextUrl = routeToUrl(nextRoute, lang);
      const currentUrl = `${window.location.pathname}${window.location.hash}`;
      if (currentUrl !== nextUrl) {
        window.history.pushState(null, '', nextUrl);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lang]
  );

  const handleSwitchLanguage = useCallback(
    (nextLang: LanguageCode) => {
      if (nextLang === lang) return;
      void Promise.all([
        ensureDictionaryLoaded(nextLang),
        ensureLocaleContentLoaded(nextLang),
      ]).then(() => {
        savePreferredLanguage(nextLang);
        document.documentElement.lang = LANGUAGE_META[nextLang].htmlLang;

        let targetRoute: AppRoute = route;
        if (route.view === 'not-found') {
          targetRoute = { view: 'home' };
        } else if (
          route.view === 'article' &&
          !findArticleBySlug(route.slug, EVERGREEN_ARTICLE_SUMMARIES)
        ) {
          targetRoute = { view: 'home' };
        } else if (route.view === 'category' && !getCategoryBySlug(route.slug)) {
          targetRoute = { view: 'home' };
        }

        const nextUrl = routeToUrl(targetRoute, nextLang);
        const currentUrl = `${window.location.pathname}${window.location.hash}`;
        if (currentUrl !== nextUrl) {
          window.history.pushState(null, '', nextUrl);
        }
        setLang(nextLang);
        if (targetRoute !== route) setRoute(targetRoute);
        setLocaleVersion((v) => v + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    },
    [lang, route]
  );

  useEffect(() => {
    const onRouteChange = () => {
      const parsed = parseCurrentRoute();
      if (parsed.lang === 'en') {
        setLang('en');
        setRoute(parsed.route);
      } else {
        void Promise.all([
          ensureDictionaryLoaded(parsed.lang),
          ensureLocaleContentLoaded(parsed.lang),
        ]).then(() => {
          setLang(parsed.lang);
          setRoute(parsed.route);
          setLocaleVersion((v) => v + 1);
        });
      }
    };
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  const newsAbortRef = useRef<AbortController | null>(null);
  const newsReqIdRef = useRef(0);
  const newsInFlightRef = useRef(false);
  const lastNewsSyncMsRef = useRef(0);

  const trendsAbortRef = useRef<AbortController | null>(null);
  const trendsReqIdRef = useRef(0);

  const loadNews = useCallback(async (forceRefresh = false) => {
    if (!forceRefresh && newsInFlightRef.current) {
      return;
    }

    newsAbortRef.current?.abort();
    const controller = new AbortController();
    newsAbortRef.current = controller;
    newsInFlightRef.current = true;
    const reqId = ++newsReqIdRef.current;

    setNewsLoading(true);
    setNewsError(null);
    try {
      const data = await fetchLiveNewsFeed({
        refresh: forceRefresh,
        signal: controller.signal,
      });
      if (controller.signal.aborted || reqId !== newsReqIdRef.current) return;
      setNewsData(data);
      if (data.status === 'unavailable' && data.items.length === 0) {
        setNewsError('Upstream RSS feeds are temporarily unavailable. Select Refresh to retry.');
      } else {
        lastNewsSyncMsRef.current = Date.now();
      }
    } catch (err) {
      if (controller.signal.aborted || reqId !== newsReqIdRef.current) return;
      setNewsError(err instanceof Error ? err.message : 'Unable to refresh live news feeds.');
    } finally {
      if (reqId === newsReqIdRef.current) {
        newsInFlightRef.current = false;
        setNewsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadNews(false);
    return () => {
      newsAbortRef.current?.abort();
    };
  }, [loadNews]);

  useEffect(() => {
    if (autoRefreshMinutes <= 0) return;
    const intervalMs = autoRefreshMinutes * 60 * 1000;
    const id = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      void loadNews(true);
    }, intervalMs);

    const onVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastNewsSyncMsRef.current >= intervalMs
      ) {
        void loadNews(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [autoRefreshMinutes, loadNews]);

  const loadTrends = useCallback(async (geo: TrendGeoCode, forceRefresh = false) => {
    trendsAbortRef.current?.abort();
    const controller = new AbortController();
    trendsAbortRef.current = controller;
    const reqId = ++trendsReqIdRef.current;

    setTrendsLoading(true);
    try {
      const res = await fetchGoogleTrendsFeed(geo, forceRefresh, controller.signal);
      if (controller.signal.aborted || reqId !== trendsReqIdRef.current) return;
      setTrendsData(res);
    } catch (err) {
      if (controller.signal.aborted || reqId !== trendsReqIdRef.current) return;
      setTrendsData({
        geo,
        geoName: geo,
        sourceName: 'Google Trends Official RSS',
        sourceUrl: 'https://trends.google.com/trending',
        lastUpdated: null,
        status: 'unavailable',
        note: 'Google Trends feed could not be reached.',
        errorMessage:
          err instanceof Error ? err.message : 'Network error fetching Google Trends RSS.',
        trends: [],
      });
    } finally {
      if (reqId === trendsReqIdRef.current) {
        setTrendsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTrends(selectedTrendGeo, false);
    }, 150);
    return () => {
      window.clearTimeout(timer);
      trendsAbortRef.current?.abort();
    };
  }, [selectedTrendGeo, loadTrends]);

  // Search engine verification meta tags (when env tokens are provided)
  useEffect(() => {
    applyVerificationMetaTags();
  }, []);

  // Dynamic SEO per route
  useEffect(() => {
    const localized = connectedBlogUrl ? articles : getLocalizedArticles(lang, articles);
    let pageMeta: { contentCategory?: string; contentId?: string; toolName?: string } | undefined;

    if (route.view === 'home') applySeoForHome(lang);
    else if (route.view === 'article') {
      const found = findArticleBySlug(route.slug, localized);
      if (found) {
        applySeoForArticle(found, lang);
        pageMeta = { contentCategory: found.category, contentId: found.slug };
      } else applySeoForNotFound(lang);
    } else if (route.view === 'category') {
      const cat = getCategoryBySlug(route.slug);
      if (cat) {
        applySeoForCategory(cat, lang);
        pageMeta = { contentCategory: cat.slug, contentId: cat.slug };
      } else applySeoForNotFound(lang);
    } else if (route.view === 'tools') {
      const activeToolId = route.toolId || 'word-counter';
      applySeoForTools(route.toolId, lang);
      pageMeta = { contentCategory: 'tools_hub', contentId: activeToolId, toolName: activeToolId };
    } else if (route.view === 'policy') {
      applySeoForPolicy(route.pageId, lang);
      pageMeta = { contentCategory: 'policy', contentId: route.pageId };
    } else if (route.view === 'blogger-hub') applySeoForBloggerHub(lang);
    else if (route.view === 'ai-center') applySeoForAICenter(lang);
    else if (route.view === 'news-center') applySeoForNewsCenter(lang);
    else if (route.view === 'briefing') applySeoForBriefing(lang);
    else if (route.view === 'trend-battle') applySeoForTrendBattle(lang);
    else if (route.view === 'whats-new') applySeoForWhatsNew(lang);
    else if (route.view === 'careers') {
      applySeoForCareers(route.tab, lang);
      const careerTool = route.tab === 'tools' ? route.toolId || 'resume-builder' : undefined;
      pageMeta = {
        contentCategory: `careers_${route.tab}`,
        contentId: careerTool || route.tab,
        ...(careerTool ? { toolName: careerTool } : {}),
      };
    } else if (route.view === 'not-found') applySeoForNotFound(lang);

    trackSpaPageView(route.view, lang, pageMeta);
  }, [route, articles, connectedBlogUrl, lang, localeVersion]);

  const briefingAbortRef = useRef<AbortController | null>(null);
  const briefingReqIdRef = useRef(0);
  const briefingInFlightRef = useRef(false);

  useEffect(() => {
    return () => {
      briefingAbortRef.current?.abort();
    };
  }, []);

  const handleGenerateBriefing = async () => {
    if (briefingInFlightRef.current) return;

    briefingAbortRef.current?.abort();
    const controller = new AbortController();
    briefingAbortRef.current = controller;
    briefingInFlightRef.current = true;
    const reqId = ++briefingReqIdRef.current;

    const timeoutId = window.setTimeout(() => controller.abort(), 42_000);
    setBriefingLoading(true);
    try {
      const res = await requestDailyBriefing({
        refreshNews: false,
        country: briefingCountryPref,
        category: briefingCategoryPref,
        count: briefingCountPref,
        language: lang,
        signal: controller.signal,
      });
      if (controller.signal.aborted || reqId !== briefingReqIdRef.current) return;
      setBriefingData(res);
      if (res.aiAvailable && !res.fallbackMode && !res.errorMessage && res.stories.length > 0) {
        setBriefingHistory((prev) => {
          const next = [res, ...prev.filter((p) => p.id !== res.id)].slice(0, 14);
          try {
            localStorage.setItem(BRIEFING_HISTORY_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
    } catch (err) {
      if (reqId !== briefingReqIdRef.current) return;
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      const { candidates, note } = selectStrictMatchingCandidates(
        newsData?.items ?? [],
        briefingCountryPref,
        briefingCategoryPref,
        briefingCountPref
      );

      setBriefingData({
        id: `briefing-err-${Date.now()}`,
        aiAvailable: false,
        fallbackMode: true,
        label: pickLang(
          lang,
          'Fallback Mode · Verified Live RSS Headlines (AI Summary Unavailable)',
          'फ़ॉलबैक मोड · सत्यापित लाइव RSS सुर्खियाँ (AI सारांश अनुपलब्ध)',
          'फॉलबॅक मोड · पडताळलेल्या थेट RSS मथळ्या (AI सारांश अनुपलब्ध)'
        ),
        briefingDate: new Date().toISOString().slice(0, 10),
        generatedAt: new Date().toISOString(),
        modelName: 'gemini-4-hydrogen',
        language: lang,
        countryPreference: briefingCountryPref,
        categoryPreference: briefingCategoryPref,
        overview: '',
        stories: [],
        fallbackArticles: candidates,
        note: note || undefined,
        errorMessage: isTimeout
          ? pickLang(
              lang,
              'The briefing request timed out. Displaying verified matching RSS headlines below — please try again.',
              'ब्रीफिंग अनुरोध का समय समाप्त हो गया। नीचे सत्यापित RSS सुर्खियाँ दिखाई जा रही हैं — कृपया पुनः प्रयास करें।',
              'ब्रीफिंग विनंतीची वेळ संपली. खाली पडताळलेल्या RSS मथळ्या दाखवत आहोत — कृपया पुन्हा प्रयत्न करा.'
            )
          : err instanceof Error
          ? err.message
          : pickLang(
              lang,
              'Unable to reach briefing endpoint. Displaying verified matching RSS headlines below.',
              'ब्रीफिंग सेवा से संपर्क नहीं हो सका। नीचे सत्यापित RSS सुर्खियाँ दिखाई जा रही हैं।',
              'ब्रीफिंग सेवेशी संपर्क साधता आला नाही. खाली पडताळलेल्या RSS मथळ्या दाखवत आहोत.'
            ),
      });
    } finally {
      window.clearTimeout(timeoutId);
      if (reqId === briefingReqIdRef.current) {
        briefingInFlightRef.current = false;
        setBriefingLoading(false);
      }
    }
  };

  const handleClearBriefingHistory = () => {
    setBriefingHistory([]);
    try {
      localStorage.removeItem(BRIEFING_HISTORY_KEY);
    } catch {
      // ignore
    }
  };

  // Visitor Activity Handlers (What's New Since Your Last Visit & Reader Intelligence)
  const handleMarkRead = useCallback(
    (item: {
      id: string;
      title: string;
      category: string;
      publisher: string;
      url: string;
      isInternalSlug?: string;
    }) => {
      const nowIso = new Date().toISOString();
      setVisitorState((prev) => {
        const updatedBase: VisitorActivityState = {
          ...prev,
          readMap: { ...prev.readMap, [item.id]: nowIso },
          readingHistory: [
            {
              id: item.id,
              title: item.title,
              category: item.category,
              publisher: item.publisher,
              url: item.url,
              readAt: nowIso,
              isInternalSlug: item.isInternalSlug,
            },
            ...prev.readingHistory.filter((h) => h.id !== item.id),
          ].slice(0, 40),
        };
        return recordDailyReadActivity(updatedBase, {
          storyId: item.id,
          category: item.category,
          isInternalSlug: item.isInternalSlug,
          estimatedMinutes: item.isInternalSlug ? 6 : 3,
        });
      });
    },
    []
  );

  const handleToggleSave = useCallback(
    (item: {
      id: string;
      title: string;
      category: string;
      publisher: string;
      url: string;
      publishedAt: string;
      isInternalSlug?: string;
    }) => {
      const nowIso = new Date().toISOString();
      setVisitorState((prev) => {
        const exists = prev.savedItems.some((s) => s.id === item.id || (item.isInternalSlug && s.isInternalSlug === item.isInternalSlug));
        trackReaderInteraction({
          action: exists ? 'unsave_article' : 'save_article',
          contentCategory: item.category,
          contentId: item.isInternalSlug || item.id,
          lang,
          location: route.view,
        });
        const savedItems = exists
          ? prev.savedItems.filter(
              (s) => s.id !== item.id && !(item.isInternalSlug && s.isInternalSlug === item.isInternalSlug)
            )
          : [
              {
                id: item.id,
                title: item.title,
                category: item.category,
                publisher: item.publisher,
                url: item.url,
                publishedAt: item.publishedAt,
                savedAt: nowIso,
                isInternalSlug: item.isInternalSlug,
              },
              ...prev.savedItems,
            ];
        const next = { ...prev, savedItems };
        saveVisitorActivity(next);
        return next;
      });
    },
    [lang, route.view]
  );

  const handleUpdateArticleProgress = useCallback(
    (slug: string, category: CategorySlug, scrollPct: number) => {
      setVisitorState((prev) => upsertArticleProgress(prev, slug, category, scrollPct));
    },
    []
  );

  const handleToggleFollowCategory = useCallback(
    (category: CategorySlug) => {
      setVisitorState((prev) => {
        const wasFollowing = prev.followedCategories.includes(category);
        trackReaderInteraction({
          action: wasFollowing ? 'unfollow_topic' : 'follow_topic',
          contentCategory: category,
          contentId: category,
          lang,
          location: route.view,
        });
        return toggleFollowedCategory(prev, category);
      });
    },
    [lang, route.view]
  );

  const handleUpdateReaderPrefs = useCallback(
    (patch: Partial<ReaderPreferences>) => {
      trackReaderInteraction({
        action: 'update_reader_prefs',
        lang,
        location: route.view,
      });
      setVisitorState((prev) => updateReaderPreferences(prev, patch));
    },
    [lang, route.view]
  );

  const handleUpdateReadingGoal = useCallback(
    (patch: Partial<ReadingGoalConfig>) => {
      trackReaderInteraction({
        action: 'update_reading_goal',
        lang,
        location: route.view,
      });
      setVisitorState((prev) => updateReadingGoal(prev, patch));
    },
    [lang, route.view]
  );

  const handleUpdateVisitCheckpoint = useCallback(() => {
    const nowIso = new Date().toISOString();
    setVisitorState((prev) => {
      const next: VisitorActivityState = {
        ...prev,
        isReturningVisitor: true,
        previousVisitAt: nowIso,
        currentVisitAt: nowIso,
      };
      saveVisitorActivity(next);
      return next;
    });
  }, []);

  const handleClearLocalHistory = useCallback(() => {
    setVisitorState(clearVisitorActivity());
  }, []);

  const persistDrafts = (next: EditorialDraft[]) => {
    setDrafts(next);
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSaveDraft = (draft: EditorialDraft) => {
    if (drafts.some((d) => d.sourceUrl === draft.sourceUrl)) return;
    persistDrafts([draft, ...drafts]);
  };

  const handleApproveDraft = (id: string) => {
    persistDrafts(
      drafts.map((d) => (d.id === id ? { ...d, status: 'approved-for-blogger' } : d))
    );
  };

  const handleRemoveDraft = (id: string) => {
    persistDrafts(drafts.filter((d) => d.id !== id));
  };

  const handleConnectBlog = async (url: string) => {
    setFeedLoading(true);
    setFeedError(null);
    try {
      const res = await fetchBloggerPosts(url, { maxResults: 12 });
      if (res.articles.length === 0) {
        setFeedError('Connected successfully, but no published posts were found in that feed.');
      } else {
        setArticles(res.articles);
        setConnectedBlogUrl(url);
        setConnectedBlogTitle(res.blogTitle);
      }
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'Unable to connect Blogger feed.');
    } finally {
      setFeedLoading(false);
    }
  };

  const handleResetFeed = () => {
    setArticles(EVERGREEN_ARTICLE_SUMMARIES);
    setConnectedBlogUrl('');
    setConnectedBlogTitle(null);
    setFeedError(null);
  };

  const t = getLoadedDictionary(lang);
  const localizedArticles = connectedBlogUrl ? articles : getLocalizedArticles(lang, articles);
  const publicArticles = localizedArticles.filter(
    (a) => a.editorialStatus !== 'draft-pending-review'
  );
  const activeArticle =
    route.view === 'article' ? findArticleBySlug(route.slug, localizedArticles) ?? null : null;

  return (
    <I18nProvider lang={lang} onSwitchLanguage={handleSwitchLanguage}>
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t.header.skipToContent}
      </a>

      <Header
        currentRoute={route}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main id="main-content" className="flex-1">
        <ErrorBoundary
          key={`${lang}:${route.view}`}
          lang={lang}
          onResetToHome={() => navigate({ view: 'home' })}
        >
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-16 text-sm text-slate-500">
              {t.common.loadingSection}
            </div>
          }
        >
        {route.view === 'home' && (
          <HomePage
            articles={publicArticles}
            liveBlogTitle={connectedBlogTitle}
            useUtc={useUtc}
            onToggleUtc={setUseUtc}
            newsData={newsData}
            newsLoading={newsLoading}
            newsError={newsError}
            autoRefreshMinutes={autoRefreshMinutes}
            onChangeAutoRefresh={setAutoRefreshMinutes}
            onRefreshNews={() => void loadNews(true)}
            trendsData={trendsData}
            selectedTrendGeo={selectedTrendGeo}
            trendsLoading={trendsLoading}
            onSelectTrendGeo={setSelectedTrendGeo}
            onRefreshTrends={() => void loadTrends(selectedTrendGeo, true)}
            briefingData={briefingData}
            briefingHistory={briefingHistory}
            briefingLoading={briefingLoading}
            briefingCountryPref={briefingCountryPref}
            briefingCategoryPref={briefingCategoryPref}
            briefingCountPref={briefingCountPref}
            onChangeBriefingCountry={setBriefingCountryPref}
            onChangeBriefingCategory={setBriefingCategoryPref}
            onChangeBriefingCount={setBriefingCountPref}
            onGenerateBriefing={() => void handleGenerateBriefing()}
            onSelectBriefingHistory={setBriefingData}
            onClearBriefingHistory={handleClearBriefingHistory}
            onSaveDraft={handleSaveDraft}
            savedDraftUrls={drafts.map((d) => d.sourceUrl)}
            visitorState={visitorState}
            onMarkRead={handleMarkRead}
            onToggleSave={handleToggleSave}
            onToggleFollowCategory={handleToggleFollowCategory}
            onClearLocalHistory={handleClearLocalHistory}
            onUpdateVisitCheckpoint={handleUpdateVisitCheckpoint}
            onNavigate={navigate}
          />
        )}

        {route.view === 'briefing' && (
          <div>
            <LiveWorldClock useUtc={useUtc} onToggleUtc={setUseUtc} />
            <WorldIn60SecondsFeature
              mode="page"
              briefing={briefingData}
              history={briefingHistory}
              loading={briefingLoading}
              useUtc={useUtc}
              countryPref={briefingCountryPref}
              categoryPref={briefingCategoryPref}
              countPref={briefingCountPref}
              onChangeCountry={setBriefingCountryPref}
              onChangeCategory={setBriefingCategoryPref}
              onChangeCount={setBriefingCountPref}
              onGenerate={() => void handleGenerateBriefing()}
              onSelectHistoryItem={setBriefingData}
              onClearHistory={handleClearBriefingHistory}
              onSaveDraft={handleSaveDraft}
              savedDraftUrls={drafts.map((d) => d.sourceUrl)}
              onNavigate={navigate}
            />
          </div>
        )}

        {route.view === 'trend-battle' && (
          <div>
            <LiveWorldClock useUtc={useUtc} onToggleUtc={setUseUtc} />
            <TrendBattleFeature mode="page" useUtc={useUtc} onNavigate={navigate} />
          </div>
        )}

        {route.view === 'whats-new' && (
          <div>
            <LiveWorldClock useUtc={useUtc} onToggleUtc={setUseUtc} />
            <WhatsNewFeature
              mode="page"
              visitorState={visitorState}
              liveNews={newsData?.items ?? []}
              articles={publicArticles}
              trends={trendsData?.trends ?? []}
              useUtc={useUtc}
              onMarkRead={handleMarkRead}
              onToggleSave={handleToggleSave}
              onToggleFollowCategory={handleToggleFollowCategory}
              onClearLocalHistory={handleClearLocalHistory}
              onUpdateVisitCheckpoint={handleUpdateVisitCheckpoint}
              onNavigate={navigate}
            />
          </div>
        )}

        {route.view === 'careers' && (
          <CareersPortal
            activeTab={route.tab}
            initialToolId={route.toolId}
            onNavigate={navigate}
          />
        )}

        {route.view === 'news-center' && (
          <div>
            <LiveWorldClock useUtc={useUtc} onToggleUtc={setUseUtc} />
            <NewsCenterSection
              mode="page"
              data={newsData}
              loading={newsLoading}
              error={newsError}
              useUtc={useUtc}
              autoRefreshMinutes={autoRefreshMinutes}
              onChangeAutoRefresh={setAutoRefreshMinutes}
              onManualRefresh={() => void loadNews(true)}
            />
            <TrendsRadar
              data={trendsData}
              selectedGeo={selectedTrendGeo}
              loading={trendsLoading}
              useUtc={useUtc}
              onSelectGeo={setSelectedTrendGeo}
              onRefresh={() => void loadTrends(selectedTrendGeo, true)}
            />
          </div>
        )}

        {route.view === 'ai-center' && (
          <div>
            <LiveWorldClock useUtc={useUtc} onToggleUtc={setUseUtc} />
            <AIIntelligenceCenter
              mode="page"
              newsItems={newsData?.items ?? []}
              articles={publicArticles}
              useUtc={useUtc}
              onNavigate={navigate}
            />
          </div>
        )}

        {route.view === 'article' && activeArticle && (
          <ArticlePage
            article={activeArticle}
            allArticles={publicArticles}
            visitorState={visitorState}
            isSaved={visitorState.savedItems.some(
              (item) => item.id === activeArticle.id || item.isInternalSlug === activeArticle.slug
            )}
            onMarkRead={handleMarkRead}
            onUpdateProgress={handleUpdateArticleProgress}
            onToggleFollowCategory={handleToggleFollowCategory}
            onUpdateReaderPrefs={handleUpdateReaderPrefs}
            onToggleSave={(art) =>
              handleToggleSave({
                id: art.id,
                title: art.title,
                category: art.categoryName,
                publisher: art.authorName,
                url: routeToUrl({ view: 'article', slug: art.slug }, lang),
                publishedAt: art.publishedAt,
                isInternalSlug: art.slug,
              })
            }
            onNavigate={navigate}
          />
        )}

        {(route.view === 'not-found' || (route.view === 'article' && !activeArticle)) && (
          <section className="mx-auto max-w-[820px] px-4 sm:px-6 py-16">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-2">
                {t.notFound.badge}
              </p>
              <h1 className="font-display text-3xl font-semibold text-slate-900">
                {t.notFound.title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {t.notFound.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold">
                <a
                  href={routeToUrl({ view: 'home' }, lang)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate({ view: 'home' });
                  }}
                  className="rounded-lg bg-[#0b1324] px-4 py-2 text-white hover:bg-slate-800"
                >
                  {t.notFound.returnHomeBtn}
                </a>
                <a
                  href={routeToUrl({ view: 'news-center' }, lang)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate({ view: 'news-center' });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-800 hover:border-blue-500"
                >
                  {t.notFound.newsCenterBtn}
                </a>
                <a
                  href={routeToUrl({ view: 'policy', pageId: 'about' }, lang)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate({ view: 'policy', pageId: 'about' });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-800 hover:border-blue-500"
                >
                  {t.notFound.aboutBtn}
                </a>
              </div>
            </div>
          </section>
        )}

        {route.view === 'category' && (
          <CategoryPage
            slug={route.slug}
            articles={publicArticles}
            visitorState={visitorState}
            onToggleFollowCategory={handleToggleFollowCategory}
            onToggleSave={(art) =>
              handleToggleSave({
                id: art.id,
                title: art.title,
                category: art.categoryName,
                publisher: art.authorName,
                url: routeToUrl({ view: 'article', slug: art.slug }, lang),
                publishedAt: art.publishedAt,
                isInternalSlug: art.slug,
              })
            }
            onNavigate={navigate}
          />
        )}

        {route.view === 'tools' && (
          <ToolsHub
            activeTool={route.toolId || 'word-counter'}
            isSpecificToolRoute={Boolean(route.toolId)}
            onSelectTool={(toolId) => navigate({ view: 'tools', toolId })}
            onNavigate={navigate}
          />
        )}

        {route.view === 'blogger-hub' && (
          <BloggerThemeHub
            connectedBlogUrl={connectedBlogUrl}
            connectedBlogTitle={connectedBlogTitle}
            feedLoading={feedLoading}
            feedError={feedError}
            drafts={drafts}
            visitorState={visitorState}
            articles={publicArticles}
            onUpdateReadingGoal={handleUpdateReadingGoal}
            onToggleFollowCategory={handleToggleFollowCategory}
            onClearLocalHistory={handleClearLocalHistory}
            onApproveDraft={handleApproveDraft}
            onRemoveDraft={handleRemoveDraft}
            onConnectBlog={handleConnectBlog}
            onResetFeed={handleResetFeed}
            onNavigate={navigate}
          />
        )}

        {route.view === 'policy' && (
          <PolicyPages
            pageId={route.pageId}
            onNavigate={navigate}
          />
        )}
        </Suspense>
        </ErrorBoundary>
      </main>

      <Footer onNavigate={navigate} />

      {searchOpen && (
        <Suspense fallback={null}>
          <SearchModal
            isOpen={searchOpen}
            onClose={() => setSearchOpen(false)}
            articles={publicArticles}
            liveNews={newsData?.items ?? []}
            trends={trendsData?.trends ?? []}
            onNavigate={navigate}
          />
        </Suspense>
      )}

      <ConsentBanner onNavigate={navigate} />
    </div>
    </I18nProvider>
  );
}
