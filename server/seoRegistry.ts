import { EVERGREEN_ARTICLES, getArticleBySlug } from '../src/data/articles.js';
import { EDITORIAL_CATEGORIES, getCategoryBySlug } from '../src/data/categories.js';
import { FOUNDER_BRAND_IDENTITY, POLICY_PAGES } from '../src/data/workflowAndPolicies.js';
import { ARTICLES_HI } from '../src/data/articlesHi.js';
import { ARTICLES_MR } from '../src/data/articlesMr.js';
import {
  AI_MODEL_SUMMARIES_HI,
  AI_TOOL_SUMMARIES_HI,
  AUTHOR_PROFILES_HI,
  EDITORIAL_WORKFLOW_STEPS_HI,
  POLICY_PAGES_HI,
} from '../src/data/policiesHi.js';
import {
  AI_MODEL_SUMMARIES_MR,
  AI_TOOL_SUMMARIES_MR,
  AUTHOR_PROFILES_MR,
  EDITORIAL_WORKFLOW_STEPS_MR,
  POLICY_PAGES_MR,
} from '../src/data/policiesMr.js';
import {
  getLocalizedArticle,
  getLocalizedCategory,
  getLocalizedPolicyPage,
  registerLocaleContentBundle,
} from '../src/data/localizedContent.js';
import {
  getServerDictionary,
  LANGUAGE_META,
  LanguageCode,
  SUPPORTED_LANGUAGES,
} from '../src/i18n/serverRegistry.js';
import { detectLanguageFromPath, localizePath } from '../src/utils/routes.js';
import { Article, CategoryInfo, PolicyPageId, ToolId } from '../src/types/editorial.js';

// Synchronously register Hindi and Marathi content bundles in Node/Serverless contexts
registerLocaleContentBundle('hi', {
  articles: ARTICLES_HI,
  policies: POLICY_PAGES_HI,
  workflow: EDITORIAL_WORKFLOW_STEPS_HI,
  authors: AUTHOR_PROFILES_HI,
  aiToolSummaries: AI_TOOL_SUMMARIES_HI,
  aiModelSummaries: AI_MODEL_SUMMARIES_HI,
});

registerLocaleContentBundle('mr', {
  articles: ARTICLES_MR,
  policies: POLICY_PAGES_MR,
  workflow: EDITORIAL_WORKFLOW_STEPS_MR,
  authors: AUTHOR_PROFILES_MR,
  aiToolSummaries: AI_TOOL_SUMMARIES_MR,
  aiModelSummaries: AI_MODEL_SUMMARIES_MR,
});

export const DEFAULT_PRODUCTION_ORIGIN = 'https://globaletrends.vercel.app';

export interface HreflangAlternate {
  hreflang: 'en' | 'hi' | 'mr' | 'x-default';
  href: string;
}

export interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: 'hourly' | 'daily' | 'weekly' | 'monthly';
  priority: string;
  alternates?: HreflangAlternate[];
}

export interface RouteSeoData {
  lang: LanguageCode;
  isNotFound?: boolean;
  title: string;
  description: string;
  canonicalUrl?: string;
  alternates?: HreflangAlternate[];
  robots: string;
  ogType: 'website' | 'article';
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt?: string;
  author: string;
  publishedTime?: string;
  modifiedTime?: string;
  articleSection?: string;
  jsonLd: Record<string, unknown>;
  noscriptHtml: string;
  prerenderPath: string;
}

export const TOOL_SEO_ITEMS: Array<{
  id: ToolId;
  label: string;
  title: string;
  description: string;
  summary: string;
}> = [
  {
    id: 'word-counter',
    label: 'Word Counter',
    title: 'Free Word Counter & Reading Time Estimator — TRENDVERSE',
    description:
      'Count words, sentences, paragraphs, characters, keyword frequency, and reading time instantly in your browser with zero server uploads.',
    summary:
      'Measures word count, sentence count, paragraph count, reading duration at 210 WPM, and top repeated terms directly in your browser.',
  },
  {
    id: 'percentage-calculator',
    label: 'Percentage Calculator',
    title: 'Free Percentage Calculator & Change Tool — TRENDVERSE',
    description:
      'Calculate percentage of a number, percentage share, and percentage increase or decrease instantly with browser-local precision.',
    summary:
      'Computes X% of Y, X as a percentage of Y, and percentage growth or decline between two values cleanly inside your browser.',
  },
  {
    id: 'age-calculator',
    label: 'Age Calculator',
    title: 'Exact Age Calculator in Years, Months & Days — TRENDVERSE',
    description:
      'Calculate exact chronological age in years, months, weeks, days, and days until next birthday using standard calendar rules.',
    summary:
      'Calculates exact chronological age between any birth date and target date, including leap-year day counts and total days lived.',
  },
  {
    id: 'unit-converter',
    label: 'Unit Converter',
    title: 'International Unit Converter (Length, Mass, Data, Speed) — TRENDVERSE',
    description:
      'Convert length, weight, Celsius/Fahrenheit/Kelvin temperature, decimal and binary data storage, and speed units accurately offline.',
    summary:
      'Converts metric and imperial units across length, mass, temperature, digital storage (KB/MB/GiB), and velocity using SI constants.',
  },
  {
    id: 'text-case-converter',
    label: 'Text Case Converter',
    title: 'Free Text Case Converter (Title, camelCase, snake_case) — TRENDVERSE',
    description:
      'Convert text between UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case, and kebab-case with one click.',
    summary:
      'Transforms headlines, paragraphs, and developer identifiers into standardized editorial or programming casing formats locally.',
  },
  {
    id: 'character-counter',
    label: 'Character Counter',
    title: 'Character Counter & SEO Snippet Length Checker — TRENDVERSE',
    description:
      'Inspect exact character count, non-space characters, UTF-8 byte size, and SEO title/meta description length guidance locally.',
    summary:
      'Tracks total characters, UTF-8 byte lengths, line breaks, and optimal search snippet thresholds (<= 60 title, 120-160 meta).',
  },
];

export const CAREERS_TAB_SEO: Array<{
  tab: 'overview' | 'jobs' | 'internships' | 'remote' | 'fresher' | 'scholarships' | 'government' | 'tools';
  path: string;
  label: string;
  title: string;
  description: string;
  summary: string;
}> = [
  {
    tab: 'overview',
    path: '/careers',
    label: 'Careers',
    title: 'TRENDVERSE CAREERS — Jobs, Internships & Scholarships',
    description:
      'Free international portal for verified jobs, student internships, remote work, scholarships, government recruitment links, and career tools.',
    summary:
      'TRENDVERSE CAREERS aggregates free public job boards, student internships, scholarships, official government portals, and resume tools.',
  },
  {
    tab: 'jobs',
    path: '/careers/jobs',
    label: 'Jobs',
    title: 'Global Job Search — TRENDVERSE CAREERS',
    description:
      'Search verified remote, hybrid, and on-site openings sourced from free public job boards and official employer career pages.',
    summary:
      'Browse international technology, engineering, editorial, and business openings sourced from open employer feeds.',
  },
  {
    tab: 'internships',
    path: '/careers/internships',
    label: 'Internships',
    title: 'Student Internships & Paid Roles — TRENDVERSE CAREERS',
    description:
      'Discover verified student internships, working-student roles, remote internships, and free career preparation resources worldwide.',
    summary:
      'Explore paid student internships, graduate trainee listings, and remote early-career opportunities worldwide.',
  },
  {
    tab: 'remote',
    path: '/careers/remote',
    label: 'Remote Jobs',
    title: 'Remote & Work From Home Jobs — TRENDVERSE CAREERS',
    description:
      'Explore global remote and work-from-home roles with transparent region eligibility and timezone alignment.',
    summary:
      'Filter distributed and remote-first roles across software, research, operations, and international media.',
  },
  {
    tab: 'fresher',
    path: '/careers/fresher',
    label: 'Student & Fresher Center',
    title: 'Student Opportunity Center & Fresher Jobs — TRENDVERSE CAREERS',
    description:
      'Entry-level jobs, apprenticeships, graduate programmes, fellowships, free certifications, and student competitions.',
    summary:
      'Central hub for university graduates, apprentices, fellowships, research grants, and open-access skill certifications.',
  },
  {
    tab: 'scholarships',
    path: '/careers/scholarships',
    label: 'Scholarships',
    title: 'International Scholarship Directory — TRENDVERSE CAREERS',
    description:
      'Official university and government scholarships, NSF and UKRI research funding feeds, eligibility rules, and direct application links.',
    summary:
      'Verified database of international scholarships, merit fellowships, and public research funding opportunities.',
  },
  {
    tab: 'government',
    path: '/careers/government',
    label: 'Government Jobs',
    title: 'Official Government Recruitment Portals — TRENDVERSE CAREERS',
    description:
      'Official country-specific civil service and public sector recruitment portals for India, USA, UK, Canada, Australia, Germany, Singapore, UAE, and Japan.',
    summary:
      'Direct links to verified national civil service portals including UPSC, SSC, NCS, USAJOBS, Civil Service Jobs UK, and more.',
  },
  {
    tab: 'tools',
    path: '/careers/tools',
    label: 'Career Tools',
    title: 'Free Student & Career Tools — TRENDVERSE CAREERS',
    description:
      'Free browser-local Resume Builder, ATS Resume Checker, Cover Letter Builder, Interview Practice, Salary Calculator, and Trackers.',
    summary:
      'Zero-cost browser utilities helping students and professionals draft resumes, audit ATS readiness, and plan applications.',
  },
];

export function resolveSiteOrigin(env: Record<string, string | undefined> = process.env): string {
  const candidates = [env.SITE_URL, env.VITE_SITE_URL, env.APP_URL];
  for (const raw of candidates) {
    const cleaned = (raw || '').trim().replace(/\/+$/, '');
    if (
      cleaned &&
      /^https?:\/\//i.test(cleaned) &&
      !cleaned.includes('example.com') &&
      !cleaned.includes('YOUR-DOMAIN') &&
      !cleaned.includes('trendverse-ten.vercel.app') &&
      !cleaned.includes('localhost') &&
      !cleaned.includes('127.0.0.1') &&
      !cleaned.includes('.run.app')
    ) {
      return cleaned;
    }
  }
  return DEFAULT_PRODUCTION_ORIGIN;
}

function resolveAbsoluteImageUrl(origin: string, imageUrl?: string): string {
  if (!imageUrl) return `${origin}/og-image.png`;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  return `${origin}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

function buildHreflangAlternates(origin: string, basePath: string): HreflangAlternate[] {
  const enHref = `${origin}${localizePath(basePath, 'en')}`;
  return [
    { hreflang: 'en', href: enHref },
    { hreflang: 'hi', href: `${origin}${localizePath(basePath, 'hi')}` },
    { hreflang: 'mr', href: `${origin}${localizePath(basePath, 'mr')}` },
    { hreflang: 'x-default', href: enHref },
  ];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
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
  return chunks.join(' ').trim().split(/\s+/).filter(Boolean).length;
}

function resolveRoutePathForLink(
  route: NonNullable<Article['contextualLinks']>[number]['route'],
  lang: LanguageCode
): string {
  let basePath = '/';
  switch (route.view) {
    case 'home':
      basePath = '/';
      break;
    case 'article':
      basePath = `/article/${encodeURIComponent(route.slug)}`;
      break;
    case 'category':
      basePath = `/search/label/${encodeURIComponent(
        EDITORIAL_CATEGORIES.find((c) => c.slug === route.slug)?.bloggerLabel || route.slug
      )}`;
      break;
    case 'tools':
      basePath = route.toolId ? `/tools/${encodeURIComponent(route.toolId)}` : '/tools';
      break;
    case 'ai-center':
      basePath = '/ai-center';
      break;
    case 'news-center':
      basePath = '/news-center';
      break;
    case 'briefing':
      basePath = '/briefing';
      break;
    case 'trend-battle':
      basePath = '/trend-battle';
      break;
    case 'whats-new':
      basePath = '/whats-new';
      break;
    case 'careers':
      basePath = route.tab === 'overview' ? '/careers' : `/careers/${route.tab}`;
      break;
    case 'blogger-hub':
      basePath = '/blogger-theme';
      break;
    case 'policy':
      basePath = `/policy/${encodeURIComponent(route.pageId)}`;
      break;
    case 'not-found':
      return route.attemptedPath || '/';
  }
  return localizePath(basePath, lang);
}

function buildCoreNodes(
  origin: string,
  pageUrl: string,
  title: string,
  lang: LanguageCode = 'en',
  pageType = 'WebPage'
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
      url: `${origin}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${origin}/logo.png`,
        width: 512,
        height: 512,
      },
      slogan: FOUNDER_BRAND_IDENTITY.tagline,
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
      name: title,
      inLanguage: lang,
      isPartOf: { '@id': `${origin}/#website` },
      publisher: { '@id': `${origin}/#organization` },
    },
  ];
}

function renderNoscriptFooterLinks(lang: LanguageCode): string {
  const t = getServerDictionary(lang);
  const catLinks = EDITORIAL_CATEGORIES.map((c) => {
    const loc = getLocalizedCategory(c.slug, lang) || c;
    const href = localizePath(`/search/label/${encodeURIComponent(c.bloggerLabel)}`, lang);
    return `<li><a href="${href}">${escapeHtml(loc.name)}</a></li>`;
  }).join('');

  const policyLinks = (Object.keys(POLICY_PAGES) as PolicyPageId[])
    .map((id) => {
      const locPolicy = getLocalizedPolicyPage(id, lang);
      const href = localizePath(`/policy/${encodeURIComponent(id)}`, lang);
      return `<li><a href="${href}">${escapeHtml(locPolicy.title)}</a></li>`;
    })
    .join('');

  const langSwitchLinks = SUPPORTED_LANGUAGES.map((code) => {
    const label = LANGUAGE_META[code].nativeLabel;
    const href = localizePath('/', code);
    return `<a href="${href}" hreflang="${code}">${escapeHtml(label)}</a>`;
  }).join(' · ');

  return `
    <nav aria-label="TRENDVERSE Directory">
      <p>${escapeHtml(t.header.languageLabel)}: ${langSwitchLinks}</p>
      <h2>TRENDVERSE</h2>
      <ul>
        <li><a href="${localizePath('/', lang)}">${escapeHtml(t.common.home)}</a></li>
        <li><a href="${localizePath('/briefing', lang)}">${escapeHtml(t.header.navBriefing)}</a></li>
        <li><a href="${localizePath('/news-center', lang)}">${escapeHtml(t.header.navNewsroom)}</a></li>
        <li><a href="${localizePath('/ai-center', lang)}">${escapeHtml(t.footer.aiCenter)}</a></li>
        <li><a href="${localizePath('/trend-battle', lang)}">${escapeHtml(t.header.navTrendBattle)}</a></li>
        <li><a href="${localizePath('/careers', lang)}">${escapeHtml(t.careers.portalTitle)}</a></li>
        <li><a href="${localizePath('/tools', lang)}">${escapeHtml(t.footer.freeOnlineTools)}</a></li>
      </ul>
      <h3>${escapeHtml(t.footer.sectionsHeading)}</h3>
      <ul>${catLinks}</ul>
      <h3>${escapeHtml(t.footer.institutionalHeading)}</h3>
      <ul>${policyLinks}</ul>
    </nav>
  `.trim();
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

function buildArticleSeo(baseArticle: Article, origin: string, lang: LanguageCode): RouteSeoData {
  const t = getServerDictionary(lang);
  const article = getLocalizedArticle(baseArticle, lang);
  const basePath = `/article/${encodeURIComponent(article.slug)}`;
  const localizedPath = localizePath(basePath, lang);
  const canonicalUrl = `${origin}${localizedPath}`;

  const locCat = getLocalizedCategory(article.category, lang);
  const categoryBloggerLabel = locCat?.bloggerLabel || baseArticle.categoryName;
  const categoryDisplayName = locCat?.name || article.categoryName;
  const categoryPath = localizePath(`/search/label/${encodeURIComponent(categoryBloggerLabel)}`, lang);
  const categoryUrl = `${origin}${categoryPath}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  const title = article.seoTitle || `${article.title} — TRENDVERSE`;
  const description = truncateWordBoundary(article.seoDescription || article.summary, 158);
  const wordCount = computeArticleWordCount(article);
  const resolvedImage = resolveAbsoluteImageUrl(
    origin,
    article.featuredImage?.png1600 || article.imageUrl
  );
  const imageWidth =
    article.featuredImage?.width ?? (resolvedImage.endsWith('/og-image.png') ? 1200 : 1600);
  const imageHeight =
    article.featuredImage?.height ?? (resolvedImage.endsWith('/og-image.png') ? 630 : 900);

  const sectionsHtml = article.sections
    .map(
      (sec) => `
      <section>
        <h2>${escapeHtml(sec.heading)}</h2>
        ${sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        ${(sec.subsections ?? [])
          .map(
            (sub) =>
              `<h3>${escapeHtml(sub.heading)}</h3>${sub.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}`
          )
          .join('')}
        ${sec.pullQuote ? `<blockquote>${escapeHtml(sec.pullQuote)}</blockquote>` : ''}
      </section>`
    )
    .join('');

  const contextualLinksHtml = article.contextualLinks?.length
    ? `<section><h2>${escapeHtml(t.article.contextualLinksHeading)}</h2><ul>${article.contextualLinks
        .map(
          (l) =>
            `<li><a href="${escapeHtml(resolveRoutePathForLink(l.route, lang))}">${escapeHtml(l.label)}</a> — ${escapeHtml(l.description)}</li>`
        )
        .join('')}</ul></section>`
    : '';

  const faqsNoscriptHtml = article.faqs?.length
    ? `<section><h2>${escapeHtml(t.article.faqHeading)}</h2>${article.faqs
        .map(
          (faq) =>
            `<div><h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p></div>`
        )
        .join('')}</section>`
    : '';

  const sourcesHtml = article.sources.length
    ? `<section><h2>${escapeHtml(t.article.sourcesHeading)}</h2><ul>${article.sources
        .map(
          (s) =>
            `<li><a href="${escapeHtml(s.url)}" rel="noopener noreferrer">${escapeHtml(s.label)}</a> — ${escapeHtml(s.publisher)}</li>`
        )
        .join('')}</ul></section>`
    : '';

  const peerArticles = EVERGREEN_ARTICLES.filter(
    (a) => a.id !== article.id && a.editorialStatus !== 'draft-pending-review'
  )
    .slice(0, 3)
    .map((a) => getLocalizedArticle(a, lang));

  const relatedNoscriptHtml = peerArticles.length
    ? `<section><h2>${escapeHtml(t.article.relatedHeading)}</h2><ul>${peerArticles
        .map((rel) => {
          const relCat = getLocalizedCategory(rel.category, lang);
          const relCatPath = localizePath(
            `/search/label/${encodeURIComponent(relCat?.bloggerLabel || rel.categoryName)}`,
            lang
          );
          return `<li><a href="${localizePath(`/article/${encodeURIComponent(rel.slug)}`, lang)}">${escapeHtml(rel.title)}</a> (<a href="${relCatPath}">${escapeHtml(rel.categoryName)}</a>)</li>`;
        })
        .join('')}</ul></section>`
    : '';

  const isDraft = article.editorialStatus === 'draft-pending-review';
  const authorType = article.authorId === 'vicky' ? 'Person' : 'Organization';

  return {
    lang,
    title,
    description,
    canonicalUrl,
    alternates: isDraft ? undefined : buildHreflangAlternates(origin, basePath),
    robots: isDraft ? 'noindex, follow' : 'index, follow, max-image-preview:large',
    ogType: 'article',
    imageUrl: resolvedImage,
    imageWidth,
    imageHeight,
    imageAlt: article.imageAlt,
    author: article.authorName || FOUNDER_BRAND_IDENTITY.founderName,
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
    articleSection: categoryDisplayName,
    prerenderPath: localizedPath,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        ...buildCoreNodes(origin, canonicalUrl, title, lang, 'WebPage'),
        {
          '@type': article.schemaType,
          '@id': `${canonicalUrl}#article`,
          headline: article.title,
          description,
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
            { '@type': 'ListItem', position: 2, name: categoryDisplayName, item: categoryUrl },
            { '@type': 'ListItem', position: 3, name: article.title, item: canonicalUrl },
          ],
        },
        ...(!isDraft ? buildFaqPageNode(canonicalUrl, lang, article.faqs) : []),
      ],
    },
    noscriptHtml: `
      <main>
        <article>
          <p><a href="${localizePath('/', lang)}">${escapeHtml(t.common.home)}</a> / <a href="${categoryPath}">${escapeHtml(categoryDisplayName)}</a></p>
          <h1>${escapeHtml(article.title)}</h1>
          <p>${escapeHtml(article.subtitle)}</p>
          <p>${escapeHtml(t.article.authorBy)} ${escapeHtml(article.authorName)} · ${escapeHtml(t.common.published)} ${escapeHtml(article.publishedAt)} · ${escapeHtml(t.common.updated)} ${escapeHtml(article.updatedAt)}</p>
          ${sectionsHtml}
          ${faqsNoscriptHtml}
          ${contextualLinksHtml}
          ${sourcesHtml}
          ${relatedNoscriptHtml}
        </article>
        ${renderNoscriptFooterLinks(lang)}
      </main>
    `.trim(),
  };
}

function buildCategorySeo(
  category: CategoryInfo,
  origin: string,
  lang: LanguageCode,
  prerenderPathOverride?: string
): RouteSeoData {
  const t = getServerDictionary(lang);
  const localizedCat = getLocalizedCategory(category.slug, lang) || category;
  const basePath = `/search/label/${encodeURIComponent(category.bloggerLabel)}`;
  const canonicalUrl = `${origin}${localizePath(basePath, lang)}`;
  const homeUrl = `${origin}${localizePath('/', lang)}`;

  const title =
    lang === 'en'
      ? `${localizedCat.name} — News, Analysis & Explainers | TRENDVERSE`
      : lang === 'hi'
      ? `${localizedCat.name} — समाचार व विश्लेषण | TRENDVERSE हिन्दी`
      : `${localizedCat.name} — बातम्या व विश्लेषण | TRENDVERSE मराठी`;
  const description = truncateWordBoundary(localizedCat.seoDescription, 158);
  const matching = EVERGREEN_ARTICLES.filter(
    (a) => a.category === category.slug && a.editorialStatus !== 'draft-pending-review'
  ).map((a) => getLocalizedArticle(a, lang));

  return {
    lang,
    title,
    description,
    canonicalUrl,
    alternates: buildHreflangAlternates(origin, basePath),
    robots: 'index, follow, max-image-preview:large',
    ogType: 'website',
    imageUrl: `${origin}/og-image.png`,
    author: FOUNDER_BRAND_IDENTITY.publisherName,
    prerenderPath: prerenderPathOverride || localizePath(`/search/label/${category.bloggerLabel}`, lang),
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        ...buildCoreNodes(origin, canonicalUrl, title, lang, 'CollectionPage'),
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
            { '@type': 'ListItem', position: 2, name: localizedCat.name, item: canonicalUrl },
          ],
        },
      ],
    },
    noscriptHtml: `
      <main>
        <h1>${escapeHtml(localizedCat.name)} — TRENDVERSE</h1>
        <p>${escapeHtml(localizedCat.seoDescription)}</p>
        <ul>
          ${matching
            .map(
              (a) =>
                `<li><a href="${localizePath(`/article/${encodeURIComponent(a.slug)}`, lang)}">${escapeHtml(a.title)}</a> — ${escapeHtml(a.summary)}</li>`
            )
            .join('')}
        </ul>
        ${renderNoscriptFooterLinks(lang)}
      </main>
    `.trim(),
  };
}

export function buildNotFoundSeo(
  origin: string,
  pathname: string,
  lang: LanguageCode = 'en'
): RouteSeoData {
  const t = getServerDictionary(lang);
  const title = t.seoRoutes.notFoundTitle;
  const description = t.seoRoutes.notFoundDescription;
  const homeUrl = `${origin}${localizePath('/', lang)}`;
  return {
    lang,
    isNotFound: true,
    title,
    description,
    robots: 'noindex, follow',
    ogType: 'website',
    imageUrl: `${origin}/og-image.png`,
    author: FOUNDER_BRAND_IDENTITY.publisherName,
    prerenderPath: pathname || '/404',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': buildCoreNodes(origin, homeUrl, title, lang, 'WebPage'),
    },
    noscriptHtml: `<main><h1>${escapeHtml(t.notFound.title)}</h1><p>${escapeHtml(description)}</p>${renderNoscriptFooterLinks(lang)}</main>`,
  };
}

export function resolveRouteSeo(
  rawPathname: string,
  rawSearch = '',
  env: Record<string, string | undefined> = process.env
): RouteSeoData {
  const origin = resolveSiteOrigin(env);
  const { lang, cleanPathname } = detectLanguageFromPath(rawPathname);
  const t = getServerDictionary(lang);
  const parts = cleanPathname.split('/').filter(Boolean);
  const homeUrl = `${origin}${localizePath('/', lang)}`;
  const hasSearchQuery =
    Boolean(rawSearch && rawSearch.length > 1) &&
    /(^\?|&)(q|query|s)=/i.test(rawSearch);

  // Explicit search query URLs (?q=..., ?query=..., ?s=...) should remain noindex, follow with no hreflang
  if (hasSearchQuery || (parts[0] === 'search' && parts[1] !== 'label')) {
    const homeSeo = resolveRouteSeo(localizePath('/', lang), '', env);
    return {
      ...homeSeo,
      alternates: undefined,
      robots: 'noindex, follow',
    };
  }

  // Article pages
  if (parts[0] === 'article') {
    if (parts[1]) {
      const slug = decodeURIComponent(parts[1]);
      const article = getArticleBySlug(slug, EVERGREEN_ARTICLES);
      if (article) return buildArticleSeo(article, origin, lang);
    }
    return buildNotFoundSeo(origin, rawPathname, lang);
  }

  // Category pages (/search/label/<Label> or /category/<slug>)
  if (parts[0] === 'search' && parts[1] === 'label' && parts[2]) {
    const decoded = decodeURIComponent(parts.slice(2).join('/')).toLowerCase();
    const cat = EDITORIAL_CATEGORIES.find(
      (c) =>
        c.bloggerLabel.toLowerCase() === decoded ||
        c.name.toLowerCase() === decoded ||
        c.slug === decoded
    );
    if (cat) {
      return buildCategorySeo(
        cat,
        origin,
        lang,
        localizePath(`/search/label/${parts.slice(2).join('/')}`, lang)
      );
    }
    return buildNotFoundSeo(origin, rawPathname, lang);
  }

  if (parts[0] === 'category') {
    if (parts[1]) {
      const cat = getCategoryBySlug(decodeURIComponent(parts[1]).toLowerCase());
      if (cat) return buildCategorySeo(cat, origin, lang, localizePath(`/category/${cat.slug}`, lang));
    }
    return buildNotFoundSeo(origin, rawPathname, lang);
  }

  // Tools pages (/tools and /tools/<id>)
  if (parts[0] === 'tools') {
    const rawToolId = parts[1] || '';
    const toolItem = TOOL_SEO_ITEMS.find((item) => item.id === rawToolId);
    const validToolId = toolItem?.id;
    const basePath = validToolId ? `/tools/${validToolId}` : '/tools';
    const canonicalUrl = `${origin}${localizePath(basePath, lang)}`;
    const toolsHubUrl = `${origin}${localizePath('/tools', lang)}`;

    const title = validToolId
      ? t.seoRoutes.toolTitles[validToolId]
      : t.seoRoutes.toolsHubTitle;
    const description = validToolId
      ? t.seoRoutes.toolDescriptions[validToolId]
      : t.seoRoutes.toolsHubDescription;
    const appLabel = validToolId
      ? `TRENDVERSE ${t.tools.items[validToolId].name}`
      : t.tools.title;
    const toolFaqs = validToolId ? t.tools.faqs[validToolId] : t.tools.hubFaqs;
    const toolGuide = validToolId ? t.tools.guides[validToolId] : undefined;

    const toolGuideNoscript = toolGuide
      ? `<section><h2>${escapeHtml(toolGuide.heading)}</h2><p>${escapeHtml(toolGuide.overview)}</p><ul>${toolGuide.points
          .map((pt) => `<li>${escapeHtml(pt)}</li>`)
          .join('')}</ul></section>`
      : '';

    const toolFaqsNoscript = `<section><h2>${escapeHtml(t.article.faqHeading)}</h2>${toolFaqs
      .map(
        (faq) =>
          `<div><h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p></div>`
      )
      .join('')}</section>`;

    const relatedLinks: Array<{ href: string; label: string }> =
      validToolId === 'percentage-calculator'
        ? [
            {
              href: localizePath('/article/understanding-real-yield-inflation-adjustment-and-compounding-horizons', lang),
              label: 'Understanding Real Yield, Inflation Adjustment, and Compounding Horizons',
            },
            {
              href: localizePath('/careers/tools', lang),
              label: t.careers.tabs.tools,
            },
          ]
        : [
            {
              href: localizePath('/article/engineering-zero-cls-digital-publications-for-global-mobile-readers', lang),
              label: 'Engineering Zero-CLS Digital Publications for Global Mobile Readers',
            },
            {
              href: localizePath('/tools/character-counter', lang),
              label: t.tools.items['character-counter'].name,
            },
          ];

    const relatedToolsNoscript = `<section><h2>${escapeHtml(t.tools.relatedReadingHeading)}</h2><ul>${relatedLinks
      .map((item) => `<li><a href="${item.href}">${escapeHtml(item.label)}</a></li>`)
      .join('')}</ul></section>`;

    return {
      lang,
      title,
      description,
      canonicalUrl,
      alternates: buildHreflangAlternates(origin, basePath),
      robots: 'index, follow, max-image-preview:large',
      ogType: 'website',
      author: FOUNDER_BRAND_IDENTITY.founderName,
      prerenderPath: localizePath(basePath, lang),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          ...buildCoreNodes(origin, canonicalUrl, title, lang, 'WebPage'),
          {
            '@type': 'WebApplication',
            name: appLabel,
            url: canonicalUrl,
            inLanguage: lang,
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'All',
            description,
            creator: { '@id': `${origin}/#founder-vicky` },
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
              { '@type': 'ListItem', position: 2, name: t.header.navTools, item: toolsHubUrl },
              ...(validToolId
                ? [{ '@type': 'ListItem', position: 3, name: t.tools.items[validToolId].name, item: canonicalUrl }]
                : []),
            ],
          },
          ...buildFaqPageNode(canonicalUrl, lang, toolFaqs),
        ],
      },
      noscriptHtml: `
        <main>
          <h1>${escapeHtml(validToolId ? t.tools.items[validToolId].name : t.tools.title)}</h1>
          <p>${escapeHtml(description)}</p>
          ${toolGuideNoscript}
          ${toolFaqsNoscript}
          ${relatedToolsNoscript}
          <ul>
            ${TOOL_SEO_ITEMS.map((item) => {
              const locTool = t.tools.items[item.id];
              return `<li><a href="${localizePath(`/tools/${item.id}`, lang)}">${escapeHtml(locTool.name)}</a>: ${escapeHtml(locTool.description)}</li>`;
            }).join('')}
          </ul>
          ${renderNoscriptFooterLinks(lang)}
        </main>
      `.trim(),
    };
  }

  // Policy pages (/policy/<id> or /p/<id>.html)
  if (parts[0] === 'policy' || parts[0] === 'p') {
    const rawId = (parts[1] || 'about').replace(/\.html$/i, '').toLowerCase();
    if (rawId === 'free-tools') {
      return resolveRouteSeo(localizePath('/tools', lang), '', env);
    }
    const pageId: PolicyPageId =
      rawId === 'about-us'
        ? 'about'
        : rawId === 'contact-us'
        ? 'contact'
        : rawId === 'privacy'
        ? 'privacy-policy'
        : rawId === 'terms'
        ? 'terms-and-conditions'
        : rawId in POLICY_PAGES
        ? (rawId as PolicyPageId)
        : 'about';

    const page = getLocalizedPolicyPage(pageId, lang);
    const metaPage = t.policyMeta[pageId];
    const basePath = `/policy/${pageId}`;
    const canonicalUrl = `${origin}${localizePath(basePath, lang)}`;
    const title = metaPage?.seoTitle || page.seoTitle || `${page.title} — TRENDVERSE`;
    const description = truncateWordBoundary(
      metaPage?.seoDescription || page.seoDescription || page.subtitle,
      158
    );
    const schemaPageType =
      pageId === 'about' ? 'AboutPage' : pageId === 'contact' ? 'ContactPage' : 'WebPage';

    const contactNoscript =
      pageId === 'contact'
        ? `<p>${escapeHtml(t.policy.emailCardTitle)}: <a href="mailto:${escapeHtml(FOUNDER_BRAND_IDENTITY.contactEmail)}">${escapeHtml(FOUNDER_BRAND_IDENTITY.contactEmail)}</a> · ${escapeHtml(t.policy.whatsappCardTitle)}: <a href="${escapeHtml(FOUNDER_BRAND_IDENTITY.whatsappUrl)}" rel="noopener noreferrer">${escapeHtml(FOUNDER_BRAND_IDENTITY.whatsappDisplay)}</a></p>`
        : '';

    return {
      lang,
      title,
      description,
      canonicalUrl,
      alternates: buildHreflangAlternates(origin, basePath),
      robots: 'index, follow, max-image-preview:large',
      ogType: 'website',
      author: FOUNDER_BRAND_IDENTITY.founderName,
      prerenderPath: localizePath(basePath, lang),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          ...buildCoreNodes(origin, canonicalUrl, title, lang, schemaPageType),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
              { '@type': 'ListItem', position: 2, name: page.title, item: canonicalUrl },
            ],
          },
        ],
      },
      noscriptHtml: `
        <main>
          <h1>${escapeHtml(page.title)}</h1>
          <p>${escapeHtml(page.subtitle)}</p>
          ${contactNoscript}
          ${page.sections
            .map(
              (s) =>
                `<section><h2>${escapeHtml(s.heading)}</h2>${s.body
                  .map((b) => `<p>${escapeHtml(b)}</p>`)
                  .join('')}</section>`
            )
            .join('')}
          ${renderNoscriptFooterLinks(lang)}
        </main>
      `.trim(),
    };
  }

  // Careers routes (/careers and /careers/<tab>)
  if (parts[0] === 'careers') {
    const tabKey = parts[1] || 'overview';
    const cfg = CAREERS_TAB_SEO.find((c) => c.tab === tabKey) || CAREERS_TAB_SEO[0];
    const localizedTabLabel = t.careers.tabs[cfg.tab] || cfg.label;
    const tabSeo = t.careers.tabSeo[cfg.tab];
    const title = tabSeo?.title || cfg.title;
    const description = tabSeo?.description || cfg.description;
    const heading = tabSeo?.heading || title;
    const canonicalUrl = `${origin}${localizePath(cfg.path, lang)}`;
    const careersOverviewUrl = `${origin}${localizePath('/careers', lang)}`;

    const breadcrumbs = [
      { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
      { '@type': 'ListItem', position: 2, name: t.header.navCareers, item: careersOverviewUrl },
      ...(cfg.tab !== 'overview'
        ? [{ '@type': 'ListItem', position: 3, name: localizedTabLabel, item: canonicalUrl }]
        : []),
    ];

    const graph: Record<string, unknown>[] = [
      ...buildCoreNodes(origin, canonicalUrl, title, lang, 'WebPage'),
      { '@type': 'BreadcrumbList', itemListElement: breadcrumbs },
    ];
    if (cfg.tab === 'tools') {
      graph.push({
        '@type': 'WebApplication',
        name: `${t.careers.portalTitle} — ${localizedTabLabel}`,
        url: canonicalUrl,
        inLanguage: lang,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'All',
        description,
        creator: { '@id': `${origin}/#founder-vicky` },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      });
    }

    const careerToolsLinks =
      cfg.tab === 'tools'
        ? `<section><h2>${escapeHtml(t.tools.relatedReadingHeading)}</h2><ul><li><a href="${localizePath('/article/understanding-real-yield-inflation-adjustment-and-compounding-horizons', lang)}">Understanding Real Yield, Inflation Adjustment, and Compounding Horizons</a></li><li><a href="${localizePath('/tools/percentage-calculator', lang)}">${escapeHtml(t.tools.items['percentage-calculator'].name)}</a></li></ul></section>`
        : '';

    return {
      lang,
      title,
      description,
      canonicalUrl,
      alternates: buildHreflangAlternates(origin, cfg.path),
      robots: 'index, follow, max-image-preview:large',
      ogType: 'website',
      author: FOUNDER_BRAND_IDENTITY.founderName,
      prerenderPath: localizePath(cfg.path, lang),
      jsonLd: { '@context': 'https://schema.org', '@graph': graph },
      noscriptHtml: `
        <main>
          <h1>${escapeHtml(heading)}</h1>
          <p>${escapeHtml(description)}</p>
          <ul>
            ${CAREERS_TAB_SEO.map((item) => {
              const label = t.careers.tabs[item.tab] || item.label;
              return `<li><a href="${localizePath(item.path, lang)}">${escapeHtml(label)}</a></li>`;
            }).join('')}
          </ul>
          ${careerToolsLinks}
          ${renderNoscriptFooterLinks(lang)}
        </main>
      `.trim(),
    };
  }

  // Standalone public editorial apps
  if (parts[0] === 'briefing') {
    const basePath = '/briefing';
    const canonicalUrl = `${origin}${localizePath(basePath, lang)}`;
    const title = t.seoRoutes.briefingTitle;
    const description = t.seoRoutes.briefingDescription;
    return {
      lang,
      title,
      description,
      canonicalUrl,
      alternates: buildHreflangAlternates(origin, basePath),
      robots: 'index, follow, max-image-preview:large',
      ogType: 'website',
      author: FOUNDER_BRAND_IDENTITY.publisherName,
      prerenderPath: localizePath(basePath, lang),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          ...buildCoreNodes(origin, canonicalUrl, title, lang, 'WebPage'),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
              { '@type': 'ListItem', position: 2, name: t.briefing.title, item: canonicalUrl },
            ],
          },
        ],
      },
      noscriptHtml: `<main><h1>${escapeHtml(t.briefing.title)}</h1><p>${escapeHtml(description)}</p>${renderNoscriptFooterLinks(lang)}</main>`,
    };
  }

  if (parts[0] === 'trend-battle') {
    const basePath = '/trend-battle';
    const canonicalUrl = `${origin}${localizePath(basePath, lang)}`;
    const title = t.seoRoutes.trendBattleTitle;
    const description = t.seoRoutes.trendBattleDescription;
    return {
      lang,
      title,
      description,
      canonicalUrl,
      alternates: buildHreflangAlternates(origin, basePath),
      robots: 'index, follow, max-image-preview:large',
      ogType: 'website',
      author: FOUNDER_BRAND_IDENTITY.publisherName,
      prerenderPath: localizePath(basePath, lang),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          ...buildCoreNodes(origin, canonicalUrl, title, lang, 'WebPage'),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
              { '@type': 'ListItem', position: 2, name: t.trendBattle.title, item: canonicalUrl },
            ],
          },
        ],
      },
      noscriptHtml: `<main><h1>${escapeHtml(t.trendBattle.title)}</h1><p>${escapeHtml(description)}</p>${renderNoscriptFooterLinks(lang)}</main>`,
    };
  }

  if (parts[0] === 'ai-center') {
    const basePath = '/ai-center';
    const canonicalUrl = `${origin}${localizePath(basePath, lang)}`;
    const title = t.seoRoutes.aiCenterTitle;
    const description = t.seoRoutes.aiCenterDescription;
    return {
      lang,
      title,
      description,
      canonicalUrl,
      alternates: buildHreflangAlternates(origin, basePath),
      robots: 'index, follow, max-image-preview:large',
      ogType: 'website',
      author: FOUNDER_BRAND_IDENTITY.publisherName,
      prerenderPath: localizePath(basePath, lang),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          ...buildCoreNodes(origin, canonicalUrl, title, lang, 'WebPage'),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
              { '@type': 'ListItem', position: 2, name: t.aiCenter.title, item: canonicalUrl },
            ],
          },
        ],
      },
      noscriptHtml: `<main><h1>${escapeHtml(t.aiCenter.title)}</h1><p>${escapeHtml(description)}</p>${renderNoscriptFooterLinks(lang)}</main>`,
    };
  }

  if (parts[0] === 'news-center') {
    const basePath = '/news-center';
    const canonicalUrl = `${origin}${localizePath(basePath, lang)}`;
    const title = t.seoRoutes.newsCenterTitle;
    const description = t.seoRoutes.newsCenterDescription;
    return {
      lang,
      title,
      description,
      canonicalUrl,
      alternates: buildHreflangAlternates(origin, basePath),
      robots: 'index, follow, max-image-preview:large',
      ogType: 'website',
      author: FOUNDER_BRAND_IDENTITY.publisherName,
      prerenderPath: localizePath(basePath, lang),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          ...buildCoreNodes(origin, canonicalUrl, title, lang, 'CollectionPage'),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: t.common.home, item: homeUrl },
              { '@type': 'ListItem', position: 2, name: t.newsCenter.title, item: canonicalUrl },
            ],
          },
        ],
      },
      noscriptHtml: `<main><h1>${escapeHtml(t.newsCenter.title)}</h1><p>${escapeHtml(description)}</p>${renderNoscriptFooterLinks(lang)}</main>`,
    };
  }

  // Non-indexed personal / internal admin routes (no hreflang, robots: noindex)
  if (parts[0] === 'whats-new') {
    const canonicalUrl = `${origin}${localizePath('/whats-new', lang)}`;
    const title = t.seoRoutes.whatsNewTitle;
    const description = t.seoRoutes.whatsNewDescription;
    return {
      lang,
      title,
      description,
      canonicalUrl,
      robots: 'noindex, follow',
      ogType: 'website',
      author: FOUNDER_BRAND_IDENTITY.publisherName,
      prerenderPath: localizePath('/whats-new', lang),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': buildCoreNodes(origin, canonicalUrl, title, lang, 'WebPage'),
      },
      noscriptHtml: `<main><h1>${escapeHtml(t.whatsNew.title)}</h1><p>${escapeHtml(description)}</p>${renderNoscriptFooterLinks(lang)}</main>`,
    };
  }

  if (parts[0] === 'blogger-theme') {
    const canonicalUrl = `${origin}${localizePath('/blogger-theme', lang)}`;
    const title = t.seoRoutes.bloggerHubTitle;
    const description = t.seoRoutes.bloggerHubDescription;
    return {
      lang,
      title,
      description,
      canonicalUrl,
      robots: 'noindex, follow',
      ogType: 'website',
      author: FOUNDER_BRAND_IDENTITY.founderName,
      prerenderPath: localizePath('/blogger-theme', lang),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': buildCoreNodes(origin, canonicalUrl, title, lang, 'WebPage'),
      },
      noscriptHtml: `<main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>${renderNoscriptFooterLinks(lang)}</main>`,
    };
  }

  // Unknown subpaths receive 404 / noindex, follow
  if (cleanPathname !== '/') {
    return buildNotFoundSeo(origin, rawPathname, lang);
  }

  // Homepage ("/", "/hi", "/mr")
  const canonicalUrl = homeUrl;
  const title = t.seoRoutes.homeTitle;
  const description = t.seoRoutes.homeDescription;

  const featuredArticlesHtml = EVERGREEN_ARTICLES.filter(
    (a) => a.editorialStatus !== 'draft-pending-review'
  )
    .map((baseArt) => {
      const a = getLocalizedArticle(baseArt, lang);
      return `<li><a href="${localizePath(`/article/${encodeURIComponent(a.slug)}`, lang)}">${escapeHtml(a.title)}</a> (${escapeHtml(a.categoryName)}) — ${escapeHtml(a.summary)}</li>`;
    })
    .join('');

  return {
    lang,
    title,
    description,
    canonicalUrl,
    alternates: buildHreflangAlternates(origin, '/'),
    robots: 'index, follow, max-image-preview:large',
    ogType: 'website',
    imageUrl: `${origin}/og-image.png`,
    author: `${FOUNDER_BRAND_IDENTITY.founderName} — Founder & Developer, TRENDVERSE`,
    prerenderPath: localizePath('/', lang),
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        ...buildCoreNodes(origin, canonicalUrl, title, lang, 'WebPage'),
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: t.common.home, item: canonicalUrl },
          ],
        },
      ],
    },
    noscriptHtml: `
      <main>
        <h1>${escapeHtml(t.common.brandName)} — ${escapeHtml(t.common.tagline)}</h1>
        <p>${escapeHtml(description)}</p>
        <section>
          <h2>${escapeHtml(t.home.deskSectionsHeading)}</h2>
          <ul>${featuredArticlesHtml}</ul>
        </section>
        ${renderNoscriptFooterLinks(lang)}
      </main>
    `.trim(),
  };
}

export function getIndexableSitemapEntries(
  env: Record<string, string | undefined> = process.env
): SitemapEntry[] {
  const origin = resolveSiteOrigin(env);
  const todayIso = new Date().toISOString().slice(0, 10);
  const staticReleaseIso = '2026-12-05';

  const baseItems: Array<{
    basePath: string;
    lastmod: string;
    changefreq: 'hourly' | 'daily' | 'weekly' | 'monthly';
    priority: string;
  }> = [
    { basePath: '/', lastmod: todayIso, changefreq: 'daily', priority: '1.0' },
    { basePath: '/news-center', lastmod: todayIso, changefreq: 'hourly', priority: '0.9' },
    { basePath: '/briefing', lastmod: todayIso, changefreq: 'daily', priority: '0.9' },
    { basePath: '/ai-center', lastmod: todayIso, changefreq: 'daily', priority: '0.9' },
    { basePath: '/trend-battle', lastmod: todayIso, changefreq: 'daily', priority: '0.8' },
  ];

  for (const c of CAREERS_TAB_SEO) {
    const isLiveFeedTab = c.tab === 'overview' || c.tab === 'jobs' || c.tab === 'scholarships';
    baseItems.push({
      basePath: c.path,
      lastmod: isLiveFeedTab ? todayIso : staticReleaseIso,
      changefreq: c.tab === 'overview' || c.tab === 'jobs' ? 'daily' : 'weekly',
      priority: c.tab === 'overview' ? '0.9' : '0.8',
    });
  }

  baseItems.push({
    basePath: '/tools',
    lastmod: staticReleaseIso,
    changefreq: 'monthly',
    priority: '0.8',
  });
  for (const tool of TOOL_SEO_ITEMS) {
    baseItems.push({
      basePath: `/tools/${tool.id}`,
      lastmod: staticReleaseIso,
      changefreq: 'monthly',
      priority: '0.7',
    });
  }

  for (const cat of EDITORIAL_CATEGORIES) {
    baseItems.push({
      basePath: `/search/label/${encodeURIComponent(cat.bloggerLabel)}`,
      lastmod: '2026-12-05',
      changefreq: 'weekly',
      priority: '0.8',
    });
  }

  for (const article of EVERGREEN_ARTICLES) {
    if (article.editorialStatus === 'draft-pending-review') continue;
    baseItems.push({
      basePath: `/article/${encodeURIComponent(article.slug)}`,
      lastmod: article.updatedAt || article.publishedAt || staticReleaseIso,
      changefreq: 'monthly',
      priority: article.featured ? '0.9' : '0.8',
    });
  }

  for (const pageId of Object.keys(POLICY_PAGES) as PolicyPageId[]) {
    baseItems.push({
      basePath: `/policy/${pageId}`,
      lastmod: '2026-12-05',
      changefreq: 'monthly',
      priority: '0.5',
    });
  }

  const entries: SitemapEntry[] = [];
  for (const item of baseItems) {
    const alternates = buildHreflangAlternates(origin, item.basePath);
    for (const lang of SUPPORTED_LANGUAGES) {
      entries.push({
        loc: `${origin}${localizePath(item.basePath, lang)}`,
        lastmod: item.lastmod,
        changefreq: item.changefreq,
        priority: item.priority,
        alternates,
      });
    }
  }

  return entries;
}

export function getAllPrerenderPaths(): string[] {
  const basePaths = new Set<string>([
    '/',
    '/briefing',
    '/trend-battle',
    '/ai-center',
    '/news-center',
    '/tools',
    '/whats-new',
    '/blogger-theme',
  ]);

  for (const c of CAREERS_TAB_SEO) basePaths.add(c.path);
  for (const t of TOOL_SEO_ITEMS) basePaths.add(`/tools/${t.id}`);
  for (const cat of EDITORIAL_CATEGORIES) {
    basePaths.add(`/search/label/${encodeURIComponent(cat.bloggerLabel)}`);
    basePaths.add(`/category/${cat.slug}`);
  }
  for (const art of EVERGREEN_ARTICLES) {
    basePaths.add(`/article/${art.slug}`);
  }
  for (const pageId of Object.keys(POLICY_PAGES) as PolicyPageId[]) {
    basePaths.add(`/policy/${pageId}`);
  }

  const allPaths: string[] = [];
  for (const bp of basePaths) {
    for (const lang of SUPPORTED_LANGUAGES) {
      allPaths.push(localizePath(bp, lang));
    }
  }
  return allPaths;
}

export function generateSitemapXml(
  env: Record<string, string | undefined> = process.env
): string {
  const entries = getIndexableSitemapEntries(env);
  const urlNodes = entries
    .map((item) => {
      const altNodes = item.alternates
        ? item.alternates
            .map(
              (alt) =>
                `    <xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${escapeXml(alt.href)}" />`
            )
            .join('\n')
        : '';
      return `  <url>
    <loc>${escapeXml(item.loc)}</loc>
    <lastmod>${escapeXml(item.lastmod)}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>${altNodes ? `\n${altNodes}` : ''}
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlNodes}
</urlset>
`;
}

export function generateRobotsTxt(
  env: Record<string, string | undefined> = process.env
): string {
  const origin = resolveSiteOrigin(env);
  return `# TRENDVERSE Robots Directives
# Production URL: ${origin}

User-agent: *
Allow: /
Allow: /hi
Allow: /mr
Allow: /search/label/
Allow: /hi/search/label/
Allow: /mr/search/label/
Disallow: /api/
Disallow: /*?q=
Disallow: /*?query=
Disallow: /*?s=
Disallow: /search?
Disallow: /hi/search?
Disallow: /mr/search?

Sitemap: ${origin}/sitemap.xml
`;
}

export function generateAdsTxt(
  env: Record<string, string | undefined> = process.env
): string {
  const rawId = (env.ADSENSE_PUBLISHER_ID || env.VITE_ADSENSE_PUBLISHER_ID || '').trim();
  const normalized = rawId.replace(/^ca-/i, '');
  if (/^pub-\d{10,20}$/.test(normalized)) {
    return `google.com, ${normalized}, DIRECT, f08c47fec0942fa0\n`;
  }
  return `# TRENDVERSE ads.txt
# No active AdSense publisher ID is configured yet.
# After Google AdSense approves your site, set ADSENSE_PUBLISHER_ID=pub-XXXXXXXXXXXXXXXX
# (or ca-pub-XXXXXXXXXXXXXXXX) in your Vercel environment variables to publish your verified line automatically.
`;
}

export function injectSeoIntoHtml(
  templateHtml: string,
  pathname: string,
  search = '',
  env: Record<string, string | undefined> = process.env,
  preResolvedSeo?: RouteSeoData
): string {
  const origin = resolveSiteOrigin(env);
  const seo = preResolvedSeo ?? resolveRouteSeo(pathname, search, env);
  const gscToken = (env.VITE_GSC_VERIFICATION || env.GSC_VERIFICATION || '').trim();
  const bingToken = (env.VITE_BING_VERIFICATION || env.BING_VERIFICATION || '').trim();
  const hasStaticGscTag = /<meta\s+[^>]*name=["']google-site-verification["']/i.test(templateHtml);

  const verificationTags = [
    gscToken && !hasStaticGscTag
      ? `    <meta name="google-site-verification" content="${escapeHtml(gscToken)}" />`
      : '',
    bingToken
      ? `    <meta name="msvalidate.01" content="${escapeHtml(bingToken)}" />`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const articleMetaTags =
    seo.ogType === 'article'
      ? [
          seo.publishedTime
            ? `    <meta property="article:published_time" content="${escapeHtml(seo.publishedTime)}" />`
            : '',
          seo.modifiedTime
            ? `    <meta property="article:modified_time" content="${escapeHtml(seo.modifiedTime)}" />`
            : '',
          seo.articleSection
            ? `    <meta property="article:section" content="${escapeHtml(seo.articleSection)}" />`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      : '';

  const hreflangTags = seo.alternates?.length
    ? '\n' +
      seo.alternates
        .map(
          (alt) =>
            `    <link rel="alternate" hreflang="${alt.hreflang}" href="${escapeHtml(alt.href)}" />`
        )
        .join('\n')
    : '';

  const ogLocaleAlternateTags = seo.alternates?.length
    ? '\n' +
      SUPPORTED_LANGUAGES.filter((l) => l !== seo.lang)
        .map(
          (other) =>
            `    <meta property="og:locale:alternate" content="${LANGUAGE_META[other].ogLocale}" />`
        )
        .join('\n')
    : '';

  const ogImageUrl = resolveAbsoluteImageUrl(origin, seo.imageUrl);
  const isDefaultOgImage = ogImageUrl.endsWith('/og-image.png');
  const resolvedOgWidth = seo.imageWidth ?? (isDefaultOgImage ? 1200 : undefined);
  const resolvedOgHeight = seo.imageHeight ?? (isDefaultOgImage ? 630 : undefined);
  const ogImageDimensions =
    resolvedOgWidth && resolvedOgHeight
      ? `\n    <meta property="og:image:width" content="${resolvedOgWidth}" />\n    <meta property="og:image:height" content="${resolvedOgHeight}" />`
      : '';
  const ogImageAltTag = seo.imageAlt
    ? `\n    <meta property="og:image:alt" content="${escapeHtml(seo.imageAlt)}" />`
    : '';
  const twitterImageAltTag = seo.imageAlt
    ? `\n    <meta name="twitter:image:alt" content="${escapeHtml(seo.imageAlt)}" />`
    : '';
  const ogUrl = seo.canonicalUrl || `${origin}${pathname === '/' ? '/' : pathname}`;

  const routeMetaBlock = `
    <title>${escapeHtml(seo.title)}</title>
    <meta name="description" content="${escapeHtml(seo.description)}" />
    <meta name="robots" content="${escapeHtml(seo.robots)}" />
    <meta name="author" content="${escapeHtml(seo.author)}" />${
      seo.canonicalUrl ? `\n    <link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />` : ''
    }${hreflangTags}
    <meta property="og:type" content="${seo.ogType}" />
    <meta property="og:site_name" content="TRENDVERSE" />
    <meta property="og:title" content="${escapeHtml(seo.title)}" />
    <meta property="og:description" content="${escapeHtml(seo.description)}" />
    <meta property="og:url" content="${escapeHtml(ogUrl)}" />
    <meta property="og:locale" content="${LANGUAGE_META[seo.lang].ogLocale}" />${ogLocaleAlternateTags}
    <meta property="og:image" content="${escapeHtml(ogImageUrl)}" />${ogImageDimensions}${ogImageAltTag}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(seo.title)}" />
    <meta name="twitter:description" content="${escapeHtml(seo.description)}" />
    <meta name="twitter:url" content="${escapeHtml(ogUrl)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />${twitterImageAltTag}
${articleMetaTags}${verificationTags ? `\n${verificationTags}` : ''}
    <script type="application/ld+json" id="trendverse-route-schema">${JSON.stringify(seo.jsonLd)}</script>
  `.trim();

  let html = templateHtml;

  // Set <html lang="..."> per resolved language
  html = html.replace(
    /<html\b([^>]*?)\blang=(["'])[^"']*\2/i,
    `<html$1lang="${LANGUAGE_META[seo.lang].htmlLang}"`
  );

  // Replace existing head SEO block between markers if present, else replace <title>
  if (html.includes('<!-- SEO_HEAD_START -->') && html.includes('<!-- SEO_HEAD_END -->')) {
    html = html.replace(
      /<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/,
      `<!-- SEO_HEAD_START -->\n    ${routeMetaBlock}\n    <!-- SEO_HEAD_END -->`
    );
  } else {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`);
  }

  // Inject crawlable <noscript> semantic fallback for non-JS crawlers without disturbing React mount
  const noscriptBlock = `<noscript data-seo-fallback="true">${seo.noscriptHtml}</noscript>`;
  if (html.includes('<noscript data-seo-fallback="true">')) {
    html = html.replace(
      /<noscript data-seo-fallback="true">[\s\S]*?<\/noscript>/,
      noscriptBlock
    );
  } else {
    html = html.replace('<div id="root"></div>', `<div id="root"></div>\n    ${noscriptBlock}`);
  }

  return html;
}
