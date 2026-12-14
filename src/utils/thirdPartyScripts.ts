import { PrivacyConsentState } from './consent';

export const GA_MEASUREMENT_ID = 'G-TN4QF7535G';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    adsbygoogle?: unknown[];
  }
}

let adsenseLoaded = false;
let lastConsentPushKey = '';
let initialPageLoadSeen = false;
let lastTrackedSpaPath = '';
let currentPageType = 'home';
let currentPageLanguage = 'en';

export function isGa4Installed(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  return Boolean(
    typeof window.gtag === 'function' &&
      document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"]`)
  );
}

function ensureGtagInterface(): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
}

function sanitizeEventString(value: string, maxLength = 80): string {
  return value.trim().slice(0, maxLength);
}

function sanitizePathOrLabel(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/')) {
    return trimmed.split(/[?#]/)[0].slice(0, 120) || '/';
  }
  return trimmed.slice(0, 80);
}

export function getNormalizedAdSenseClientId(): string | null {
  const raw = (import.meta.env?.VITE_ADSENSE_PUBLISHER_ID || '').trim();
  if (!raw) return null;
  const prefixed = raw.startsWith('ca-') ? raw : `ca-${raw}`;
  return /^ca-pub-\d{10,20}$/.test(prefixed) ? prefixed : null;
}

export function isAdSenseActive(): boolean {
  return (
    import.meta.env?.VITE_ADSENSE_ENABLED === 'true' &&
    Boolean(getNormalizedAdSenseClientId())
  );
}

export function getAdSenseSlotId(
  variant: 'leaderboard' | 'rectangle' | 'in-article'
): string | null {
  const raw =
    variant === 'leaderboard'
      ? import.meta.env?.VITE_ADSENSE_SLOT_LEADERBOARD
      : variant === 'rectangle'
      ? import.meta.env?.VITE_ADSENSE_SLOT_RECTANGLE
      : import.meta.env?.VITE_ADSENSE_SLOT_IN_ARTICLE;
  const trimmed = (raw || '').trim();
  return /^\d{6,20}$/.test(trimmed) ? trimmed : null;
}

export function syncThirdPartyScriptsWithConsent(consent: PrivacyConsentState): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  ensureGtagInterface();

  // 1. Synchronize Google Consent Mode v2 for direct GA4 (G-TN4QF7535G) & AdSense without PII
  const analyticsStatus = consent.analytics ? 'granted' : 'denied';
  const adStatus = consent.advertising ? 'granted' : 'denied';
  const consentKey = `${consent.decided}:${analyticsStatus}:${adStatus}`;

  if (consentKey !== lastConsentPushKey) {
    lastConsentPushKey = consentKey;
    window.gtag?.('consent', 'update', {
      analytics_storage: analyticsStatus,
      ad_storage: adStatus,
      ad_user_data: adStatus,
      ad_personalization: adStatus,
      personalization_storage: analyticsStatus,
    });
    window.gtag?.('set', 'ads_data_redaction', !consent.advertising);
    window.gtag?.('set', 'url_passthrough', false);
  }

  // 2. Google AdSense (prevent duplicate injection if verification script is already in <head>;
  // only dynamically inject when explicitly enabled, valid client ID set, AND advertising consent granted)
  const existingAdsenseScript = document.querySelector(
    'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"], script[data-trendverse-adsense="true"]'
  );
  if (existingAdsenseScript) {
    adsenseLoaded = true;
    return;
  }

  const adsClient = getNormalizedAdSenseClientId();
  if (isAdSenseActive() && adsClient && consent.advertising && !adsenseLoaded) {
    adsenseLoaded = true;
    const adScript = document.createElement('script');
    adScript.async = true;
    adScript.crossOrigin = 'anonymous';
    adScript.dataset.trendverseAdsense = 'true';
    adScript.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsClient)}`;
    document.head.appendChild(adScript);
  }
}

export interface SpaPageViewMeta {
  contentCategory?: string;
  contentId?: string;
  toolName?: string;
}

/**
 * Send deduplicated GA4 page_view and SPA page_navigation events via gtag.js.
 * Strips query parameters and hash fragments so search inputs or PII are never transmitted.
 * Deduplicates by cleanPath so React StrictMode double-mounts or async locale loads never double-count.
 */
export function trackSpaPageView(
  routeView: string,
  lang?: string,
  meta?: SpaPageViewMeta
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const rawPath = (window.location.pathname || '/').split(/[?#]/)[0];
  const cleanPath = rawPath.replace(/\/+$/, '') || '/';
  const pageType = sanitizeEventString(routeView, 40) || 'home';
  const cleanLang = lang ? sanitizeEventString(lang, 10) : currentPageLanguage;

  currentPageType = pageType;
  currentPageLanguage = cleanLang;

  if (initialPageLoadSeen && cleanPath === lastTrackedSpaPath) {
    return;
  }

  const previousPath = lastTrackedSpaPath;
  const isSpaNavigation = initialPageLoadSeen && previousPath !== '' && previousPath !== cleanPath;

  initialPageLoadSeen = true;
  lastTrackedSpaPath = cleanPath;

  ensureGtagInterface();

  const cleanCategory = meta?.contentCategory
    ? sanitizeEventString(meta.contentCategory, 50)
    : undefined;
  const cleanContentId = meta?.contentId
    ? sanitizeEventString(meta.contentId, 100)
    : undefined;
  const cleanToolName = meta?.toolName
    ? sanitizeEventString(meta.toolName, 50)
    : undefined;

  window.gtag?.('event', 'page_view', {
    page_title: document.title,
    page_path: cleanPath,
    page_location: `${window.location.origin}${cleanPath}`,
    language: cleanLang,
    page_language: cleanLang,
    page_type: pageType,
    route_view: pageType,
    ...(cleanCategory ? { content_category: cleanCategory } : {}),
    ...(cleanContentId ? { content_id: cleanContentId } : {}),
    ...(cleanToolName ? { tool_name: cleanToolName } : {}),
  });

  if (isSpaNavigation) {
    window.gtag?.('event', 'page_navigation', {
      from_path: previousPath,
      to_path: cleanPath,
      language: cleanLang,
      page_language: cleanLang,
      page_type: pageType,
      route_view: pageType,
      navigation_type: 'spa',
    });
  }
}

export function trackCtaClick(params: {
  ctaName: string;
  ctaLocation: string;
  destination?: string;
  contentCategory?: string;
  contentId?: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  const cleanDest = sanitizePathOrLabel(params.destination);
  window.gtag?.('event', 'cta_click', {
    cta_name: sanitizeEventString(params.ctaName, 60),
    cta_location: sanitizeEventString(params.ctaLocation, 60),
    language: currentPageLanguage,
    page_type: currentPageType,
    ...(cleanDest ? { link_destination: cleanDest } : {}),
    ...(params.contentCategory
      ? { content_category: sanitizeEventString(params.contentCategory, 50) }
      : {}),
    ...(params.contentId
      ? { content_id: sanitizeEventString(params.contentId, 100) }
      : {}),
  });
}

export function trackFormSubmit(params: {
  formName: string;
  formLocation: string;
  formCategory?: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  const cleanCat = params.formCategory ? sanitizeEventString(params.formCategory, 60) : undefined;
  window.gtag?.('event', 'form_submit', {
    form_name: sanitizeEventString(params.formName, 60),
    form_location: sanitizeEventString(params.formLocation, 60),
    language: currentPageLanguage,
    page_type: currentPageType,
    ...(cleanCat ? { form_category: cleanCat, content_category: cleanCat } : {}),
  });
}

let lastArticleViewKey = '';
const trackedArticleEngagementKeys = new Set<string>();

export function trackArticleView(params: {
  slug: string;
  category: string;
  lang: string;
  title: string;
}): void {
  if (typeof window === 'undefined') return;
  const key = `${params.lang}:${params.slug}`;
  if (key === lastArticleViewKey) return;
  lastArticleViewKey = key;
  ensureGtagInterface();
  const cleanSlug = sanitizeEventString(params.slug, 100);
  const cleanCategory = sanitizeEventString(params.category, 40);
  const cleanLang = sanitizeEventString(params.lang, 10);
  window.gtag?.('event', 'article_view', {
    language: cleanLang,
    page_type: 'article',
    content_category: cleanCategory,
    content_id: cleanSlug,
    article_slug: cleanSlug,
    article_category: cleanCategory,
    page_language: cleanLang,
    article_title: sanitizeEventString(params.title, 100),
  });
}

export function trackArticleEngagement(params: {
  slug: string;
  category: string;
  lang: string;
  trigger: 'scroll_60' | 'read_15s';
}): void {
  if (typeof window === 'undefined') return;
  const key = `${params.lang}:${params.slug}`;
  if (trackedArticleEngagementKeys.has(key)) return;
  trackedArticleEngagementKeys.add(key);
  ensureGtagInterface();
  const cleanSlug = sanitizeEventString(params.slug, 100);
  const cleanCategory = sanitizeEventString(params.category, 40);
  const cleanLang = sanitizeEventString(params.lang, 10);
  window.gtag?.('event', 'article_engagement', {
    language: cleanLang,
    page_type: 'article',
    content_category: cleanCategory,
    content_id: cleanSlug,
    article_slug: cleanSlug,
    article_category: cleanCategory,
    page_language: cleanLang,
    engagement_trigger: params.trigger,
  });
}

export function trackRelatedArticleClick(params: {
  targetSlug: string;
  targetCategory: string;
  sourceSlug?: string;
  sourceCategory?: string;
  lang: string;
  location: 'article_related' | 'article_contextual' | 'category_cross_desk';
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  const cleanLang = sanitizeEventString(params.lang, 10);
  const cleanTargetSlug = sanitizeEventString(params.targetSlug, 100);
  const cleanTargetCategory = sanitizeEventString(params.targetCategory, 40);
  window.gtag?.('event', 'related_article_click', {
    language: cleanLang,
    page_type: currentPageType,
    content_category: cleanTargetCategory,
    content_id: cleanTargetSlug,
    ...(params.sourceSlug
      ? { source_content_id: sanitizeEventString(params.sourceSlug, 100) }
      : {}),
    ...(params.sourceCategory
      ? { source_category: sanitizeEventString(params.sourceCategory, 40) }
      : {}),
    ui_location: params.location,
  });
}

export function trackSearch(params: {
  scopeFilter: string;
  queryLength: number;
  dateFilter?: string;
  resultsCount?: number;
  lang?: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  const cleanLang = sanitizeEventString(params.lang || currentPageLanguage, 10);
  window.gtag?.('event', 'search', {
    language: cleanLang,
    page_type: currentPageType,
    search_scope: sanitizeEventString(params.scopeFilter, 30),
    query_length: Math.max(0, Math.min(200, Math.round(params.queryLength))),
    ...(typeof params.resultsCount === 'number'
      ? { results_count: Math.max(0, Math.round(params.resultsCount)) }
      : {}),
    ...(params.dateFilter ? { date_filter: sanitizeEventString(params.dateFilter, 16) } : {}),
  });
}

export function trackSearchResultClick(params: {
  resultType: 'news' | 'article' | 'trend' | 'ai-tool' | 'utility';
  resultId: string;
  scopeFilter: string;
  contentCategory?: string;
  toolName?: string;
  lang?: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  const cleanLang = sanitizeEventString(params.lang || currentPageLanguage, 10);
  const cleanId = sanitizeEventString(params.resultId, 100);
  window.gtag?.('event', 'search_result_click', {
    language: cleanLang,
    page_type: currentPageType,
    result_type: params.resultType,
    result_id: cleanId,
    content_id: cleanId,
    search_scope: sanitizeEventString(params.scopeFilter, 30),
    ...(params.contentCategory
      ? { content_category: sanitizeEventString(params.contentCategory, 40) }
      : {}),
    ...(params.toolName ? { tool_name: sanitizeEventString(params.toolName, 50) } : {}),
  });
}

export function trackLanguageSelect(params: {
  nextLang: string;
  previousLang: string;
  location: string;
}): void {
  if (typeof window === 'undefined') return;
  if (params.nextLang === params.previousLang) return;
  ensureGtagInterface();
  const cleanNext = sanitizeEventString(params.nextLang, 10);
  window.gtag?.('event', 'language_select', {
    language: cleanNext,
    selected_language: cleanNext,
    previous_language: sanitizeEventString(params.previousLang, 10),
    page_type: currentPageType,
    ui_location: sanitizeEventString(params.location, 40),
  });
}

export function trackCategoryClick(params: {
  categorySlug: string;
  location: string;
  lang: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  const cleanSlug = sanitizeEventString(params.categorySlug, 40);
  const cleanLang = sanitizeEventString(params.lang, 10);
  window.gtag?.('event', 'category_click', {
    language: cleanLang,
    page_type: currentPageType,
    content_category: cleanSlug,
    category_slug: cleanSlug,
    ui_location: sanitizeEventString(params.location, 40),
    page_language: cleanLang,
  });
}

const trackedToolValueKeys = new Set<string>();

export function trackToolUsage(params: {
  toolName: string;
  action: string;
  location: 'tools_hub' | 'careers_tools';
  lang?: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  const cleanTool = sanitizeEventString(params.toolName, 50);
  const cleanAction = sanitizeEventString(params.action, 40);
  const cleanLang = sanitizeEventString(params.lang || currentPageLanguage, 10);
  const pageType = params.location === 'careers_tools' ? 'careers' : 'tools';

  window.gtag?.('event', 'tool_usage', {
    language: cleanLang,
    page_type: pageType,
    tool_name: cleanTool,
    content_id: cleanTool,
    content_category: params.location,
    tool_action: cleanAction,
    ui_location: params.location,
  });

  if (cleanAction !== 'select_tab' && cleanAction !== 'clear') {
    const valueKey = `${params.location}:${cleanTool}`;
    if (!trackedToolValueKeys.has(valueKey)) {
      trackedToolValueKeys.add(valueKey);
      window.gtag?.('event', 'tool_value_action', {
        language: cleanLang,
        page_type: pageType,
        tool_name: cleanTool,
        content_id: cleanTool,
        content_category: params.location,
        tool_action: cleanAction,
        ui_location: params.location,
      });
    }
  }
}

export function trackCareersOutboundApply(params: {
  publisher: string;
  destinationUrl: string;
  employmentType?: string;
  lang?: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  let host = 'external';
  try {
    host = new URL(params.destinationUrl).hostname.replace(/^www\./, '');
  } catch {
    host = 'external';
  }
  const cleanLang = sanitizeEventString(params.lang || currentPageLanguage, 10);
  window.gtag?.('event', 'careers_outbound_apply', {
    language: cleanLang,
    page_type: 'careers',
    content_category: 'careers',
    source_publisher: sanitizeEventString(params.publisher, 60),
    destination_host: sanitizeEventString(host, 80),
    ...(params.employmentType
      ? { employment_type: sanitizeEventString(params.employmentType, 30) }
      : {}),
  });
}

export function trackContactSubmit(params: {
  topic: string;
  lang?: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  const cleanLang = sanitizeEventString(params.lang || currentPageLanguage, 10);
  window.gtag?.('event', 'contact_submit', {
    language: cleanLang,
    page_type: 'policy',
    content_category: 'contact',
    contact_topic: sanitizeEventString(params.topic, 60),
  });
}

export function trackOutboundSourceClick(params: {
  publisher: string;
  destinationUrl: string;
  location: string;
  contentCategory?: string;
  lang?: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  let host = 'external';
  try {
    host = new URL(params.destinationUrl).hostname.replace(/^www\./, '');
  } catch {
    host = 'external';
  }
  const cleanLang = sanitizeEventString(params.lang || currentPageLanguage, 10);
  window.gtag?.('event', 'outbound_source_click', {
    language: cleanLang,
    page_type: currentPageType,
    ...(params.contentCategory
      ? { content_category: sanitizeEventString(params.contentCategory, 40) }
      : {}),
    source_publisher: sanitizeEventString(params.publisher, 60),
    destination_host: sanitizeEventString(host, 80),
    ui_location: sanitizeEventString(params.location, 40),
  });
}

export function trackReaderInteraction(params: {
  action:
    | 'save_article'
    | 'unsave_article'
    | 'follow_topic'
    | 'unfollow_topic'
    | 'update_reader_prefs'
    | 'update_reading_goal'
    | 'resume_reading';
  contentCategory?: string;
  contentId?: string;
  lang?: string;
  location?: string;
}): void {
  if (typeof window === 'undefined') return;
  ensureGtagInterface();
  const cleanLang = sanitizeEventString(params.lang || currentPageLanguage, 10);
  window.gtag?.('event', 'reader_interaction', {
    language: cleanLang,
    page_type: currentPageType,
    reader_action: params.action,
    ...(params.contentCategory
      ? { content_category: sanitizeEventString(params.contentCategory, 40) }
      : {}),
    ...(params.contentId
      ? { content_id: sanitizeEventString(params.contentId, 100) }
      : {}),
    ...(params.location
      ? { ui_location: sanitizeEventString(params.location, 40) }
      : {}),
  });
}
