import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ExternalLink,
  FileCheck2,
  Link2,
  Share2,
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
  trackOutboundSourceClick,
} from '../utils/thirdPartyScripts';
import { EditorialVisual } from './EditorialVisual';
import { AdSlot } from './AdSlot';
import { pickLang, useI18n } from '../i18n/index';

const DESK_AFFINITY: Record<CategorySlug, CategorySlug[]> = {
  'technology-ai': ['entertainment', 'science-space', 'business-finance'],
  world: ['business-finance', 'technology-ai', 'science-space'],
  'business-finance': ['world', 'technology-ai', 'lifestyle'],
  'science-space': ['technology-ai', 'world', 'lifestyle'],
  entertainment: ['technology-ai', 'lifestyle', 'world'],
  lifestyle: ['technology-ai', 'science-space', 'business-finance'],
};

interface ArticlePageProps {
  article: Article;
  allArticles: Article[];
  isSaved?: boolean;
  onToggleSave?: (article: Article) => void;
  onNavigate: (route: AppRoute) => void;
}

export const ArticlePage: React.FC<ArticlePageProps> = ({
  article: inputArticle,
  allArticles,
  isSaved = false,
  onToggleSave,
  onNavigate,
}) => {
  const { lang, t } = useI18n();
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
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        const ratio = Math.min(1, Math.max(0, window.scrollY / docHeight));
        setReadProgress(Math.round(ratio * 100));
        if (ratio >= 0.6) {
          fire('scroll_60');
        }
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [article.slug, article.category, lang]);

  const [copied, setCopied] = useState(false);
  const authorProfile = getLocalizedAuthorProfile(article.authorId, lang);

  // Rank related articles by same category, specific shared labels, then cross-desk topical affinity
  const relatedArticles = useMemo(() => {
    const specificLabels = new Set(
      article.labels.map((l) => l.toLowerCase()).filter((l) => l !== 'open standards')
    );
    const allLabels = new Set(article.labels.map((l) => l.toLowerCase()));
    const affinityOrder = DESK_AFFINITY[article.category] || [];

    return allArticles
      .filter((candidate) => candidate.id !== article.id)
      .map((candidate) => {
        const localizedCandidate = getLocalizedArticle(candidate, lang);
        const sameCategory = localizedCandidate.category === article.category ? 6 : 0;
        const sharedSpecific = localizedCandidate.labels.filter((l) =>
          specificLabels.has(l.toLowerCase())
        ).length;
        const sharedAny = localizedCandidate.labels.filter((l) =>
          allLabels.has(l.toLowerCase())
        ).length;
        const affinityIdx = affinityOrder.indexOf(localizedCandidate.category);
        const affinityScore = affinityIdx >= 0 ? 3 - affinityIdx : 0;
        return {
          candidate: localizedCandidate,
          score: sameCategory + sharedSpecific * 3 + sharedAny + affinityScore,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((entry) => entry.candidate);
  }, [allArticles, article, lang]);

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
              <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-blue-700">
                <FileCheck2 className="h-3 w-3" aria-hidden="true" />
                <span>{statusLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
      </header>

      {/* Featured Visual */}
      <figure className="mt-8 mb-10">
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <EditorialVisual
            motif={article.visualMotif}
            imageUrl={article.imageUrl}
            alt={article.imageAlt}
            aspectClass="aspect-[16/8]"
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
          <div className="max-w-prose space-y-8 text-base sm:text-[17px] leading-[1.8] text-slate-800">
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
                        onClick={(e) => handleSpaNav(e, item.route)}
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
              {article.correctionNote && (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                  <strong>{t.article.revisionNoteLabel}:</strong> {article.correctionNote}
                </p>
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
          </div>
        </div>
      </div>

      {/* Genuinely Relevant Related Articles */}
      {relatedArticles.length > 0 && (
        <section className="mt-16 border-t border-slate-200 pt-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              {t.article.relatedHeading}
            </h2>
            <a
              href={routeToUrl({ view: 'home' }, lang)}
              onClick={(e) => handleSpaNav(e, { view: 'home' })}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.common.backToHome}</span>
            </a>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {relatedArticles.map((rel) => {
              const relUrl = routeToUrl({ view: 'article', slug: rel.slug }, lang);
              return (
                <article
                  key={rel.id}
                  className="group rounded-xl border border-slate-200 bg-white p-5 hover:border-slate-300 transition-colors"
                >
                  <div className="text-xs text-slate-500 mb-2">
                    <span className="font-semibold text-blue-600">{rel.categoryName}</span>{' '}
                    <span aria-hidden="true">·</span> {rel.publishedAt}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                    <a
                      href={relUrl}
                      onClick={(e) => handleSpaNav(e, { view: 'article', slug: rel.slug })}
                      className="text-left cursor-pointer"
                    >
                      {rel.title}
                    </a>
                  </h3>
                  <a
                    href={relUrl}
                    onClick={(e) => handleSpaNav(e, { view: 'article', slug: rel.slug })}
                    aria-label={`${t.common.readExplainer}: ${rel.title}`}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer"
                  >
                    <span>{t.common.readStory}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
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
