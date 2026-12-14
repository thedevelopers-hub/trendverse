import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellRing,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  ExternalLink,
  FileCheck2,
  Link2,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AppRoute, Article, CategorySlug } from '../types/editorial';
import { EVERGREEN_ARTICLES, getArticleBySlug } from '../data/articles';
import {
  getLocalizedArticle,
  getLocalizedAuthorProfile,
  getLocalizedCategories,
} from '../data/localizedContent';
import { routeToUrl } from '../utils/routes';
import { applySeoForArticle } from '../utils/seo';
import {
  trackArticleEngagement,
  trackArticleView,
  trackCategoryClick,
  trackCtaClick,
  trackLanguageSelect,
  trackOutboundSourceClick,
  trackReaderInteraction,
  trackRelatedArticleClick,
} from '../utils/thirdPartyScripts';
import {
  DEFAULT_READER_PREFS,
  DEFAULT_READING_GOAL,
  ReaderPreferences,
  VisitorActivityState,
} from '../utils/visitorActivity';
import {
  getPersonalizedRecommendations,
  getPreviousAndNextArticles,
} from '../utils/readerRecommendations';
import { EditorialVisual } from './EditorialVisual';
import { AdSlot } from './AdSlot';
import { LANGUAGE_META, LanguageCode, pickLang, SUPPORTED_LANGUAGES, useI18n } from '../i18n/index';

interface ArticlePageProps {
  article: Article;
  allArticles: Article[];
  visitorState?: VisitorActivityState;
  isSaved?: boolean;
  onMarkRead?: (item: {
    id: string;
    title: string;
    category: string;
    publisher: string;
    url: string;
    isInternalSlug?: string;
  }) => void;
  onUpdateProgress?: (slug: string, category: CategorySlug, scrollPct: number) => void;
  onToggleFollowCategory?: (category: CategorySlug) => void;
  onUpdateReaderPrefs?: (patch: Partial<ReaderPreferences>) => void;
  onToggleSave?: (article: Article) => void;
  onNavigate: (route: AppRoute) => void;
}

export const ArticlePage: React.FC<ArticlePageProps> = ({
  article: inputArticle,
  allArticles,
  visitorState,
  isSaved = false,
  onMarkRead,
  onUpdateProgress,
  onToggleFollowCategory,
  onUpdateReaderPrefs,
  onToggleSave,
  onNavigate,
}) => {
  const { lang, t, onSwitchLanguage } = useI18n();
  const localizedCategories = getLocalizedCategories(lang);

  const article = useMemo(() => {
    const resolved =
      inputArticle.sections.length === 0 && !inputArticle.isLiveBloggerPost
        ? getArticleBySlug(inputArticle.slug, EVERGREEN_ARTICLES) || inputArticle
        : inputArticle;
    return getLocalizedArticle(resolved, lang);
  }, [inputArticle, lang]);

  useEffect(() => {
    applySeoForArticle(article, lang);
    trackArticleView({
      slug: article.slug,
      category: article.category,
      lang,
      title: article.title,
    });
  }, [article, lang]);

  const [readProgress, setReadProgress] = useState(0);
  const [resumeBannerPct, setResumeBannerPct] = useState<number | null>(null);
  const recordedSlugRef = useRef<string>('');
  const lastCommittedPctRef = useRef<number>(0);

  // Sync article visit into local visitorState readingHistory cleanly once per slug load
  useEffect(() => {
    if (!onMarkRead) return;
    const visitKey = `${lang}:${article.slug}`;
    if (recordedSlugRef.current === visitKey) return;
    recordedSlugRef.current = visitKey;
    onMarkRead({
      id: article.id,
      title: article.title,
      category: article.categoryName,
      publisher: article.authorName,
      url: routeToUrl({ view: 'article', slug: article.slug }, lang),
      isInternalSlug: article.slug,
    });
  }, [article.id, article.slug, article.title, article.categoryName, article.authorName, lang, onMarkRead]);

  // Capture initial partially-read bookmark when opening an article so reader can jump right back
  useEffect(() => {
    const savedPct = visitorState?.articleProgress?.[article.slug]?.scrollPct ?? 0;
    lastCommittedPctRef.current = savedPct;
    if (savedPct >= 12 && savedPct < 95) {
      setResumeBannerPct(savedPct);
    } else {
      setResumeBannerPct(null);
    }
    // Only evaluate when slug changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article.slug]);

  useEffect(() => {
    setReadProgress(0);
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    let settled = false;
    const fire = (trigger: 'scroll_60' | 'read_15s') => {
      if (settled) return;
      settled = true;
      trackArticleEngagement({
        slug: article.slug,
        category: article.category,
        lang,
        trigger,
      });
    };
    const timer = window.setTimeout(() => fire('read_15s'), 15000);
    let latestPct = 0;

    const commitProgress = (pct: number) => {
      if (!onUpdateProgress || pct < 5) return;
      if (pct >= lastCommittedPctRef.current + 5 || (pct >= 95 && lastCommittedPctRef.current < 95)) {
        lastCommittedPctRef.current = pct;
        onUpdateProgress(article.slug, article.category, pct);
      }
    };

    const progressTimer = window.setInterval(() => {
      commitProgress(latestPct);
    }, 2000);

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        const ratio = Math.min(1, Math.max(0, window.scrollY / docHeight));
        const pct = Math.round(ratio * 100);
        latestPct = pct;
        setReadProgress(pct);
        if (ratio >= 0.6) {
          fire('scroll_60');
        }
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      commitProgress(latestPct);
      window.clearInterval(progressTimer);
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [article.slug, article.category, lang, onUpdateProgress]);

  const [copied, setCopied] = useState(false);
  const authorProfile = getLocalizedAuthorProfile(article.authorId, lang);

  const prefs: ReaderPreferences = visitorState?.readerPrefs ?? DEFAULT_READER_PREFS;
  const isTopicFollowed = Boolean(visitorState?.followedCategories?.includes(article.category));

  const recommendedEntries = useMemo(() => {
    if (visitorState) {
      return getPersonalizedRecommendations({
        articles: allArticles,
        visitorState,
        lang,
        currentArticle: article,
        limit: 3,
      });
    }
    const fallbackState: VisitorActivityState = {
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
    return getPersonalizedRecommendations({
      articles: allArticles,
      visitorState: fallbackState,
      lang,
      currentArticle: article,
      limit: 3,
    });
  }, [allArticles, visitorState, lang, article]);

  const { previous: previousArticle, next: nextArticle } = useMemo(
    () =>
      getPreviousAndNextArticles({
        currentSlug: article.slug,
        articles: allArticles,
        lang,
      }),
    [article.slug, allArticles, lang]
  );

  const handleResumeScroll = () => {
    if (!resumeBannerPct || typeof window === 'undefined' || typeof document === 'undefined') return;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight > 0) {
      window.scrollTo({
        top: Math.round((docHeight * resumeBannerPct) / 100),
        behavior: 'smooth',
      });
      trackReaderInteraction({
        action: 'resume_reading',
        contentCategory: article.category,
        contentId: article.slug,
        lang,
        location: 'article_resume_banner',
      });
    }
    setResumeBannerPct(null);
  };

  const handleCopyLink = async () => {
    trackCtaClick({
      ctaName: 'copy_article_link',
      ctaLocation: 'article_header',
      destination: routeToUrl({ view: 'article', slug: article.slug }, lang),
    });
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSpaNav = (e: React.MouseEvent, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  const rawShareUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://globaletrends.vercel.app${routeToUrl({ view: 'article', slug: article.slug }, lang)}`;
  const shareUrl = encodeURIComponent(rawShareUrl);
  const shareTitle = encodeURIComponent(article.title);
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    trackCtaClick({
      ctaName: 'native_share_article',
      ctaLocation: 'article_header',
      destination: routeToUrl({ view: 'article', slug: article.slug }, lang),
    });
    try {
      await navigator.share({
        title: article.title,
        text: article.summary,
        url: rawShareUrl,
      });
    } catch {
      // Ignore user cancellation (AbortError) or unsupported state silently
    }
  };

  const statusLabel =
    article.editorialStatus === 'needs-editorial-verification'
      ? t.common.verificationFlagBadge
      : article.editorialStatus === 'draft-pending-review'
      ? t.common.draftBadge
      : t.common.humanReviewedBadge;

  return (
    <article className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 lg:py-14">
      {/* Subtle Zero-CLS Reading Progress Indicator */}
      <div
        role="progressbar"
        aria-label={pickLang(lang, 'Reading progress', 'पठन प्रगति', 'वाचन प्रगती')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={readProgress}
        className="fixed top-16 left-0 right-0 z-30 h-0.5 bg-slate-200/70 pointer-events-none"
      >
        <div
          className="h-full bg-blue-600 transition-[width] duration-150 ease-out"
          style={{ width: `${readProgress}%` }}
        />
      </div>
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <a
          href={routeToUrl({ view: 'home' }, lang)}
          onClick={(e) => handleSpaNav(e, { view: 'home' })}
          className="hover:text-blue-600 cursor-pointer"
        >
          {t.common.home}
        </a>
        <span aria-hidden="true">/</span>
        <a
          href={routeToUrl({ view: 'category', slug: article.category }, lang)}
          onClick={(e) => {
            trackCategoryClick({ categorySlug: article.category, location: 'article_breadcrumb', lang });
            handleSpaNav(e, { view: 'category', slug: article.category });
          }}
          className="hover:text-blue-600 cursor-pointer"
        >
          {article.categoryName}
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-slate-800 font-medium truncate max-w-xs sm:max-w-md">
          {article.title}
        </span>
      </nav>

      {/* Article Header */}
      <header className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mb-3">
          <a
            href={routeToUrl({ view: 'category', slug: article.category }, lang)}
            onClick={(e) => {
              trackCategoryClick({ categorySlug: article.category, location: 'article_badge', lang });
              handleSpaNav(e, { view: 'category', slug: article.category });
            }}
            className="font-semibold text-blue-600 hover:underline cursor-pointer"
          >
            {article.categoryName}
          </a>
          <span aria-hidden="true">·</span>
          <span>
            {article.readTimeMinutes} {t.common.minRead}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.common.published} <time dateTime={article.publishedAt}>{article.publishedAt}</time>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.common.updated} <time dateTime={article.updatedAt}>{article.updatedAt}</time>
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.14] text-slate-900">
          {article.title}
        </h1>

        <p className="mt-4 text-lg leading-relaxed text-slate-600">{article.subtitle}</p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-slate-200 py-4">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0b1324] font-display text-sm font-bold text-white"
            >
              {authorProfile.type === 'Person' ? 'V' : 'TV'}
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">{article.authorName}</div>
              <div className="text-xs text-slate-500">
                {article.authorRole}
                {article.reviewedBy ? ` · ${t.article.reviewedByPrefix} ${article.reviewedBy}` : ''}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-blue-700">
                <span className="inline-flex items-center gap-1">
                  <FileCheck2 className="h-3 w-3" aria-hidden="true" />
                  <span>{statusLabel}</span>
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-slate-600">
                  {article.editorialOrigin === 'localized-adaptation'
                    ? pickLang(
                        lang,
                        'Localized Editorial Adaptation (Sources Retained)',
                        'हिन्दी संपादकीय रूपांतरण (मूल स्रोत सुरक्षित)',
                        'मराठी संपादकीय रूपांतरण (मूळ स्रोत सुरक्षित)'
                      )
                    : pickLang(
                        lang,
                        'Original TRENDVERSE Explainer',
                        'TRENDVERSE मूल विश्लेषक लेख',
                        'TRENDVERSE मूळ सखोल लेख'
                      )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onToggleFollowCategory && (
              <button
                type="button"
                aria-pressed={isTopicFollowed}
                onClick={() => onToggleFollowCategory(article.category)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isTopicFollowed
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isTopicFollowed ? (
                  <>
                    <BellRing className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                    <span>
                      {pickLang(
                        lang,
                        `Following ${article.categoryName}`,
                        `${article.categoryName} अनुसरण में`,
                        `${article.categoryName} फॉलो केले`
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {pickLang(
                        lang,
                        `Follow ${article.categoryName}`,
                        `${article.categoryName} फ़ॉलो करें`,
                        `${article.categoryName} फॉलो करा`
                      )}
                    </span>
                  </>
                )}
              </button>
            )}

            {onToggleSave && (
              <button
                type="button"
                aria-pressed={isSaved}
                onClick={() => onToggleSave(article)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isSaved
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                    <span>{pickLang(lang, 'Saved', 'सहेजा गया', 'जतन केले')}</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{pickLang(lang, 'Save', 'सहेजें', 'जतन करा')}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                  <span>{t.article.copiedBtn}</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.article.copyLinkBtn}</span>
                </>
              )}
            </button>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{pickLang(lang, 'Share', 'साझा करें', 'शेअर करा')}</span>
              </button>
            )}

            <a
              href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareTitle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{pickLang(lang, 'Share on X', 'X पर साझा करें', 'X वर शेअर करा')}</span>
            </a>

            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span>LinkedIn</span>
            </a>
          </div>
        </div>

        {/* Multilingual Edition Quick Bar & Non-Intrusive Continue Reading Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-700">
              {pickLang(lang, 'Editions:', 'भाषा संस्करण:', 'भाषा आवृत्ती:')}
            </span>
            {SUPPORTED_LANGUAGES.map((code: LanguageCode) => {
              const active = code === lang;
              const altHref = routeToUrl({ view: 'article', slug: article.slug }, code);
              return (
                <a
                  key={code}
                  href={altHref}
                  hrefLang={LANGUAGE_META[code].htmlLang}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    if (code !== lang) {
                      trackLanguageSelect({
                        nextLang: code,
                        previousLang: lang,
                        location: 'article_edition_bar',
                      });
                      onSwitchLanguage(code);
                    }
                  }}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#0b1324] text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-blue-500 hover:text-blue-700'
                  }`}
                >
                  {LANGUAGE_META[code].nativeLabel}
                </a>
              );
            })}
          </div>

          <a
            href={routeToUrl({ view: 'whats-new' }, lang)}
            onClick={(e) => handleSpaNav(e, { view: 'whats-new' })}
            className="inline-flex items-center gap-1.5 font-medium text-blue-700 hover:underline cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {pickLang(
                lang,
                'Saved & Reading History',
                'सहेजे गए व पठन इतिहास',
                'जतन केलेले व वाचन इतिहास'
              )}
            </span>
          </a>
        </div>

        {resumeBannerPct !== null && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-slate-800">
            <span className="font-medium">
              {pickLang(
                lang,
                `Continue reading from ${resumeBannerPct}% where you left off.`,
                `जहाँ आपने छोड़ा था वहीं से (${resumeBannerPct}%) पढ़ना जारी रखें।`,
                `तुम्ही जिथे थांबला होता तिथून (${resumeBannerPct}%) वाचन सुरू ठेवा.`
              )}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResumeScroll}
                className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                {pickLang(lang, 'Resume', 'आगे पढ़ें', 'पुढे वाचा')}
              </button>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setResumeBannerPct(null)}
                className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Featured Visual */}
      <figure className="mt-8 mb-10">
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <EditorialVisual
            motif={article.visualMotif}
            imageUrl={article.imageUrl}
            featuredImage={article.featuredImage}
            alt={article.imageAlt}
            sizes="(max-width: 768px) 100vw, 1152px"
            aspectClass="aspect-[16/9]"
            priority
          />
        </div>
        <figcaption className="mt-2.5 text-xs italic text-slate-500">
          {article.imageCaption}
        </figcaption>
      </figure>

      {/* Editorial Brief: What Happened / Why It Matters / What Readers Should Understand */}
      {article.editorialContext && (
        <section
          aria-label={t.article.whatHappenedLabel}
          className="mb-10 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1.5">
                {t.article.whatHappenedLabel}
              </h2>
              <p className="text-sm leading-relaxed text-slate-700">
                {article.editorialContext.whatHappened}
              </p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1.5">
                {t.article.whyItMattersLabel}
              </h2>
              <p className="text-sm leading-relaxed text-slate-700">
                {article.editorialContext.whyItMatters}
              </p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1.5">
                {t.article.whatToUnderstandLabel}
              </h2>
              <p className="text-sm leading-relaxed text-slate-700">
                {article.editorialContext.whatReadersShouldUnderstand}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Two-Column Reading Canvas: Sticky TOC + Article Prose */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <aside className="lg:col-span-4 order-1 lg:order-2 space-y-6">
          {article.sections.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 lg:sticky lg:top-24">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                {pickLang(lang, 'Table of Contents', 'विषय सूची', 'अनुक्रमणिका')}
              </h2>
              <nav aria-label={pickLang(lang, 'Article sections', 'लेख अनुभाग', 'लेख विभाग')}>
                <ol className="space-y-2.5 text-sm">
                  {article.sections.map((sec, idx) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        className="flex items-start gap-2.5 text-slate-700 hover:text-blue-600 transition-colors"
                      >
                        <span className="font-mono-tabular text-xs text-slate-400 mt-0.5">
                          0{idx + 1}
                        </span>
                        <span>{sec.heading}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>

              <div className="mt-6 pt-5 border-t border-slate-200">
                <AdSlot variant="rectangle" slotName="article-sidebar" />
              </div>
            </div>
          )}
        </aside>

        <div className="lg:col-span-8 order-2 lg:order-1">
          {/* Reader Comfort Preferences Toolbar */}
          {onUpdateReaderPrefs && (
            <div
              role="region"
              aria-label={pickLang(lang, 'Reader preferences', 'पठन प्राथमिकताएँ', 'वाचन पसंती')}
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700"
            >
              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                <span>
                  {pickLang(lang, 'Reading Comfort', 'पठन सुविधा', 'वाचन सोय')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
                  {(
                    [
                      { id: 'standard', label: pickLang(lang, 'Standard', 'मानक', 'प्रमाणित') },
                      { id: 'comfortable', label: pickLang(lang, 'Medium', 'मध्यम', 'मध्यम') },
                      { id: 'large', label: pickLang(lang, 'Large', 'बड़ा', 'मोठे') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={prefs.fontScale === opt.id}
                      onClick={() => onUpdateReaderPrefs({ fontScale: opt.id })}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                        prefs.fontScale === opt.id
                          ? 'bg-[#0b1324] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
                  {(
                    [
                      { id: 'crisp', label: pickLang(lang, 'Crisp', 'श्वेत', 'शुभ्र') },
                      { id: 'warm-paper', label: pickLang(lang, 'Paper', 'पेपर', 'कागदी') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={prefs.surface === opt.id}
                      onClick={() => onUpdateReaderPrefs({ surface: opt.id })}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                        prefs.surface === opt.id
                          ? 'bg-[#0b1324] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  aria-pressed={prefs.lineSpacing === 'relaxed'}
                  onClick={() =>
                    onUpdateReaderPrefs({
                      lineSpacing: prefs.lineSpacing === 'relaxed' ? 'balanced' : 'relaxed',
                    })
                  }
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                    prefs.lineSpacing === 'relaxed'
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {pickLang(lang, 'Relaxed Spacing', 'खुला अंतराल', 'सुटसुटीत अंतर')}
                </button>
              </div>
            </div>
          )}

          <div
            className={`max-w-prose space-y-8 text-slate-800 ${
              prefs.fontScale === 'large'
                ? 'text-lg sm:text-[19px]'
                : prefs.fontScale === 'comfortable'
                ? 'text-[17px] sm:text-[18px]'
                : 'text-base sm:text-[17px]'
            } ${prefs.lineSpacing === 'relaxed' ? 'leading-[1.95]' : 'leading-[1.8]'} ${
              prefs.surface === 'warm-paper'
                ? 'rounded-2xl border border-amber-200/70 bg-[#faf7ef] p-5 sm:p-8'
                : ''
            }`}
          >
            {article.isLiveBloggerPost && article.rawHtmlBody ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3 text-xs text-slate-700">
                  {pickLang(
                    lang,
                    'Loaded from connected Blogger feed.',
                    'कनेक्टेड ब्लॉगर फ़ीड से लोड किया गया।',
                    'जोडलेल्या ब्लॉगर फीडमधून लोड केले.'
                  )}
                  {article.externalUrl && (
                    <>
                      {' '}
                      <a
                        href={article.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-blue-600 underline"
                      >
                        {pickLang(
                          lang,
                          'View original Blogger post',
                          'मूल ब्लॉगर पोस्ट देखें',
                          'मूळ ब्लॉगर पोस्ट पहा'
                        )}
                      </a>
                    </>
                  )}
                </div>
                {article.sections[0]?.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            ) : (
              article.sections.map((section, secIdx) => (
                <section key={section.id} id={section.id} className="scroll-mt-24">
                  <h2 className="font-display text-2xl sm:text-[1.75rem] font-semibold text-slate-900 mb-4">
                    {section.heading}
                  </h2>

                  <div className="space-y-4">
                    {section.paragraphs.map((para, pIdx) => (
                      <p
                        key={pIdx}
                        className={
                          secIdx === 0 && pIdx === 0 && lang === 'en'
                            ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:leading-none first-letter:text-navy-900'
                            : ''
                        }
                      >
                        {para}
                      </p>
                    ))}
                  </div>

                  {section.subsections && section.subsections.length > 0 && (
                    <div className="mt-6 space-y-5">
                      {section.subsections.map((sub) => (
                        <div key={sub.heading} className="space-y-3">
                          <h3 className="font-display text-lg sm:text-xl font-semibold text-slate-900">
                            {sub.heading}
                          </h3>
                          {sub.paragraphs.map((subPara, spIdx) => (
                            <p key={spIdx}>{subPara}</p>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}

                  {section.pullQuote && (
                    <blockquote className="my-8 border-y border-slate-200 py-5 font-display text-xl sm:text-2xl italic leading-relaxed text-slate-900">
                      “{section.pullQuote}”
                    </blockquote>
                  )}

                  {secIdx === 0 && (
                    <div className="my-8">
                      <AdSlot variant="in-article" slotName="article-mid-content" />
                    </div>
                  )}
                </section>
              ))
            )}

            {/* Grounded Frequently Asked Questions */}
            {article.faqs && article.faqs.length > 0 && (
              <section
                aria-label={t.article.faqHeading}
                className="rounded-xl border border-slate-200 bg-slate-50 p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  {t.article.faqHeading}
                </h2>
                <div className="space-y-4">
                  {article.faqs.map((faq) => (
                    <div key={faq.question} className="border-t border-slate-200 pt-3 first:border-t-0 first:pt-0">
                      <h3 className="text-sm font-semibold text-slate-900">{faq.question}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-700">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Contextual Cluster Guides & Utilities */}
            {article.contextualLinks && article.contextualLinks.length > 0 && (
              <section
                aria-label={t.article.contextualLinksHeading}
                className="rounded-xl border border-blue-200/70 bg-blue-50/40 p-5"
              >
                <h2 className="font-display text-base font-semibold text-slate-900 mb-3">
                  {t.article.contextualLinksHeading}
                </h2>
                <ul className="space-y-2.5 text-sm">
                  {article.contextualLinks.map((item) => (
                    <li key={item.label} className="leading-snug">
                      <a
                        href={routeToUrl(item.route, lang)}
                        onClick={(e) => {
                          if (item.route.view === 'article') {
                            const targetSlug = item.route.slug;
                            const targetCat =
                              allArticles.find((a) => a.slug === targetSlug)?.category ||
                              article.category;
                            trackRelatedArticleClick({
                              targetSlug,
                              targetCategory: targetCat,
                              sourceSlug: article.slug,
                              sourceCategory: article.category,
                              lang,
                              location: 'article_contextual',
                            });
                          }
                          handleSpaNav(e, item.route);
                        }}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {item.label}
                      </a>
                      <p className="text-xs text-slate-600 mt-0.5">{item.description}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Topic Labels & Category Desk Links */}
            <div className="border-t border-slate-200 pt-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-slate-700">
                  {pickLang(lang, 'Topics:', 'विषय:', 'विषय:')}
                </span>
                {article.labels.map((label, idx) => {
                  const matchingCat = localizedCategories.find(
                    (c) =>
                      c.name.toLowerCase() === label.toLowerCase() ||
                      c.bloggerLabel.toLowerCase() === label.toLowerCase() ||
                      (idx === 0 && c.slug === article.category)
                  );
                  return (
                    <React.Fragment key={label}>
                      {matchingCat ? (
                        <a
                          href={routeToUrl({ view: 'category', slug: matchingCat.slug }, lang)}
                          onClick={(e) => {
                            trackCategoryClick({
                              categorySlug: matchingCat.slug,
                              location: 'article_topics',
                              lang,
                            });
                            handleSpaNav(e, { view: 'category', slug: matchingCat.slug });
                          }}
                          className="font-medium text-blue-700 hover:underline cursor-pointer"
                        >
                          {label}
                        </a>
                      ) : (
                        <span>{label}</span>
                      )}
                      {idx < article.labels.length - 1 && <span aria-hidden="true">·</span>}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Sources & References */}
            {article.sources.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                <h2 className="font-display text-lg font-semibold text-slate-900 mb-3">
                  {t.article.sourcesHeading}
                </h2>
                <ul className="space-y-2.5 text-sm">
                  {article.sources.map((src) => (
                    <li key={src.url} className="flex items-start justify-between gap-3">
                      <div>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackOutboundSourceClick({
                              publisher: src.publisher,
                              destinationUrl: src.url,
                              location: 'article_sources',
                              contentCategory: article.category,
                              lang,
                            })
                          }
                          className="font-medium text-blue-600 hover:underline"
                        >
                          {src.label}
                        </a>
                        <div className="text-xs text-slate-500">{src.publisher}</div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Author, Editorial Review & Corrections Notice */}
            <section
              aria-label={t.article.authorCardLabel}
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    {authorProfile.name}
                  </h2>
                  <p className="text-xs font-medium text-blue-700">{authorProfile.role}</p>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {statusLabel}
                  {article.lastReviewedAt ? ` · ${t.article.lastReviewedPrefix} ${article.lastReviewedAt}` : ''}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">{authorProfile.bio}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span>
                  <strong className="text-slate-800">
                    {pickLang(lang, 'Format:', 'प्रकाशन स्वरूप:', 'प्रकाशन स्वरूप:')}{' '}
                  </strong>
                  {article.editorialOrigin === 'localized-adaptation'
                    ? pickLang(
                        lang,
                        'Localized adaptation retaining primary English institutional citations',
                        'प्राथमिक संस्थागत स्रोतों सहित हिन्दी संपादकीय रूपांतरण',
                        'प्राथमिक संस्थात्मक संदर्भांसह मराठी संपादकीय रूपांतरण'
                      )
                    : pickLang(
                        lang,
                        'Original English TRENDVERSE explainer',
                        'TRENDVERSE मूल संपादकीय व्याख्या',
                        'TRENDVERSE मूळ संपादकीय विश्लेषण'
                      )}
                </span>
                {article.sourceVerifiedAt && (
                  <span>
                    <strong className="text-slate-800">
                      {pickLang(lang, 'Sources verified:', 'स्रोत सत्यापन:', 'स्रोत पडताळणी:')}{' '}
                    </strong>
                    <time dateTime={article.sourceVerifiedAt}>{article.sourceVerifiedAt}</time>
                  </span>
                )}
              </div>
              {article.correctionNote && (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                  <strong>{t.article.revisionNoteLabel}:</strong> {article.correctionNote}
                </p>
              )}
              {article.updateHistory && article.updateHistory.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-700 space-y-1.5">
                  <div className="font-semibold text-slate-800">
                    {pickLang(
                      lang,
                      'Editorial Changelog & Review Record',
                      'संपादकीय संशोधन एवं समीक्षा इतिहास',
                      'संपादकीय बदल व तपासणी नोंद'
                    )}
                  </div>
                  <ul className="space-y-1">
                    {article.updateHistory.map((entry) => (
                      <li key={`${entry.date}-${entry.summary.slice(0, 20)}`} className="leading-snug">
                        <time dateTime={entry.date} className="font-mono-tabular font-semibold text-slate-900">
                          {entry.date}
                        </time>
                        {lang === 'en' ? (
                          <span> — {entry.summary}</span>
                        ) : (
                          <span>
                            {' '}
                            —{' '}
                            {entry.date === article.updatedAt && article.correctionNote
                              ? article.correctionNote
                              : pickLang(
                                  lang,
                                  entry.summary,
                                  'मूल प्रकाशन व प्राथमिक स्रोत सत्यापन।',
                                  'मूळ प्रकाशन व प्राथमिक स्रोत पडताळणी.'
                                )}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                <a
                  href={routeToUrl({ view: 'policy', pageId: 'editorial-policy' }, lang)}
                  onClick={(e) => handleSpaNav(e, { view: 'policy', pageId: 'editorial-policy' })}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {t.policyMeta['editorial-policy'].title}
                </a>
                <a
                  href={routeToUrl({ view: 'policy', pageId: 'corrections-policy' }, lang)}
                  onClick={(e) => handleSpaNav(e, { view: 'policy', pageId: 'corrections-policy' })}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {t.policyMeta['corrections-policy'].title}
                </a>
                <a
                  href={routeToUrl({ view: 'policy', pageId: 'contact' }, lang)}
                  onClick={(e) => handleSpaNav(e, { view: 'policy', pageId: 'contact' })}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {pickLang(lang, 'Report an Error', 'त्रुटि की सूचना दें', 'चूक कळवा')}
                </a>
              </div>
            </section>

            {/* Previous & Next Article Linear Navigation */}
            {(previousArticle || nextArticle) && (
              <nav
                aria-label={pickLang(lang, 'Article sequence navigation', 'अगला व पिछला लेख', 'मागील व पुढील लेख')}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                {previousArticle ? (
                  <a
                    href={routeToUrl({ view: 'article', slug: previousArticle.slug }, lang)}
                    onClick={(e) => {
                      trackRelatedArticleClick({
                        targetSlug: previousArticle.slug,
                        targetCategory: previousArticle.category,
                        sourceSlug: article.slug,
                        sourceCategory: article.category,
                        lang,
                        location: 'article_related',
                      });
                      handleSpaNav(e, { view: 'article', slug: previousArticle.slug });
                    }}
                    className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{pickLang(lang, 'Previous Explainer', 'पिछला लेख', 'मागील लेख')}</span>
                    </div>
                    <div className="mt-1.5 text-sm font-semibold text-slate-900 group-hover:text-blue-600 line-clamp-2">
                      {previousArticle.title}
                    </div>
                  </a>
                ) : (
                  <div />
                )}

                {nextArticle && (
                  <a
                    href={routeToUrl({ view: 'article', slug: nextArticle.slug }, lang)}
                    onClick={(e) => {
                      trackRelatedArticleClick({
                        targetSlug: nextArticle.slug,
                        targetCategory: nextArticle.category,
                        sourceSlug: article.slug,
                        sourceCategory: article.category,
                        lang,
                        location: 'article_related',
                      });
                      handleSpaNav(e, { view: 'article', slug: nextArticle.slug });
                    }}
                    className="group rounded-xl border border-slate-200 bg-white p-4 text-left sm:text-right hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center sm:justify-end gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <span>{pickLang(lang, 'Next Explainer', 'अगला लेख', 'पुढील लेख')}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div className="mt-1.5 text-sm font-semibold text-slate-900 group-hover:text-blue-600 line-clamp-2">
                      {nextArticle.title}
                    </div>
                  </a>
                )}
              </nav>
            )}
          </div>
        </div>
      </div>

      {/* Personalized Related & Recommended Articles */}
      {recommendedEntries.length > 0 && (
        <section className="mt-16 border-t border-slate-200 pt-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                {t.article.relatedHeading}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {pickLang(
                  lang,
                  'Matched locally from shared editorial topics and your followed desks.',
                  'साझा विषयों और आपकी चयनित रुचियों के आधार पर स्थानीय सुझाव।',
                  'सामायिक विषय आणि तुमच्या फॉलो केलेल्या विभागांनुसार स्थानिक शिफारसी.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
              <a
                href={routeToUrl({ view: 'whats-new' }, lang)}
                onClick={(e) => handleSpaNav(e, { view: 'whats-new' })}
                className="text-slate-700 hover:text-blue-600 cursor-pointer"
              >
                {pickLang(lang, 'Reader Hub', 'पठन केंद्र', 'वाचन केंद्र')}
              </a>
              <a
                href={routeToUrl({ view: 'home' }, lang)}
                onClick={(e) => handleSpaNav(e, { view: 'home' })}
                className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t.common.backToHome}</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {recommendedEntries.map(({ article: rel, reasonText, progressPct }) => {
              const relUrl = routeToUrl({ view: 'article', slug: rel.slug }, lang);
              const relSaved = Boolean(
                visitorState?.savedItems.some(
                  (s) => s.id === rel.id || s.isInternalSlug === rel.slug
                )
              );
              return (
                <article
                  key={rel.id}
                  className="group rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                      <span>
                        <span className="font-semibold text-blue-600">{rel.categoryName}</span>{' '}
                        <span aria-hidden="true">·</span> {rel.readTimeMinutes} {t.common.minRead}
                      </span>
                      {progressPct >= 5 && progressPct < 95 && (
                        <span className="font-mono-tabular text-[11px] font-semibold text-blue-700">
                          {progressPct}%
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                      <a
                        href={relUrl}
                        onClick={(e) => {
                          trackRelatedArticleClick({
                            targetSlug: rel.slug,
                            targetCategory: rel.category,
                            sourceSlug: article.slug,
                            sourceCategory: article.category,
                            lang,
                            location: 'article_related',
                          });
                          handleSpaNav(e, { view: 'article', slug: rel.slug });
                        }}
                        className="text-left cursor-pointer"
                      >
                        {rel.title}
                      </a>
                    </h3>
                    <p className="mt-2 text-xs text-slate-600">{reasonText}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <a
                      href={relUrl}
                      onClick={(e) => {
                        trackRelatedArticleClick({
                          targetSlug: rel.slug,
                          targetCategory: rel.category,
                          sourceSlug: article.slug,
                          sourceCategory: article.category,
                          lang,
                          location: 'article_related',
                        });
                        handleSpaNav(e, { view: 'article', slug: rel.slug });
                      }}
                      aria-label={`${t.common.readExplainer}: ${rel.title}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer"
                    >
                      <span>
                        {progressPct >= 5 && progressPct < 95
                          ? pickLang(lang, 'Continue Reading', 'पढ़ना जारी रखें', 'वाचन सुरू ठेवा')
                          : t.common.readStory}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    {onToggleSave && (
                      <button
                        type="button"
                        aria-pressed={relSaved}
                        aria-label={`${relSaved ? t.whatsNew.savedBtn : t.whatsNew.saveBtn}: ${rel.title}`}
                        onClick={() => onToggleSave(rel)}
                        className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                          relSaved
                            ? 'bg-blue-50 text-blue-700'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {relSaved ? (
                          <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{relSaved ? t.whatsNew.savedBtn : t.whatsNew.saveBtn}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Editorial Desks Directory Bar */}
          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                {t.article.exploreDesksHeading}:
              </span>
              <div className="flex flex-wrap gap-2 text-xs font-medium">
                {localizedCategories.map((cat) => (
                  <a
                    key={cat.slug}
                    href={routeToUrl({ view: 'category', slug: cat.slug }, lang)}
                    onClick={(e) => {
                      trackCategoryClick({
                        categorySlug: cat.slug,
                        location: 'article_desks_bar',
                        lang,
                      });
                      handleSpaNav(e, { view: 'category', slug: cat.slug });
                    }}
                    className={`rounded-lg border px-3 py-1.5 transition-colors cursor-pointer ${
                      cat.slug === article.category
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-500 hover:text-blue-700'
                    }`}
                  >
                    {cat.name}
                  </a>
                ))}
                <a
                  href={routeToUrl({ view: 'news-center' }, lang)}
                  onClick={(e) => handleSpaNav(e, { view: 'news-center' })}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-700 hover:border-blue-500 hover:text-blue-700 cursor-pointer"
                >
                  {t.article.liveNewsCenterLink}
                </a>
              </div>
            </div>
          </div>
        </section>
      )}
    </article>
  );
};
