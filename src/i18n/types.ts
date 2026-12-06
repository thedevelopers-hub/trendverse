import { CategorySlug, PolicyPageId, ToolId } from '../types/editorial';

export type LanguageCode = 'en' | 'hi' | 'mr';

export const SUPPORTED_LANGUAGES: readonly LanguageCode[] = ['en', 'hi', 'mr'] as const;

export interface LanguageMetadata {
  code: LanguageCode;
  nativeLabel: string;
  englishName: string;
  htmlLang: 'en' | 'hi' | 'mr';
  ogLocale: 'en_US' | 'hi_IN' | 'mr_IN';
  inLanguage: 'en' | 'hi' | 'mr';
  bcp47: 'en-US' | 'hi-IN' | 'mr-IN';
}

export const LANGUAGE_META: Record<LanguageCode, LanguageMetadata> = {
  en: {
    code: 'en',
    nativeLabel: 'English',
    englishName: 'English',
    htmlLang: 'en',
    ogLocale: 'en_US',
    inLanguage: 'en',
    bcp47: 'en-US',
  },
  hi: {
    code: 'hi',
    nativeLabel: 'हिन्दी',
    englishName: 'Hindi',
    htmlLang: 'hi',
    ogLocale: 'hi_IN',
    inLanguage: 'hi',
    bcp47: 'hi-IN',
  },
  mr: {
    code: 'mr',
    nativeLabel: 'मराठी',
    englishName: 'Marathi',
    htmlLang: 'mr',
    ogLocale: 'mr_IN',
    inLanguage: 'mr',
    bcp47: 'mr-IN',
  },
};

export interface UiDictionary {
  common: {
    brandName: string;
    tagline: string;
    home: string;
    newsroom: string;
    loading: string;
    loadingSection: string;
    retry: string;
    refresh: string;
    refreshing: string;
    readStory: string;
    readExplainer: string;
    openTool: string;
    close: string;
    search: string;
    clear: string;
    all: string;
    backToHome: string;
    published: string;
    updated: string;
    minRead: string;
    sourceLabel: string;
    originalPublisher: string;
    advertisement: string;
    adSlotNote: string;
    humanReviewedBadge: string;
    verificationFlagBadge: string;
    draftBadge: string;
  };
  header: {
    skipToContent: string;
    navNewsroom: string;
    navBriefing: string;
    navTrendBattle: string;
    navWhatsNew: string;
    navCareers: string;
    navTools: string;
    searchButton: string;
    languageLabel: string;
    openMenu: string;
    closeMenu: string;
  };
  footer: {
    descriptionIntro: string;
    founderPrefix: string;
    publisherLabel: string;
    editorialDeskLabel: string;
    sectionsHeading: string;
    careersToolsHeading: string;
    institutionalHeading: string;
    liveNewsCenter: string;
    aiCenter: string;
    careersPortal: string;
    internships: string;
    scholarships: string;
    govPortals: string;
    careerTools: string;
    briefingAndBattle: string;
    freeOnlineTools: string;
    privacySettings: string;
    editionLabel: string;
    sitemapLabel: string;
    copyrightSuffix: string;
  };
  consent: {
    title: string;
    description: string;
    privacyPolicyLink: string;
    closeLabel: string;
    essentialTitle: string;
    essentialDesc: string;
    alwaysOn: string;
    analyticsTitle: string;
    analyticsDesc: string;
    adsTitle: string;
    adsDesc: string;
    acceptAll: string;
    essentialOnly: string;
    manage: string;
    savePreferences: string;
  };
  clock: {
    ariaLabel: string;
    local: string;
    utc: string;
  };
  ticker: {
    breaking: string;
    latest: string;
    syncing: string;
    standby: string;
    retry: string;
    refreshAria: string;
    prev: string;
    next: string;
  };
  home: {
    editionKicker: string;
    heroLeadFallback: string;
    readFeaturedStory: string;
    openNewsCenter: string;
    openBriefing: string;
    editorsPicksHeading: string;
    mostReadHeading: string;
    featuredDeskLabel: string;
    deskSectionsHeading: string;
    deskSectionsSubtitle: string;
    viewFullWire: string;
    latestWorldNews: string;
    indiaNews: string;
    techAndAi: string;
    businessAndMarkets: string;
    scienceAndSpace: string;
    editorialDesksHeading: string;
    editorialDesksSubtitle: string;
    toolsHeading: string;
    toolsSubtitle: string;
    exploreAllTools: string;
  };
  newsCenter: {
    kicker: string;
    title: string;
    subtitle: string;
    lastRefresh: string;
    notRefreshed: string;
    duplicatesFiltered: string;
    autoRefreshLabel: string;
    offOption: string;
    everyMinutes: string;
    sourcesBtn: string;
    refreshBtn: string;
    loadingMsg: string;
    emptyMsg: string;
    verifiedSourcesHeading: string;
    originalHeadlineNote: string;
    mapKicker: string;
    mapTitle: string;
    mapSubtitle: string;
    mapRegionStories: string;
    mapNoStories: string;
    radarKicker: string;
    radarTitle: string;
    radarSubtitle: string;
    radarUpdated: string;
    radarAwaiting: string;
    radarRefresh: string;
    radarEmpty: string;
  };
  briefing: {
    kicker: string;
    title: string;
    subtitle: string;
    countryLabel: string;
    categoryLabel: string;
    countLabel: string;
    storiesUnit: string;
    generateBtn: string;
    generatingBtn: string;
    aiReadyBadge: string;
    aiSummaryNote: string;
    fallbackBadge: string;
    translatedSummaryNotice: string;
    listenTitle: string;
    voiceLabel: string;
    speedLabel: string;
    playBtn: string;
    pauseBtn: string;
    resumeBtn: string;
    stopBtn: string;
    speechUnsupported: string;
    historyTitle: string;
    clearHistoryBtn: string;
    saveToDraftsBtn: string;
    savedDraftBtn: string;
    emptyPrompt: string;
  };
  aiCenter: {
    kicker: string;
    title: string;
    subtitle: string;
    tabNews: string;
    tabTools: string;
    tabModels: string;
    tabLearning: string;
    emptyNews: string;
    visitOfficial: string;
    documentation: string;
    pricing: string;
    verifiedPrefix: string;
    providerCol: string;
    modelCol: string;
    capabilitiesCol: string;
    linksCol: string;
  };
  trendBattle: {
    kicker: string;
    title: string;
    subtitle: string;
    topicALabel: string;
    topicBLabel: string;
    regionLabel: string;
    rangeLabel: string;
    compareBtn: string;
    comparingBtn: string;
    shareBtn: string;
    copiedShare: string;
    presetsLabel: string;
    inputError: string;
    averageScore: string;
    peakScore: string;
    methodologyHeading: string;
  };
  whatsNew: {
    kicker: string;
    title: string;
    subtitle: string;
    tabNew: string;
    tabUnread: string;
    tabSaved: string;
    tabHistory: string;
    markCheckpointBtn: string;
    clearHistoryBtn: string;
    privacyNote: string;
    saveBtn: string;
    savedBtn: string;
    emptyTab: string;
  };
  article: {
    authorBy: string;
    reviewedByPrefix: string;
    lastReviewedPrefix: string;
    revisionNoteLabel: string;
    whatHappenedLabel: string;
    whyItMattersLabel: string;
    whatToUnderstandLabel: string;
    copyLinkBtn: string;
    copiedBtn: string;
    contextualLinksHeading: string;
    faqHeading: string;
    sourcesHeading: string;
    relatedHeading: string;
    exploreDesksHeading: string;
    liveNewsCenterLink: string;
    authorCardLabel: string;
  };
  category: {
    showingPrefix: string;
    articleSingular: string;
    articlePlural: string;
    inLabel: string;
    filterPlaceholder: string;
    emptyMsg: string;
    crossDeskHeading: string;
  };
  tools: {
    kicker: string;
    title: string;
    subtitle: string;
    guideHeading: string;
    relatedReadingHeading: string;
    browserLocalBadge: string;
    items: Record<ToolId, { name: string; description: string }>;
    guides: Record<ToolId, { heading: string; overview: string; points: string[] }>;
    hubFaqs: Array<{ question: string; answer: string }>;
    faqs: Record<ToolId, Array<{ question: string; answer: string }>>;
    wordCounter: {
      inputLabel: string;
      placeholder: string;
      clearBtn: string;
      sampleBtn: string;
      words: string;
      characters: string;
      sentences: string;
      paragraphs: string;
      readingTime: string;
      minutesUnit: string;
      topTerms: string;
    };
    percentageCalc: {
      mode1Title: string;
      mode2Title: string;
      mode3Title: string;
      resultLabel: string;
      invalidNote: string;
    };
    ageCalc: {
      dobLabel: string;
      targetLabel: string;
      years: string;
      months: string;
      days: string;
      totalDays: string;
      nextBirthday: string;
    };
    unitConverter: {
      categoryLabel: string;
      valueLabel: string;
      fromLabel: string;
      toLabel: string;
      resultLabel: string;
      categories: Record<'length' | 'mass' | 'temperature' | 'data' | 'speed', string>;
    };
    textCase: {
      inputLabel: string;
      placeholder: string;
      copyBtn: string;
      copiedBtn: string;
    };
    charCounter: {
      inputLabel: string;
      placeholder: string;
      totalChars: string;
      noSpaces: string;
      bytesUtf8: string;
      lines: string;
      seoTitleStatus: string;
      seoMetaStatus: string;
    };
  };
  careers: {
    portalTitle: string;
    portalBadge: string;
    portalSubtitle: string;
    highlightKicker: string;
    highlightHeading: string;
    highlightSubtitle: string;
    highlightOpenBtn: string;
    highlightTracks: {
      jobs: { title: string; subtitle: string };
      fresher: { title: string; subtitle: string };
      remote: { title: string; subtitle: string };
      scholarships: { title: string; subtitle: string };
      government: { title: string; subtitle: string };
      tools: { title: string; subtitle: string };
    };
    tabs: {
      overview: string;
      jobs: string;
      internships: string;
      remote: string;
      fresher: string;
      scholarships: string;
      government: string;
      tools: string;
    };
    tabSeo: Record<
      'overview' | 'jobs' | 'internships' | 'remote' | 'fresher' | 'scholarships' | 'government' | 'tools',
      { heading: string; title: string; description: string }
    >;
    searchPlaceholder: string;
    countryFilterLabel: string;
    modeFilterLabel: string;
    experienceFilterLabel: string;
    refreshBtn: string;
    openApplyLink: string;
    saveOpportunity: string;
    savedOpportunity: string;
    noResults: string;
    externalNotice: string;
  };
  policy: {
    lastUpdatedPrefix: string;
    directChannelsHeading: string;
    emailCardTitle: string;
    emailCardDesc: string;
    whatsappCardTitle: string;
    whatsappCardDesc: string;
    consentSectionTitle: string;
    consentSectionDesc: string;
    openConsentBtn: string;
    founderCardLabel: string;
    founderRoleTitle: string;
    workflowHeading: string;
    contactFormTitle: string;
    contactFormSubtitle: string;
    contactReadyTitle: string;
    contactReadySubtitle: string;
    sendEmailBtn: string;
    sendWhatsappBtn: string;
    editMessageBtn: string;
    fullNameLabel: string;
    emailLabel: string;
    categoryLabel: string;
    messageLabel: string;
    submitBtn: string;
    validationError: string;
    sidebarHeading: string;
    contactTopics: string[];
  };
  searchModal: {
    title: string;
    placeholder: string;
    closeBtn: string;
    scopes: {
      all: string;
      news: string;
      articles: string;
      trends: string;
      aiTools: string;
      utilities: string;
    };
    dateFilters: {
      any: string;
      h24: string;
      d7: string;
    };
    recentHeading: string;
    emptyMsg: string;
  };
  notFound: {
    badge: string;
    title: string;
    description: string;
    returnHomeBtn: string;
    newsCenterBtn: string;
    aboutBtn: string;
  };
  categories: Record<
    CategorySlug,
    {
      name: string;
      shortDescription: string;
      seoDescription: string;
    }
  >;
  policyMeta: Record<
    PolicyPageId,
    {
      title: string;
      seoTitle: string;
      seoDescription: string;
      subtitle: string;
      lastUpdated: string;
    }
  >;
  seoRoutes: {
    homeTitle: string;
    homeDescription: string;
    newsCenterTitle: string;
    newsCenterDescription: string;
    briefingTitle: string;
    briefingDescription: string;
    aiCenterTitle: string;
    aiCenterDescription: string;
    trendBattleTitle: string;
    trendBattleDescription: string;
    whatsNewTitle: string;
    whatsNewDescription: string;
    bloggerHubTitle: string;
    bloggerHubDescription: string;
    toolsHubTitle: string;
    toolsHubDescription: string;
    toolTitles: Record<ToolId, string>;
    toolDescriptions: Record<ToolId, string>;
    notFoundTitle: string;
    notFoundDescription: string;
  };
}
