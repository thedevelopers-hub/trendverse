import { AppRoute } from '../types/editorial';
import { getCategoryBySlug } from '../data/categories';
import type { LanguageCode } from '../i18n/types';

export const PRODUCTION_SITE_URL = 'https://globaletrends.vercel.app';
export const LANGUAGE_STORAGE_KEY = 'trendverse_lang_v1';

/**
 * Resolves the canonical production origin for metadata, Open Graph, hreflang, and sitemaps.
 * Always normalizes to the configured site URL (defaulting to globaletrends.vercel.app)
 * so preview subdomains, redirect aliases, or local dev ports never leak into canonical tags.
 */
export function getCanonicalOrigin(): string {
  const configured =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) || '';
  const trimmed = configured.trim().replace(/\/+$/, '');
  if (
    trimmed &&
    /^https?:\/\//i.test(trimmed) &&
    !trimmed.includes('example.com') &&
    !trimmed.includes('YOUR-DOMAIN') &&
    !trimmed.includes('trendverse-ten.vercel.app')
  ) {
    return trimmed;
  }
  return PRODUCTION_SITE_URL;
}

export function detectLanguageFromPath(rawPathname: string): {
  lang: LanguageCode;
  cleanPathname: string;
} {
  const trimmed = (rawPathname || '/').replace(/\/+$/, '') || '/';
  const segments = trimmed.split('/').filter(Boolean);
  const first = segments[0]?.toLowerCase();

  if (first === 'hi' || first === 'mr') {
    const rest = segments.slice(1).join('/');
    return {
      lang: first,
      cleanPathname: rest ? `/${rest}` : '/',
    };
  }

  return {
    lang: 'en',
    cleanPathname: trimmed,
  };
}

/**
 * Normalizes a language-neutral route path to its exact canonical URL path
 * enforcing trailingSlash: false across all languages (root "/" for English home,
 * "/hi" for Hindi home, "/mr" for Marathi home, "/hi/news-center", etc.).
 */
export function localizePath(cleanPath: string, lang: LanguageCode = 'en'): string {
  const normalized = (cleanPath || '/').replace(/\/+$/, '') || '/';
  if (lang === 'en') {
    return normalized;
  }
  return normalized === '/' ? `/${lang}` : `/${lang}${normalized}`;
}

export function routeToBasePath(route: AppRoute): string {
  switch (route.view) {
    case 'careers': {
      if (route.tab === 'overview') return '/careers';
      if (route.tab === 'tools' && route.toolId) return `/careers/tools/${route.toolId}`;
      return `/careers/${route.tab}`;
    }
    case 'home':
      return '/';
    case 'article':
      return `/article/${encodeURIComponent(route.slug)}`;
    case 'category': {
      const cat = getCategoryBySlug(route.slug);
      return `/search/label/${encodeURIComponent(cat?.bloggerLabel || route.slug)}`;
    }
    case 'tools':
      return route.toolId ? `/tools/${encodeURIComponent(route.toolId)}` : '/tools';
    case 'ai-center':
      return '/ai-center';
    case 'news-center':
      return '/news-center';
    case 'briefing':
      return '/briefing';
    case 'trend-battle':
      return '/trend-battle';
    case 'whats-new':
      return '/whats-new';
    case 'blogger-hub':
      return '/blogger-theme';
    case 'policy':
      return `/policy/${encodeURIComponent(route.pageId)}`;
    case 'not-found':
      return route.attemptedPath || '/404';
  }
}

export function routeToUrl(route: AppRoute, lang: LanguageCode = 'en'): string {
  const basePath = routeToBasePath(route);
  if (route.view === 'not-found') {
    return basePath;
  }
  return localizePath(basePath, lang);
}

export function savePreferredLanguage(lang: LanguageCode): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    }
  } catch {
    // Ignore storage restriction
  }
}

export function loadPreferredLanguage(): LanguageCode | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (raw === 'en' || raw === 'hi' || raw === 'mr') return raw;
    return null;
  } catch {
    return null;
  }
}
