import React, { useMemo, useState } from 'react';
import { ArrowRight, Bell, BellRing, Bookmark, BookmarkCheck } from 'lucide-react';
import { AppRoute, Article, CategorySlug } from '../types/editorial';
import { routeToUrl } from '../utils/routes';
import { EditorialVisual } from './EditorialVisual';
import { AdSlot } from './AdSlot';
import { pickLang, useI18n } from '../i18n/index';
import { getLocalizedCategories, getLocalizedCategory } from '../data/localizedContent';
import { trackCategoryClick, trackRelatedArticleClick } from '../utils/thirdPartyScripts';
import { VisitorActivityState } from '../utils/visitorActivity';

interface CategoryPageProps {
  slug: CategorySlug;
  articles: Article[];
  visitorState?: VisitorActivityState;
  onToggleFollowCategory?: (slug: CategorySlug) => void;
  onToggleSave?: (article: Article) => void;
  onNavigate: (route: AppRoute) => void;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({
  slug,
  articles,
  visitorState,
  onToggleFollowCategory,
  onToggleSave,
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  const [filterText, setFilterText] = useState('');
  const categories = getLocalizedCategories(lang);
  const category = getLocalizedCategory(slug, lang) ?? categories[0];
  const isFollowed = Boolean(visitorState?.followedCategories?.includes(category.slug));

  const categoryArticles = useMemo(() => {
    const matching = articles.filter((a) => a.category === category.slug);
    const q = filterText.trim().toLowerCase();
    if (!q) return matching;
    return matching.filter(
      (a) => a.title.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q)
    );
  }, [articles, category.slug, filterText]);

  const handleSpaNav = (e: React.MouseEvent, route: AppRoute, resetFilter = false) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (resetFilter) setFilterText('');
    onNavigate(route);
  };

  return (
    <div>
      <section className="bg-[#0b1324] text-white border-b border-white/10 py-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-400 mb-4">
            <a
              href={routeToUrl({ view: 'home' }, lang)}
              onClick={(e) => handleSpaNav(e, { view: 'home' })}
              className="hover:text-white cursor-pointer"
            >
              {t.common.home}
            </a>{' '}
            / <span className="text-slate-200">{category.name}</span>
          </nav>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                {category.name}
              </h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-300">
                {category.seoDescription}
              </p>
            </div>
            {onToggleFollowCategory && (
              <button
                type="button"
                aria-pressed={isFollowed}
                onClick={() => onToggleFollowCategory(category.slug)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  isFollowed
                    ? 'border-blue-400 bg-blue-600 text-white hover:bg-blue-500'
                    : 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/20'
                }`}
              >
                {isFollowed ? (
                  <>
                    <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {pickLang(
                        lang,
                        'Following Topic',
                        'विषय अनुसरण में',
                        'विषय फॉलो केला'
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {pickLang(lang, 'Follow Topic', 'विषय फ़ॉलो करें', 'विषय फॉलो करा')}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <a
                key={cat.slug}
                href={routeToUrl({ view: 'category', slug: cat.slug }, lang)}
                onClick={(e) => {
                  trackCategoryClick({ categorySlug: cat.slug, location: 'category_chips', lang });
                  handleSpaNav(e, { view: 'category', slug: cat.slug }, true);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  cat.slug === category.slug
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
                }`}
              >
                {cat.name}
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600 tabular-nums">
            {t.category.showingPrefix} {categoryArticles.length}{' '}
            {categoryArticles.length === 1 ? t.category.articleSingular : t.category.articlePlural}{' '}
            {t.category.inLabel} {category.name}
          </p>
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={`${t.category.filterPlaceholder} (${category.name})`}
            aria-label={`${t.category.filterPlaceholder} ${category.name}`}
            className="w-full sm:w-64 rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        {categoryArticles.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600">{t.category.emptyMsg}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {categoryArticles.map((article) => {
              const articleUrl = routeToUrl({ view: 'article', slug: article.slug }, lang);
              const progressPct = visitorState?.articleProgress?.[article.slug]?.scrollPct ?? 0;
              const isSaved = Boolean(
                visitorState?.savedItems?.some(
                  (s) => s.id === article.id || s.isInternalSlug === article.slug
                )
              );
              return (
                <article
                  key={article.id}
                  className="group overflow-hidden rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <a
                      href={articleUrl}
                      onClick={(e) => handleSpaNav(e, { view: 'article', slug: article.slug })}
                      className="block w-full text-left cursor-pointer"
                    >
                      <EditorialVisual
                        motif={article.visualMotif}
                        imageUrl={article.imageUrl}
                        featuredImage={article.featuredImage}
                        alt={article.imageAlt}
                        sizes="(max-width: 768px) 100vw, 580px"
                        aspectClass="aspect-[16/9]"
                      />
                    </a>
                    <div className="p-6 pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                        <div className="flex items-center gap-2">
                          <time dateTime={article.publishedAt}>{article.publishedAt}</time>
                          <span aria-hidden="true">·</span>
                          <span>
                            {article.readTimeMinutes} {t.common.minRead}
                          </span>
                        </div>
                        {progressPct >= 5 && (
                          <span className="font-mono-tabular text-[11px] font-semibold text-blue-700">
                            {progressPct >= 95
                              ? pickLang(lang, 'Completed', 'पूर्ण', 'पूर्ण')
                              : `${progressPct}% ${pickLang(lang, 'read', 'पठित', 'वाचले')}`}
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                        <a
                          href={articleUrl}
                          onClick={(e) => handleSpaNav(e, { view: 'article', slug: article.slug })}
                          className="text-left cursor-pointer"
                        >
                          {article.title}
                        </a>
                      </h2>
                      <p className="mt-2.5 text-sm text-slate-600">{article.summary}</p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2 flex items-center justify-between gap-3">
                    <a
                      href={articleUrl}
                      onClick={(e) => handleSpaNav(e, { view: 'article', slug: article.slug })}
                      aria-label={`${t.common.readExplainer}: ${article.title}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 cursor-pointer"
                    >
                      <span>
                        {progressPct >= 10 && progressPct < 95
                          ? pickLang(lang, 'Continue Reading', 'पढ़ना जारी रखें', 'वाचन सुरू ठेवा')
                          : t.common.readExplainer}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>

                    {onToggleSave && (
                      <button
                        type="button"
                        aria-pressed={isSaved}
                        aria-label={`${isSaved ? t.whatsNew.savedBtn : t.whatsNew.saveBtn}: ${article.title}`}
                        onClick={() => onToggleSave(article)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          isSaved
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isSaved ? t.whatsNew.savedBtn : t.whatsNew.saveBtn}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {articles.filter((a) => a.category !== category.slug).length > 0 && categoryArticles.length < 3 && (
          <section className="mt-10 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
              {t.category.crossDeskHeading}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {articles
                .filter((a) => a.category !== category.slug)
                .slice(0, 3)
                .map((rel) => {
                  const relUrl = routeToUrl({ view: 'article', slug: rel.slug }, lang);
                  return (
                    <div key={rel.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <a
                        href={routeToUrl({ view: 'category', slug: rel.category }, lang)}
                        onClick={(e) => {
                          trackCategoryClick({
                            categorySlug: rel.category,
                            location: 'category_cross_desk',
                            lang,
                          });
                          handleSpaNav(e, { view: 'category', slug: rel.category }, true);
                        }}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        {rel.categoryName}
                      </a>
                      <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                        <a
                          href={relUrl}
                          onClick={(e) => {
                            trackRelatedArticleClick({
                              targetSlug: rel.slug,
                              targetCategory: rel.category,
                              sourceCategory: category.slug,
                              lang,
                              location: 'category_cross_desk',
                            });
                            handleSpaNav(e, { view: 'article', slug: rel.slug });
                          }}
                          className="hover:text-blue-600"
                        >
                          {rel.title}
                        </a>
                      </h3>
                    </div>
                  );
                })}
            </div>
          </section>
        )}

        <section className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-3">
            {pickLang(
              lang,
              'Related Platforms & Reference Hubs',
              'संबंधित प्लेटफ़ॉर्म और संदर्भ केंद्र',
              'संबंधित व्यासपीठे आणि संदर्भ केंद्रे'
            )}
          </h2>
          <div className="flex flex-wrap gap-3 text-xs font-medium">
            <a
              href={routeToUrl({ view: 'news-center' }, lang)}
              onClick={(e) => handleSpaNav(e, { view: 'news-center' })}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-slate-800 hover:border-blue-500 hover:text-blue-700"
            >
              {t.footer.liveNewsCenter}
            </a>
            <a
              href={routeToUrl({ view: 'ai-center' }, lang)}
              onClick={(e) => handleSpaNav(e, { view: 'ai-center' })}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-slate-800 hover:border-blue-500 hover:text-blue-700"
            >
              {t.footer.aiCenter}
            </a>
            <a
              href={routeToUrl({ view: 'tools', toolId: 'word-counter' }, lang)}
              onClick={(e) => handleSpaNav(e, { view: 'tools', toolId: 'word-counter' })}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-slate-800 hover:border-blue-500 hover:text-blue-700"
            >
              {t.footer.freeOnlineTools}
            </a>
            <a
              href={routeToUrl({ view: 'careers', tab: 'overview' }, lang)}
              onClick={(e) => handleSpaNav(e, { view: 'careers', tab: 'overview' })}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-slate-800 hover:border-blue-500 hover:text-blue-700"
            >
              {t.careers.portalTitle}
            </a>
          </div>
        </section>

        <div className="mt-10">
          <AdSlot variant="leaderboard" slotName={`category-${category.slug}`} />
        </div>
      </div>
    </div>
  );
};
