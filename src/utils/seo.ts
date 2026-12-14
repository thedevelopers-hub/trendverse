import { Article, CategoryInfo, PolicyPageId, ToolId } from '../types/editorial';
import { FOUNDER_BRAND_IDENTITY } from '../data/brandIdentity';
import { getLocalizedCategory, getLocalizedPolicyPage } from '../data/localizedContent';
import { getCanonicalOrigin, localizePath } from './routes';
import {
  getLoadedDictionary,
  LANGUAGE_META,
  LanguageCode,
  SUPPORTED_LANGUAGES,
} from '../i18n/index';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  const el = document.querySelector(`meta[${attr}="${key}"]`);
  if (el) el.remove();
}

function hasSearchQueryParam(): boolean {
  return (
    typeof window !== 'undefined' &&
    /(^\?|&)(q|query|s)=/i.test(window.location.search || '')
  );
}

export function upsertRobots(content = 'index, follow, max-image-preview:large'): void {
  upsertMeta('name', 'robots', hasSearchQueryParam() ? 'noindex, follow' : content);
}

function upsertCanonical(url: string): void {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function removeCanonical(): void {
  const link = document.querySelector('link[rel="canonical"]');
  if (link) link.remove();
}

function removeHreflangLinks(): void {
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
}

function upsertHreflangLinks(origin: string, cleanBasePath: string): void {
  removeHreflangLinks();
  if (hasSearchQueryParam()) return;

  const enUrl = `${origin}${localizePath(cleanBasePath, 'en')}`;
  const alternates: Array<{ hreflang: string; href: string }> = [
    { hreflang: 'en', href: enUrl },
    { hreflang: 'hi', href: `${origin}${localizePath(cleanBasePath, 'hi')}` },
    { hreflang: 'mr', href: `${origin}${localizePath(cleanBasePath, 'mr')}` },
    { hreflang: 'x-default', href: enUrl },
  ];

  for (const alt of alternates) {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', alt.hreflang);
    link.setAttribute('href', alt.href);
    document.head.appendChild(link);
  }
}

function syncAlternateOgLocales(lang: LanguageCode, includeAlternates: boolean): void {
  document.querySelectorAll('meta[property="og:locale:alternate"]').forEach((el) => el.remove());
  if (!includeAlternates || hasSearchQueryParam()) return;

  for (const other of SUPPORTED_LANGUAGES) {
    if (other === lang) continue;
    const meta = document.createElement('meta');
    meta.setAttribute('property', 'og:locale:alternate');
    meta.setAttribute('content', LANGUAGE_META[other].ogLocale);
    document.head.appendChild(meta);
  }
}

function truncateWordBoundary(text: string, maxLen = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).replace(/[,:;.\-–—]+$/, '');
}

function computeArticleWordCount(article: Article): number {
  const chunks: string[] = [article.title, article.subtitle];
  if (article.editorialContext) {
    chunks.push(
      article.editorialContext.whatHappened,
      article.editorialContext.whyItMatters,
      article.editorialContext.whatReadersShouldUnderstand
    );
  }
  for (const sec of article.sections) {
    chunks.push(sec.heading, ...sec.paragraphs);
    if (sec.subsections) {
      for (const sub of sec.subsections) {
        chunks.push(sub.heading, ...sub.paragraphs);
      }
    }
    if (sec.pullQuote) chunks.push(sec.pullQuote);
  }
  const tokens = chunks.join(' ').trim().split(/\s+/).filter(Boolean);
  return tokens.length;
}

function resolveAbsoluteImageUrl(origin: string, imageUrl?: string): string {
  if (!imageUrl) return `${origin}/og-image.png`;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  return `${origin}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

function applySharedSocialTags(opts: {
  title: string;
  description: string;
  url: string;
  ogType: 'website' | 'article';
  lang?: LanguageCode;
  includeAlternateLocales?: boolean;
  author?: string;
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt?: string;
  publishedTime?: string;
  modifiedTime?: string;
  articleSection?: string;
}): void {
  const lang = opts.lang ?? 'en';
  const origin = getCanonicalOrigin();
  const resolvedImage = resolveAbsoluteImageUrl(origin, opts.imageUrl);
  document.documentElement.lang = LANGUAGE_META[lang].htmlLang;

  upsertMeta('name', 'description', opts.description);
  upsertMeta('name', 'author', opts.author || FOUNDER_BRAND_IDENTITY.founderName);
  upsertMeta('property', 'og:type', opts.ogType);
  upsertMeta('property', 'og:site_name', 'TRENDVERSE');
  upsertMeta('property', 'og:title', opts.title);
  upsertMeta('property', 'og:description', opts.description);
  upsertMeta('property', 'og:url', opts.url);
  upsertMeta('property', 'og:locale', LANGUAGE_META[lang].ogLocale);
  syncAlternateOgLocales(lang, opts.includeAlternateLocales !== false);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', opts.title);
  upsertMeta('name', 'twitter:description', opts.description);
  upsertMeta('name', 'twitter:url', opts.url);
  upsertMeta('property', 'og:image', resolvedImage);
  if (resolvedImage.endsWith('/og-image.png')) {
    upsertMeta('property', 'og:image:width', '1200');
    upsertMeta('property', 'og:image:height', '630');
  } else if (opts.imageWidth && opts.imageHeight) {
    upsertMeta('property', 'og:image:width', String(opts.imageWidth));
    upsertMeta('property', 'og:image:height', String(opts.imageHeight));
  } else {
    removeMeta('property', 'og:image:width');
    removeMeta('property', 'og:image:height');
  }
  if (opts.imageAlt) {
    upsertMeta('property', 'og:image:alt', opts.imageAlt);
    upsertMeta('name', 'twitter:image:alt', opts.imageAlt);
  } else {
    removeMeta('property', 'og:image:alt');
    removeMeta('name', 'twitter:image:alt');
  }
  upsertMeta('name', 'twitter:image', resolvedImage);

  if (opts.ogType === 'article') {
    if (opts.publishedTime) upsertMeta('property', 'article:published_time', opts.publishedTime);
    if (opts.modifiedTime) upsertMeta('property', 'article:modified_time', opts.modifiedTime);
    if (opts.articleSection) upsertMeta('property', 'article:section', opts.articleSection);
  } else {
    removeMeta('property', 'article:published_time');
    removeMeta('property', 'article:modified_time');
    removeMeta('property', 'article:section');
  }
}

export function applyVerificationMetaTags(): void {
  const gsc = (import.meta.env?.VITE_GSC_VERIFICATION || '').trim();
  const bing = (import.meta.env?.VITE_BING_VERIFICATION || '').trim();
  if (gsc) upsertMeta('name', 'google-site-verification', gsc);
  if (bing) upsertMeta('name', 'msvalidate.01', bing);
}

function setRouteJsonLd(data: Record<string, unknown> | null): void {
  const existing = document.getElementById('trendverse-route-schema');
  if (!data) {
    if (existing) existing.remove();
    return;
  }
  const script = existing ?? document.createElement('script');
  script.id = 'trendverse-route-schema';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(data);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function syncLiveNewsSchema(
  items: Array<{
    headline: string;
    url: string;
    datePublished: string;
    publisher: string;
    section?: string;
    description?: string;
  }> | null,
  lang: LanguageCode = 'en'
): void {
  const existing = document.getElementById('trendverse-live-news-schema');
  if (!items || items.length === 0) {
    if (existing) existing.remove();
    return;
  }
  const origin = getCanonicalOrigin();
  const payload = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Verified International News Dispatches',
    inLanguage: lang,
    itemListElement: items.slice(0, 12).map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'NewsArticle',
        headline: item.headline,
        url: item.url,
        datePublished: item.datePublished,
        inLanguage: lang,
        isAccessibleForFree: true,
        ...(item.section ? { articleSection: item.section } : {}),
        ...(item.description ? { description: truncateWordBoundary(item.description, 158) } : {}),
        publisher: {
          '@type': 'Organization',
          name: item.publisher,
          ...(item.publisher.includes('TRENDVERSE')
            ? {
                '@id': `${origin}/#organization`,
                logo: { '@type': 'ImageObject', url: `${origin}/logo.png`, width: 512, height: 512 },
              }
            : {}),
        },
      },
    })),
  };
  const script = existing ?? document.createElement('script');
  script.id = 'trendverse-live-news-schema';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(payload);
  if (!existing) {
    document.head.appendChild(script);
  }
}

function buildFaqPageNode(
  pageUrl: string,
  lang: LanguageCode,
  faqs?: Array<{ question: string; answer: string }>
): Record<string, unknown>[] {
  if (!faqs || faqs.length === 0) return [];
  return [
    {
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      inLanguage: lang,
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
  ];
}

function buildCoreGraphNodes(
  origin: string,
  pageUrl: string,
  pageTitle: string,
  lang: LanguageCode = 'en',
  pageType: 'WebPage' | 'CollectionPage' | 'AboutPage' | 'ContactPage' = 'WebPage'
) {
  return [
    {
      '@type': 'Person',
      '@id': `${origin}/#founder-vicky`,
      name: FOUNDER_BRAND_IDENTITY.founderName,
      jobTitle: 'Founder, Developer & Managing Editor',
      description: 'Founder, Developer, and Managing Editor of TRENDVERSE.',
      worksFor: { '@id': `${origin}/#organization` },
    },
    {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: FOUNDER_BRAND_IDENTITY.brandName,
      logo: {
        '@type': 'ImageObject',
        url: `${origin}/logo.png`,
        width: 512,
        height: 512,
      },
      slogan: FOUNDER_BRAND_IDENTITY.tagline,
      url: `${origin}/`,
      description:
        "Discover What's Next. An independent global digital media, live trend intelligence, careers, and free utilities platform founded and developed by Vicky.",
      founder: { '@id': `${origin}/#founder-vicky` },
      publishingPrinciples: `${origin}${localizePath('/policy/editorial-policy', lang)}`,
      correctionsPolicy: `${origin}${localizePath('/policy/corrections-policy', lang)}`,
      actionableFeedbackPolicy: `${origin}${localizePath('/policy/contact', lang)}`,
      masthead: `${origin}${localizePath('/policy/about', lang)}`,
      ownershipFundingInfo: `${origin}${localizePath('/policy/about', lang)}`,
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'editorial',
        email: FOUNDER_BRAND_IDENTITY.contactEmail,
        availableLanguage: ['English', 'Hindi', 'Marathi'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: FOUNDER_BRAND_IDENTITY.brandName,
      url: `${origin}/`,
      inLanguage: ['en', 'hi', 'mr'],
      publisher: { '@id': `${origin}/#organization` },
      creator: { '@id': `${origin}/#founder-vicky` },
    },
    {
      '@type': pageType,
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: pageTitle,
      inLanguage: lang,
      isPartOf: { '@id': `${origin}/#website` },
      publisher: { '@id': `${origin}/#organization` },
    },
  ];
}

export function applySeoForHome(lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const title = t.seoRoutes.homeTitle;
  const desc = t.seoRoutes.homeDescription;
  const origin = getCanonicalOrigin();
  const url = `${origin}${localizePath('/', lang)}`;

  document.title = title;
  upsertRobots('index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url,
    ogType: 'website',
    lang,
    author: `${FOUNDER_BRAND_IDENTITY.founderName} — Founder & Developer, TRENDVERSE`,
  });
  upsertCanonical(url);
  upsertHreflangLinks(origin, '/');

  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildCoreGraphNodes(origin, url, title, lang),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [{ '@type': 'ListItem', position: 1, name: t.common.home, item: url }],
      },
    ],
  });
}

export function applySeoForArticle(article: Article, lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const title = article.seoTitle || `${article.title} — TRENDVERSE`;
  const desc = truncateWordBoundary(article.seoDescription || article.summary, 158);
  const origin = getCanonicalOrigin();
  const basePath = `/article/${encodeURIComponent(article.slug)}`;
  const articleUrl = `${origin}${localizePath(basePath, lang)}`;
  const canonicalUrl = article.externalUrl || articleUrl;

  const localizedCat = getLocalizedCategory(article.category, lang);
  const categoryBloggerLabel = localizedCat?.bloggerLabel || article.categoryName;
  const categoryDisplayName = localizedCat?.name || article.categoryName;
  const categoryPath = localizePath(`/search/label/${encodeURIComponent(categoryBloggerLabel)}`, lang);
  const homeUrl = `${origin}${localizePath('/', lang)}`;
  const wordCount = computeArticleWordCount(article);

  const isDraft = article.editorialStatus === 'draft-pending-review';
  const authorType = article.authorId === 'vicky' ? 'Person' : 'Organization';
  const resolvedImage = resolveAbsoluteImageUrl(
    origin,
    article.featuredImage?.png1600 || article.imageUrl
  );
  const imageWidth = article.featuredImage?.width ?? (resolvedImage.endsWith('/og-image.png') ? 1200 : 1600);
  const imageHeight = article.featuredImage?.height ?? (resolvedImage.endsWith('/og-image.png') ? 630 : 900);

  document.title = title;
  upsertRobots(isDraft ? 'noindex, follow' : 'index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url: canonicalUrl,
    ogType: 'article',
    lang,
    includeAlternateLocales: !isDraft && !article.externalUrl,
    imageUrl: resolvedImage,
    imageWidth,
    imageHeight,
    imageAlt: article.imageAlt,
    author: article.authorName || FOUNDER_BRAND_IDENTITY.founderName,
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
    articleSection: categoryDisplayName,
  });
  upsertCanonical(canonicalUrl);
  if (!isDraft && !article.externalUrl) {
    upsertHreflangLinks(origin, basePath);
  } else {
    removeHreflangLinks();
  }

  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildCoreGraphNodes(origin, canonicalUrl, title, lang),
      {
        '@type': article.schemaType,
        '@id': `${canonicalUrl}#article`,
        headline: article.title,
        description: desc,
        url: canonicalUrl,
        image: [
          {
            '@type': 'ImageObject',
            url: resolvedImage,
            width: imageWidth,
            height: imageHeight,
            caption: article.imageCaption || article.imageAlt,
          },
        ],
        datePublished: article.publishedAt,
        dateModified: article.updatedAt,
        inLanguage: lang,
        isAccessibleForFree: true,
        wordCount,
        articleSection: categoryDisplayName,
        keywords: article.labels.join(', '),
        author:
          authorType === 'Person'
            ? {
                '@type': 'Person',
                '@id': `${origin}/#founder-vicky`,
                name: article.authorName,
              }
            : {
                '@type': 'Organization',
                name: article.authorName,
                url: `${origin}${localizePath('/policy/about', lang)}`,
              },
        ...(article.reviewedBy
          ? {
              editor: {
                '@type': 'Person',
                '@id': `${origin}/#founder-vicky`,
                name: FOUNDER_BRAND_IDENTITY.founderName,
              },
            }
          : {}),
        publisher: {
          '@type': 'Organization',
          '@id': `${origin}/#organization`,
          name: FOUNDER_BRAND_IDENTITY.brandName,
          logo: {
            '@type': 'ImageObject',
            url: `${origin}/logo.png`,
            width: 512,
            height: 512,
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${canonicalUrl}#webpage`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: categoryDisplayName, item: `${origin}${categoryPath}` },
          { '@type': 'ListItem', position: 3, name: article.title, item: canonicalUrl },
        ],
      },
      ...(!isDraft && !article.externalUrl ? buildFaqPageNode(canonicalUrl, lang, article.faqs) : []),
    ],
  });
}

export function applySeoForCategory(category: CategoryInfo, lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const localizedCat = getLocalizedCategory(category.slug, lang) || category;
  const title =
    lang === 'en'
      ? `${localizedCat.name} — News, Analysis & Explainers | TRENDVERSE`
      : lang === 'hi'
      ? `${localizedCat.name} — समाचार व विश्लेषण | TRENDVERSE हिन्दी`
      : `${localizedCat.name} — बातम्या व विश्लेषण | TRENDVERSE मराठी`;
  const desc = truncateWordBoundary(localizedCat.seoDescription, 158);
  const origin = getCanonicalOrigin();
  const basePath = `/search/label/${encodeURIComponent(category.bloggerLabel)}`;
  const catUrl = `${origin}${localizePath(basePath, lang)}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  document.title = title;
  upsertRobots('index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url: catUrl,
    ogType: 'website',
    lang,
    author: FOUNDER_BRAND_IDENTITY.publisherName,
  });
  upsertCanonical(catUrl);
  upsertHreflangLinks(origin, basePath);

  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildCoreGraphNodes(origin, catUrl, title, lang, 'CollectionPage'),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: localizedCat.name, item: catUrl },
        ],
      },
    ],
  });
}

export function applySeoForTools(toolId?: string, lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const validToolId =
    toolId && toolId in t.seoRoutes.toolTitles ? (toolId as ToolId) : undefined;
  const title = validToolId
    ? t.seoRoutes.toolTitles[validToolId]
    : t.seoRoutes.toolsHubTitle;
  const desc = validToolId
    ? t.seoRoutes.toolDescriptions[validToolId]
    : t.seoRoutes.toolsHubDescription;

  const origin = getCanonicalOrigin();
  const basePath = validToolId ? `/tools/${encodeURIComponent(validToolId)}` : '/tools';
  const toolsUrl = `${origin}${localizePath(basePath, lang)}`;
  const toolsHubUrl = `${origin}${localizePath('/tools', lang)}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  document.title = title;
  upsertRobots('index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url: toolsUrl,
    ogType: 'website',
    lang,
    author: FOUNDER_BRAND_IDENTITY.founderName,
  });
  upsertCanonical(toolsUrl);
  upsertHreflangLinks(origin, basePath);

  const toolFaqs = validToolId ? t.tools.faqs[validToolId] : t.tools.hubFaqs;

  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildCoreGraphNodes(origin, toolsUrl, title, lang),
      {
        '@type': 'WebApplication',
        name: validToolId ? `TRENDVERSE ${t.tools.items[validToolId].name}` : 'TRENDVERSE Online Utilities',
        url: toolsUrl,
        inLanguage: lang,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        description: desc,
        creator: { '@id': `${origin}/#founder-vicky` },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: t.header.navTools, item: toolsHubUrl },
          ...(validToolId
            ? [{ '@type': 'ListItem', position: 3, name: t.tools.items[validToolId].name, item: toolsUrl }]
            : []),
        ],
      },
      ...buildFaqPageNode(toolsUrl, lang, toolFaqs),
    ],
  });
}

export function applySeoForPolicy(pageId: PolicyPageId, lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const policyMeta = t.policyMeta[pageId] || getLocalizedPolicyPage(pageId, lang);
  const title = policyMeta.seoTitle || `${policyMeta.title} — TRENDVERSE`;
  const desc = truncateWordBoundary(policyMeta.seoDescription || policyMeta.subtitle, 158);
  const origin = getCanonicalOrigin();
  const basePath = `/policy/${encodeURIComponent(pageId)}`;
  const pageUrl = `${origin}${localizePath(basePath, lang)}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;
  const pageType =
    pageId === 'about' ? 'AboutPage' : pageId === 'contact' ? 'ContactPage' : 'WebPage';

  document.title = title;
  upsertRobots('index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url: pageUrl,
    ogType: 'website',
    lang,
    author: FOUNDER_BRAND_IDENTITY.founderName,
  });
  upsertCanonical(pageUrl);
  upsertHreflangLinks(origin, basePath);

  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildCoreGraphNodes(origin, pageUrl, title, lang, pageType),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: policyMeta.title, item: pageUrl },
        ],
      },
    ],
  });
}

export function applySeoForBloggerHub(lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const title = t.seoRoutes.bloggerHubTitle;
  const desc = t.seoRoutes.bloggerHubDescription;
  const origin = getCanonicalOrigin();
  const url = `${origin}${localizePath('/blogger-theme', lang)}`;

  document.title = title;
  upsertRobots('noindex, follow');
  removeHreflangLinks();
  applySharedSocialTags({
    title,
    description: desc,
    url,
    ogType: 'website',
    lang,
    includeAlternateLocales: false,
    author: FOUNDER_BRAND_IDENTITY.founderName,
  });
  upsertCanonical(url);
  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': buildCoreGraphNodes(origin, url, title, lang),
  });
}

export function applySeoForAICenter(lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const title = t.seoRoutes.aiCenterTitle;
  const desc = t.seoRoutes.aiCenterDescription;
  const origin = getCanonicalOrigin();
  const basePath = '/ai-center';
  const url = `${origin}${localizePath(basePath, lang)}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  document.title = title;
  upsertRobots('index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url,
    ogType: 'website',
    lang,
    author: FOUNDER_BRAND_IDENTITY.publisherName,
  });
  upsertCanonical(url);
  upsertHreflangLinks(origin, basePath);
  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildCoreGraphNodes(origin, url, title, lang),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: t.aiCenter.title, item: url },
        ],
      },
    ],
  });
}

export function applySeoForNewsCenter(lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const title = t.seoRoutes.newsCenterTitle;
  const desc = t.seoRoutes.newsCenterDescription;
  const origin = getCanonicalOrigin();
  const basePath = '/news-center';
  const url = `${origin}${localizePath(basePath, lang)}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  document.title = title;
  upsertRobots('index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url,
    ogType: 'website',
    lang,
    author: FOUNDER_BRAND_IDENTITY.publisherName,
  });
  upsertCanonical(url);
  upsertHreflangLinks(origin, basePath);
  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildCoreGraphNodes(origin, url, title, lang, 'CollectionPage'),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: t.newsCenter.title, item: url },
        ],
      },
    ],
  });
}

export function applySeoForBriefing(lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const title = t.seoRoutes.briefingTitle;
  const desc = t.seoRoutes.briefingDescription;
  const origin = getCanonicalOrigin();
  const basePath = '/briefing';
  const url = `${origin}${localizePath(basePath, lang)}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  document.title = title;
  upsertRobots('index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url,
    ogType: 'website',
    lang,
    author: FOUNDER_BRAND_IDENTITY.publisherName,
  });
  upsertCanonical(url);
  upsertHreflangLinks(origin, basePath);
  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildCoreGraphNodes(origin, url, title, lang),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: t.briefing.title, item: url },
        ],
      },
    ],
  });
}

export function applySeoForTrendBattle(lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const title = t.seoRoutes.trendBattleTitle;
  const desc = t.seoRoutes.trendBattleDescription;
  const origin = getCanonicalOrigin();
  const basePath = '/trend-battle';
  const url = `${origin}${localizePath(basePath, lang)}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  document.title = title;
  upsertRobots('index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url,
    ogType: 'website',
    lang,
    author: FOUNDER_BRAND_IDENTITY.publisherName,
  });
  upsertCanonical(url);
  upsertHreflangLinks(origin, basePath);
  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildCoreGraphNodes(origin, url, title, lang),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: t.trendBattle.title, item: url },
        ],
      },
    ],
  });
}

export function applySeoForWhatsNew(lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const title = t.seoRoutes.whatsNewTitle;
  const desc = t.seoRoutes.whatsNewDescription;
  const origin = getCanonicalOrigin();
  const url = `${origin}${localizePath('/whats-new', lang)}`;

  document.title = title;
  upsertRobots('noindex, follow');
  removeHreflangLinks();
  applySharedSocialTags({
    title,
    description: desc,
    url,
    ogType: 'website',
    lang,
    includeAlternateLocales: false,
    author: FOUNDER_BRAND_IDENTITY.publisherName,
  });
  upsertCanonical(url);
  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': buildCoreGraphNodes(origin, url, title, lang),
  });
}

const CAREERS_SEO_MAP: Record<
  string,
  { path: string; label: string; title: string; desc: string }
> = {
  overview: {
    path: '/careers',
    label: 'Careers',
    title: 'TRENDVERSE CAREERS — Jobs, Internships & Scholarships',
    desc: 'Free international portal for verified jobs, student internships, remote work, scholarships, government recruitment links, and career tools.',
  },
  jobs: {
    path: '/careers/jobs',
    label: 'Jobs',
    title: 'Global Job Search — TRENDVERSE CAREERS',
    desc: 'Search verified remote, hybrid, and on-site openings sourced from free public job boards and official employer career pages.',
  },
  internships: {
    path: '/careers/internships',
    label: 'Internships',
    title: 'Student Internships & Paid Roles — TRENDVERSE CAREERS',
    desc: 'Discover verified student internships, working-student roles, remote internships, and free career preparation resources worldwide.',
  },
  remote: {
    path: '/careers/remote',
    label: 'Remote Jobs',
    title: 'Remote & Work From Home Jobs — TRENDVERSE CAREERS',
    desc: 'Explore global remote and work-from-home roles with transparent region eligibility and timezone alignment.',
  },
  fresher: {
    path: '/careers/fresher',
    label: 'Student & Fresher Center',
    title: 'Student Opportunity Center & Fresher Jobs — TRENDVERSE CAREERS',
    desc: 'Entry-level jobs, apprenticeships, graduate programmes, fellowships, free certifications, and student competitions.',
  },
  scholarships: {
    path: '/careers/scholarships',
    label: 'Scholarships',
    title: 'International Scholarship Directory — TRENDVERSE CAREERS',
    desc: 'Official university and government scholarships, NSF and UKRI research funding feeds, eligibility rules, and direct application links.',
  },
  government: {
    path: '/careers/government',
    label: 'Government Jobs',
    title: 'Official Government Recruitment Portals — TRENDVERSE CAREERS',
    desc: 'Official country-specific civil service and public sector recruitment portals for India, USA, UK, Canada, Australia, Germany, Singapore, UAE, and Japan.',
  },
  tools: {
    path: '/careers/tools',
    label: 'Career Tools',
    title: 'Free Student & Career Tools — TRENDVERSE CAREERS',
    desc: 'Free browser-local Resume Builder, ATS Resume Checker, Cover Letter Builder, Interview Practice, Salary Calculator, and Trackers.',
  },
};

export function applySeoForCareers(tab: string, lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const validTab = (tab in CAREERS_SEO_MAP ? tab : 'overview') as keyof typeof t.careers.tabs;
  const cfg = CAREERS_SEO_MAP[validTab] || CAREERS_SEO_MAP.overview;
  const localizedLabel = t.careers.tabs[validTab] || cfg.label;
  const tabSeo = t.careers.tabSeo[validTab];
  const title = tabSeo?.title || cfg.title;
  const desc = tabSeo?.description || cfg.desc;

  const origin = getCanonicalOrigin();
  const canonicalUrl = `${origin}${localizePath(cfg.path, lang)}`;
  const careersOverviewUrl = `${origin}${localizePath('/careers', lang)}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  document.title = title;
  upsertRobots('index, follow, max-image-preview:large');
  applySharedSocialTags({
    title,
    description: desc,
    url: canonicalUrl,
    ogType: 'website',
    lang,
    author: FOUNDER_BRAND_IDENTITY.founderName,
  });
  upsertCanonical(canonicalUrl);
  upsertHreflangLinks(origin, cfg.path);

  const breadcrumbs = [
    { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
    { '@type': 'ListItem', position: 2, name: t.header.navCareers, item: careersOverviewUrl },
  ];
  if (validTab !== 'overview') {
    breadcrumbs.push({ '@type': 'ListItem', position: 3, name: localizedLabel, item: canonicalUrl });
  }

  if (validTab === 'tools') {
    setRouteJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        ...buildCoreGraphNodes(origin, canonicalUrl, title, lang),
        {
          '@type': 'WebApplication',
          name: `${t.careers.portalTitle} — ${localizedLabel}`,
          url: canonicalUrl,
          inLanguage: lang,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'All',
          description: desc,
          creator: { '@id': `${origin}/#founder-vicky` },
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbs,
        },
      ],
    });
  } else {
    setRouteJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        ...buildCoreGraphNodes(origin, canonicalUrl, title, lang),
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbs,
        },
      ],
    });
  }
}

export function applySeoForNotFound(lang: LanguageCode = 'en'): void {
  const t = getLoadedDictionary(lang);
  const title = t.seoRoutes.notFoundTitle;
  const desc = t.seoRoutes.notFoundDescription;
  const origin = getCanonicalOrigin();
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  document.title = title;
  upsertRobots('noindex, follow');
  removeCanonical();
  removeHreflangLinks();
  applySharedSocialTags({
    title,
    description: desc,
    url: homeUrl,
    ogType: 'website',
    lang,
    includeAlternateLocales: false,
    author: FOUNDER_BRAND_IDENTITY.publisherName,
  });
  setRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': buildCoreGraphNodes(origin, homeUrl, title, lang),
  });
}
