import { EDITORIAL_CATEGORIES } from './categories';
import { EVERGREEN_ARTICLE_SUMMARIES } from './articleSummaries';
import { LanguageCode } from '../i18n/types';
import { AppRoute } from '../types/editorial';

export interface LanguageGrowthTrack {
  lang: LanguageCode;
  label: string;
  nativeLabel: string;
  basePath: string;
  canonicalHome: string;
  primaryMarkets: string[];
  editorialFocus: string;
  nonLiteralLocalizationNotes: string;
}

export interface PriorityCountryFramework {
  code: 'IN' | 'US' | 'GB' | 'CA' | 'AU' | 'OTHER';
  countryName: string;
  preferredLanguages: string;
  keyDesks: string[];
  gscDimensionNote: string;
}

export interface ContentOpportunityTopic {
  id: string;
  pillar: string;
  categorySlug: string;
  priorityTier: 'Core Pillar' | 'Growth Expansion' | 'Evergreen Utility';
  primaryIntent: 'Informational Explainer' | 'Career & Opportunity' | 'Utility Tool' | 'Research Reference';
  targetLanguages: LanguageCode[];
  primarySources: string[];
  suggestedClusterRoute: AppRoute;
  clusterRouteLabel: string;
  discoverFitNotes: string;
}

export interface AiReferralSourceSpec {
  domain: string;
  platformName: string;
  ga4SourcePattern: string;
  measurementMethod: string;
}

export interface Ga4KeyEventSpec {
  eventName: string;
  markAsKeyEvent: boolean;
  triggerCondition: string;
  piiSafeParameters: string[];
  exclusions: string;
}

export interface DiscoverReadinessCheckItem {
  id: string;
  criterion: string;
  status: 'PASS' | 'IMPROVE' | 'PENDING_EXTERNAL';
  evidence: string;
}

export interface GscSetupStep {
  id: string;
  stepTitle: string;
  detail: string;
  automatedStatus: 'Verified in Build' | 'Manual GSC Action Required';
}

export const LANGUAGE_GROWTH_TRACKS: LanguageGrowthTrack[] = [
  {
    lang: 'en',
    label: 'English',
    nativeLabel: 'English',
    basePath: '/',
    canonicalHome: 'https://globaletrends.vercel.app/',
    primaryMarkets: ['India', 'United States', 'United Kingdom', 'Canada', 'Australia'],
    editorialFocus:
      'International technology infrastructure, macroeconomic mechanics, space science, verified remote careers, and free browser-local utilities.',
    nonLiteralLocalizationNotes:
      'Maintains neutral international English with clear attribution to primary standards bodies (W3C, NIST, OECD, NASA, IMF).',
  },
  {
    lang: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    basePath: '/hi',
    canonicalHome: 'https://globaletrends.vercel.app/hi',
    primaryMarkets: ['India', 'Global Indian Diaspora'],
    editorialFocus:
      'Natural Devanagari Hindi explainers on AI infrastructure, central banking, global trade, government recruitment portals, scholarships, and digital skills.',
    nonLiteralLocalizationNotes:
      'Written in idiomatic Hindi prose while preserving exact technical terms (e.g., CPI, KV-cache, CLS, AV1) for bilingual clarity in search.',
  },
  {
    lang: 'mr',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    basePath: '/mr',
    canonicalHome: 'https://globaletrends.vercel.app/mr',
    primaryMarkets: ['Maharashtra & India', 'Global Marathi Diaspora'],
    editorialFocus:
      'Natural Devanagari Marathi explainers covering engineering, economics, space science, student scholarships, civil service portals, and calculators.',
    nonLiteralLocalizationNotes:
      'Uses natural Marathi editorial phrasing suited to students and working professionals without mechanical word-for-word translation.',
  },
];

export const PRIORITY_COUNTRY_FRAMEWORKS: PriorityCountryFramework[] = [
  {
    code: 'IN',
    countryName: 'India',
    preferredLanguages: 'English (/), Hindi (/hi), Marathi (/mr)',
    keyDesks: ['Careers & Scholarships', 'Technology & AI', 'Government Recruitment Portals', 'Free Utilities'],
    gscDimensionNote: 'Segment in Search Console by Country = IND paired with Page path (/ vs /hi vs /mr).',
  },
  {
    code: 'US',
    countryName: 'United States',
    preferredLanguages: 'English (/)',
    keyDesks: ['Technology & AI', 'Business & Finance', 'Science & Space', 'AI Intelligence Center'],
    gscDimensionNote: 'Segment in Search Console by Country = USA and compare CTR on long-form technical explainers.',
  },
  {
    code: 'GB',
    countryName: 'United Kingdom',
    preferredLanguages: 'English (/)',
    keyDesks: ['World Affairs', 'Business & Finance', 'Technology & AI'],
    gscDimensionNote: 'Track UK search impressions across central bank policy, maritime trade, and streaming explainers.',
  },
  {
    code: 'CA',
    countryName: 'Canada',
    preferredLanguages: 'English (/)',
    keyDesks: ['Careers & Scholarships', 'Technology & AI', 'Free Utilities'],
    gscDimensionNote: 'Monitor Canadian international scholarship, remote tech roles, and utility calculator queries.',
  },
  {
    code: 'AU',
    countryName: 'Australia',
    preferredLanguages: 'English (/)',
    keyDesks: ['Science & Space', 'World Affairs', 'Technology & AI'],
    gscDimensionNote: 'Compare impression-to-click yield in AUS timezone alongside Asia-Pacific RSS dispatches.',
  },
  {
    code: 'OTHER',
    countryName: 'Rest of World (EU, APAC, MENA, LATAM)',
    preferredLanguages: 'English (/ with x-default fallback)',
    keyDesks: ['Global News Center', 'Trend Battle', 'Free Utilities'],
    gscDimensionNote: 'Verify x-default resolves to English canonical (/) for unmatched regional queries.',
  },
];

export const CONTENT_OPPORTUNITY_TOPICS: ContentOpportunityTopic[] = [
  {
    id: 'topic-ai',
    pillar: 'Artificial Intelligence',
    categorySlug: 'technology-ai',
    priorityTier: 'Core Pillar',
    primaryIntent: 'Informational Explainer',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['Google AI Blog', 'MIT News AI', 'NIST AI RMF', 'OECD AI Principles'],
    suggestedClusterRoute: { view: 'article', slug: 'how-modern-ai-inference-infrastructure-scales-globally' },
    clusterRouteLabel: 'AI Inference Architecture Explainer & AI Center',
    discoverFitNotes: 'Pair explainers with unique 1200px+ architectural visuals and clear author-reviewed dates.',
  },
  {
    id: 'topic-global-tech',
    pillar: 'Global Technology',
    categorySlug: 'technology-ai',
    priorityTier: 'Core Pillar',
    primaryIntent: 'Informational Explainer',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['W3C Web Performance WG', 'MDN Web Docs', 'IETF Open Standards'],
    suggestedClusterRoute: { view: 'article', slug: 'engineering-zero-cls-digital-publications-for-global-mobile-readers' },
    clusterRouteLabel: 'Zero-CLS Web Engineering Guide',
    discoverFitNotes: 'Strong cross-link anchor to Free Browser Tools and mobile performance explainers.',
  },
  {
    id: 'topic-business-economy',
    pillar: 'Business & Economy',
    categorySlug: 'business-finance',
    priorityTier: 'Core Pillar',
    primaryIntent: 'Informational Explainer',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['IMF Data', 'World Bank', 'BIS Monetary Research', 'Federal Reserve / RBI Releases'],
    suggestedClusterRoute: { view: 'article', slug: 'how-central-banks-measure-core-inflation-and-purchasing-power' },
    clusterRouteLabel: 'Core Inflation & Real Yield Explainers',
    discoverFitNotes: 'Avoid speculative financial advice; link to Percentage Calculator with educational scope disclaimers.',
  },
  {
    id: 'topic-science-space',
    pillar: 'Science & Space',
    categorySlug: 'science-space',
    priorityTier: 'Core Pillar',
    primaryIntent: 'Research Reference',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['NASA News', 'ESA Space Science', 'STScI JWST Releases'],
    suggestedClusterRoute: { view: 'article', slug: 'why-deep-space-observatories-operate-in-the-infrared-spectrum' },
    clusterRouteLabel: 'Infrared Observatories & NASA Dispatch Desk',
    discoverFitNotes: 'High evergreen longevity when paired with verified NASA RSS dispatches and clear mission diagrams.',
  },
  {
    id: 'topic-world-affairs',
    pillar: 'World Affairs',
    categorySlug: 'world',
    priorityTier: 'Core Pillar',
    primaryIntent: 'Informational Explainer',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['UN News', 'WTO Trade Reports', 'BBC News', 'NPR'],
    suggestedClusterRoute: { view: 'article', slug: 'understanding-global-maritime-chokepoints-and-supply-chains' },
    clusterRouteLabel: 'Global Maritime Corridors & News Center',
    discoverFitNotes: 'Contextualize breaking RSS headlines with structural maritime and trade backgrounders.',
  },
  {
    id: 'topic-careers',
    pillar: 'Careers & Opportunities',
    categorySlug: 'careers',
    priorityTier: 'Growth Expansion',
    primaryIntent: 'Career & Opportunity',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['Official Employer Portals', 'Remotive / Arbeitnow / Adzuna', 'UPSC / SSC / USAJOBS'],
    suggestedClusterRoute: { view: 'careers', tab: 'jobs' },
    clusterRouteLabel: 'TRENDVERSE CAREERS Verified Jobs & Gov Portals',
    discoverFitNotes: 'Exclude non-official unverified links; emphasize fee-free official source attribution.',
  },
  {
    id: 'topic-digital-skills',
    pillar: 'Digital Skills',
    categorySlug: 'tools',
    priorityTier: 'Evergreen Utility',
    primaryIntent: 'Utility Tool',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['W3C Accessibility Guidelines', 'Unicode Standard', 'NIST Units'],
    suggestedClusterRoute: { view: 'tools', toolId: 'word-counter' },
    clusterRouteLabel: 'Free Browser-Local Productivity & Text Tools',
    discoverFitNotes: 'Connect Word Counter, Character Counter, and Career Resume Tools with instructional FAQs.',
  },
  {
    id: 'topic-education',
    pillar: 'Education & Scholarships',
    categorySlug: 'careers',
    priorityTier: 'Growth Expansion',
    primaryIntent: 'Career & Opportunity',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['National Scholarship Portal', 'DAAD', 'Chevening', 'Fulbright Official Portals'],
    suggestedClusterRoute: { view: 'careers', tab: 'scholarships' },
    clusterRouteLabel: 'Global Scholarships & Student Resources',
    discoverFitNotes: 'High Hindi and Marathi search demand in India; ensure clear eligibility & official portal links.',
  },
  {
    id: 'topic-entertainment',
    pillar: 'Entertainment & Media Tech',
    categorySlug: 'entertainment',
    priorityTier: 'Evergreen Utility',
    primaryIntent: 'Informational Explainer',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['Alliance for Open Media (AV1)', 'MPEG-DASH / HLS Specs', 'UNESCO Media Reports'],
    suggestedClusterRoute: { view: 'article', slug: 'how-adaptive-bitrate-streaming-delivers-4k-cinema-worldwide' },
    clusterRouteLabel: 'Adaptive Bitrate Streaming & Cinema Tech',
    discoverFitNotes: 'Focus on verifiable codec, OTT delivery, and global media economics rather than rumor coverage.',
  },
  {
    id: 'topic-lifestyle',
    pillar: 'Lifestyle & Civic Ergonomics',
    categorySlug: 'lifestyle',
    priorityTier: 'Evergreen Utility',
    primaryIntent: 'Informational Explainer',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['WHO Healthy Workplaces', 'IEA Building Efficiency', 'ISO Ergonomics Standards'],
    suggestedClusterRoute: { view: 'article', slug: 'principles-of-biophilic-daylighting-in-modern-civic-workspaces' },
    clusterRouteLabel: 'Daylighting & Acoustic Ergonomics Guide',
    discoverFitNotes: 'Well-suited to multilingual evergreen lifestyle readers seeking evidence-backed workspace advice.',
  },
  {
    id: 'topic-climate-infrastructure',
    pillar: 'Climate, Energy & Grid Resilience',
    categorySlug: 'world',
    priorityTier: 'Growth Expansion',
    primaryIntent: 'Research Reference',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['UN Climate Change / UNFCCC', 'International Energy Agency (IEA)', 'NOAA Climate Data'],
    suggestedClusterRoute: { view: 'category', slug: 'world' },
    clusterRouteLabel: 'World Affairs Desk & Live Climate Feed',
    discoverFitNotes: 'Links international grid decarbonization and extreme-weather telemetry to the World Affairs desk.',
  },
  {
    id: 'topic-web-security-standards',
    pillar: 'Open Web Security & Identity Standards',
    categorySlug: 'technology-ai',
    priorityTier: 'Growth Expansion',
    primaryIntent: 'Informational Explainer',
    targetLanguages: ['en', 'hi', 'mr'],
    primarySources: ['W3C Security WG', 'NIST Digital Identity Guidelines', 'IETF HTTP & TLS Specs'],
    suggestedClusterRoute: { view: 'category', slug: 'technology-ai' },
    clusterRouteLabel: 'Technology & AI Standards Cluster',
    discoverFitNotes: 'High utility alignment with TRENDVERSE zero-PII privacy architecture and Consent Mode v2 documentation.',
  },
];

export interface MultilingualGa4ReportSpec {
  lang: LanguageCode;
  editionLabel: string;
  urlPrefix: string;
  pageViewDimensions: string[];
  keyEventsTracked: string[];
  editorialComparisonNote: string;
}

export const MULTILINGUAL_GA4_REPORTING_SPECS: MultilingualGa4ReportSpec[] = [
  {
    lang: 'en',
    editionLabel: 'English (International)',
    urlPrefix: '/ (root canonical)',
    pageViewDimensions: ['language = en', 'page_type', 'content_category', 'content_id'],
    keyEventsTracked: ['article_engagement', 'tool_value_action', 'careers_outbound_apply', 'contact_submit'],
    editorialComparisonNote: 'Compare long-form completion rate (`scroll_60` vs `read_15s`) and Discover entry landing pages.',
  },
  {
    lang: 'hi',
    editionLabel: 'हिन्दी (Hindi Edition)',
    urlPrefix: '/hi/*',
    pageViewDimensions: ['language = hi', 'page_type', 'content_category', 'content_id'],
    keyEventsTracked: ['article_engagement', 'tool_value_action', 'careers_outbound_apply', 'contact_submit'],
    editorialComparisonNote: 'Segment /hi reader retention, Careers scholarship demand, and language_select switches (`en -> hi`).',
  },
  {
    lang: 'mr',
    editionLabel: 'मराठी (Marathi Edition)',
    urlPrefix: '/mr/*',
    pageViewDimensions: ['language = mr', 'page_type', 'content_category', 'content_id'],
    keyEventsTracked: ['article_engagement', 'tool_value_action', 'careers_outbound_apply', 'contact_submit'],
    editorialComparisonNote: 'Monitor /mr article_engagement depth and regional student tool utilization without collecting PII.',
  },
];

export const AI_REFERRAL_SOURCES: AiReferralSourceSpec[] = [
  {
    domain: 'chatgpt.com',
    platformName: 'ChatGPT (OpenAI)',
    ga4SourcePattern: 'chatgpt.com',
    measurementMethod: 'GA4 Acquisition -> Traffic acquisition -> Session source = chatgpt.com (and chat.openai.com)',
  },
  {
    domain: 'perplexity.ai',
    platformName: 'Perplexity AI',
    ga4SourcePattern: 'perplexity.ai',
    measurementMethod: 'GA4 Session source / page_referrer matching perplexity.ai',
  },
  {
    domain: 'gemini.google.com',
    platformName: 'Google Gemini',
    ga4SourcePattern: 'gemini.google.com',
    measurementMethod: 'GA4 Session source matching gemini.google.com (separate from google / organic)',
  },
  {
    domain: 'copilot.microsoft.com',
    platformName: 'Microsoft Copilot',
    ga4SourcePattern: 'copilot.microsoft.com',
    measurementMethod: 'GA4 Session source matching copilot.microsoft.com / bing chat referrers',
  },
  {
    domain: 'claude.ai',
    platformName: 'Anthropic Claude',
    ga4SourcePattern: 'claude.ai',
    measurementMethod: 'GA4 Session source / referrer matching claude.ai',
  },
];

export const GA4_KEY_EVENT_SPECS: Ga4KeyEventSpec[] = [
  {
    eventName: 'article_engagement',
    markAsKeyEvent: true,
    triggerCondition: 'Fires once per (language, article slug) when reader scrolls >=60% OR remains active on article >=15s.',
    piiSafeParameters: ['language', 'page_type', 'content_category', 'content_id', 'engagement_trigger'],
    exclusions: 'Deduplicated per article session via trackedArticleEngagementKeys.',
  },
  {
    eventName: 'tool_value_action',
    markAsKeyEvent: true,
    triggerCondition: 'Fires once per session per tool on genuine value action (calculation input, copy output, or optional AI assist).',
    piiSafeParameters: ['language', 'page_type', 'tool_name', 'tool_action', 'ui_location'],
    exclusions: 'Never fires on passive tab selection (select_tab), reset/clear, or raw text/numbers.',
  },
  {
    eventName: 'careers_outbound_apply',
    markAsKeyEvent: true,
    triggerCondition: 'Fires when a candidate clicks the official outbound apply CTA on a Careers opportunity.',
    piiSafeParameters: ['language', 'page_type', 'content_category', 'source_publisher', 'destination_host', 'employment_type'],
    exclusions: 'Never transmits candidate identity or full query strings.',
  },
  {
    eventName: 'contact_submit',
    markAsKeyEvent: true,
    triggerCondition: 'Fires on validated submission of the Contact Us enquiry form.',
    piiSafeParameters: ['language', 'page_type', 'content_category', 'contact_topic'],
    exclusions: 'Strictly omits sender name, email address, and message body.',
  },
  {
    eventName: 'page_view / page_navigation',
    markAsKeyEvent: false,
    triggerCondition: 'Passive route impression and SPA transition telemetry.',
    piiSafeParameters: ['page_path', 'language', 'page_type'],
    exclusions: 'NEVER mark page_view or page_navigation as GA4 Key Events.',
  },
];

export const GOOGLE_DISCOVER_READINESS_ITEMS: DiscoverReadinessCheckItem[] = [
  {
    id: 'robots-preview',
    criterion: 'Large image preview directive (max-image-preview:large)',
    status: 'PASS',
    evidence: 'Configured on all 141 indexable prerendered HTML pages and SPA runtime.',
  },
  {
    id: 'og-dimensions',
    criterion: 'Primary social/Discover image >= 1200px wide (og-image.png = 1200x630)',
    status: 'PASS',
    evidence: 'public/og-image.png verified at 1200x630 px with explicit og:image:width/height metadata.',
  },
  {
    id: 'article-schema-authorship',
    criterion: 'Article JSON-LD, publication/modified dates, named editor, Corrections & Editorial Policy',
    status: 'PASS',
    evidence: 'All 8 evergreen articles carry authorName, reviewedBy, datePublished, dateModified, and E-E-A-T policy links.',
  },
  {
    id: 'unique-article-photos',
    criterion: 'Unique high-resolution (>=1200px) featured image per article (vs shared og-image.png fallback)',
    status: 'PASS',
    evidence:
      'All 8 evergreen articles now feature bespoke 1600x900 PNG + responsive WebP (1600w/800w) editorial plates in public/images/articles/, wired uniquely into og:image and Article JSON-LD ImageObject.',
  },
  {
    id: 'discover-performance',
    criterion: 'Google Search Console Discover performance report',
    status: 'PENDING_EXTERNAL',
    evidence: 'Discover eligibility and traffic depend strictly on Google editorial & user-interest systems once verified in GSC.',
  },
];

export const GSC_SETUP_CHECKLIST: GscSetupStep[] = [
  {
    id: 'gsc-meta',
    stepTitle: 'HTML Verification Meta Tag',
    detail: 'google-site-verification tag present in index.html and all 148 prerendered HTML outputs.',
    automatedStatus: 'Verified in Build',
  },
  {
    id: 'gsc-property',
    stepTitle: 'Verify Domain & URL-Prefix Properties in Google Search Console',
    detail: 'Confirm https://globaletrends.vercel.app/ (or DNS TXT Domain property) is verified under your Google account.',
    automatedStatus: 'Manual GSC Action Required',
  },
  {
    id: 'gsc-sitemap',
    stepTitle: 'Submit Multilingual XML Sitemap (/sitemap.xml)',
    detail: 'Submit https://globaletrends.vercel.app/sitemap.xml (123 canonical multilingual URLs with reciprocal hreflang).',
    automatedStatus: 'Manual GSC Action Required',
  },
  {
    id: 'gsc-inspect',
    stepTitle: 'Inspect Priority URLs (/, /hi, /mr, /news-center, /careers, top articles)',
    detail: 'Run URL Inspection -> Test Live URL to confirm Googlebot sees canonical, hreflang, and prerendered text.',
    automatedStatus: 'Manual GSC Action Required',
  },
  {
    id: 'gsc-international',
    stepTitle: 'Monitor International & Country Filters + GA4 Key Events',
    detail: 'Mark article_engagement, tool_value_action, careers_outbound_apply, and contact_submit as Key Events in GA4 Admin; exclude page_view.',
    automatedStatus: 'Manual GSC Action Required',
  },
];

export function getLocalSeoInventorySummary() {
  return {
    totalCategories: EDITORIAL_CATEGORIES.length,
    totalEvergreenArticles: EVERGREEN_ARTICLE_SUMMARIES.filter(
      (a) => a.editorialStatus !== 'draft-pending-review'
    ).length,
    totalLanguages: LANGUAGE_GROWTH_TRACKS.length,
    expectedSitemapUrls: 123,
    expectedPrerenderHtmlCount: 148,
    expectedNoindexHtmlCount: 7,
    ga4MeasurementId: 'G-TN4QF7535G',
    adsensePublisherId: 'ca-pub-4181651944252358',
    adsenseAdsEnabled: false,
  };
}

export interface ContentOpportunityCoverageRow extends ContentOpportunityTopic {
  liveExplainersCount: number;
  verifiedSourcesCount: number;
  coverageStatus: 'Active Cluster' | 'Expansion Opportunity';
}

export function getLiveContentOpportunityMatrix(
  qualityArticles?: Array<{ slug: string; category: string; sourceCount: number }>
): ContentOpportunityCoverageRow[] {
  const published = EVERGREEN_ARTICLE_SUMMARIES.filter(
    (a) => a.editorialStatus !== 'draft-pending-review'
  );
  return CONTENT_OPPORTUNITY_TOPICS.map((topic) => {
    const matching = published.filter((art) => {
      if (topic.suggestedClusterRoute.view === 'article') {
        return art.slug === topic.suggestedClusterRoute.slug || art.category === topic.categorySlug;
      }
      return art.category === topic.categorySlug;
    });
    const verifiedSourcesCount = qualityArticles
      ? qualityArticles
          .filter((qa) => matching.some((m) => m.slug === qa.slug))
          .reduce((sum, qa) => sum + qa.sourceCount, 0)
      : topic.primarySources.length;

    return {
      ...topic,
      liveExplainersCount: matching.length,
      verifiedSourcesCount,
      coverageStatus:
        matching.length > 0 ||
        topic.categorySlug === 'careers' ||
        topic.categorySlug === 'tools'
          ? 'Active Cluster'
          : 'Expansion Opportunity',
    };
  });
}

