import type { LanguageCode } from '../i18n/types';
import type { ArticleLocalizationOverride } from './articlesHi';
import type { PolicyContent } from './workflowAndPolicies';
import type { Article, AuthorProfile, CategoryInfo, CategorySlug, EditorialWorkflowStep, PolicyPageId } from '../types/editorial';
import { EVERGREEN_ARTICLES, getArticleBySlug } from './articles';
import { EDITORIAL_CATEGORIES, getCategoryBySlug } from './categories';
import { AUTHOR_PROFILES, getAuthorProfile } from './authors';
import { EDITORIAL_WORKFLOW_STEPS, POLICY_PAGES } from './workflowAndPolicies';
import { AI_MODEL_COMPARISON, AI_TOOLS_DIRECTORY, AIModelComparisonRow, AIToolEntry } from './aiDirectory';
import { getLoadedDictionary } from '../i18n/index';
import { getServerDictionary } from '../i18n/serverRegistry';

export interface LocalizedAiToolItem extends AIToolEntry {
  displayCategory: string;
}

export interface LocaleContentBundle {
  articles: Record<string, ArticleLocalizationOverride>;
  policies: Record<PolicyPageId, PolicyContent>;
  workflow: EditorialWorkflowStep[];
  authors: Record<string, AuthorProfile>;
  aiToolSummaries: Record<string, { category: string; summary: string; lastVerified: string }>;
  aiModelSummaries: Record<string, { capabilities: string; lastVerified: string }>;
}

const localeBundleCache: Partial<Record<LanguageCode, LocaleContentBundle>> = {};

export function registerLocaleContentBundle(lang: LanguageCode, bundle: LocaleContentBundle): void {
  localeBundleCache[lang] = bundle;
}

export async function ensureLocaleContentLoaded(lang: LanguageCode): Promise<void> {
  if (lang === 'en' || localeBundleCache[lang]) return;

  if (lang === 'hi') {
    const [articlesMod, policiesMod] = await Promise.all([
      import('./articlesHi'),
      import('./policiesHi'),
    ]);
    localeBundleCache.hi = {
      articles: articlesMod.ARTICLES_HI,
      policies: policiesMod.POLICY_PAGES_HI,
      workflow: policiesMod.EDITORIAL_WORKFLOW_STEPS_HI,
      authors: policiesMod.AUTHOR_PROFILES_HI,
      aiToolSummaries: policiesMod.AI_TOOL_SUMMARIES_HI,
      aiModelSummaries: policiesMod.AI_MODEL_SUMMARIES_HI,
    };
  } else if (lang === 'mr') {
    const [articlesMod, policiesMod] = await Promise.all([
      import('./articlesMr'),
      import('./policiesMr'),
    ]);
    localeBundleCache.mr = {
      articles: articlesMod.ARTICLES_MR,
      policies: policiesMod.POLICY_PAGES_MR,
      workflow: policiesMod.EDITORIAL_WORKFLOW_STEPS_MR,
      authors: policiesMod.AUTHOR_PROFILES_MR,
      aiToolSummaries: policiesMod.AI_TOOL_SUMMARIES_MR,
      aiModelSummaries: policiesMod.AI_MODEL_SUMMARIES_MR,
    };
  }
}

function getDictForLang(lang: LanguageCode) {
  if (typeof window === 'undefined') {
    return getServerDictionary(lang);
  }
  return getLoadedDictionary(lang);
}

export function getLocalizedArticle(article: Article, lang: LanguageCode): Article {
  if (lang === 'en') return article;
  const override = localeBundleCache[lang]?.articles[article.slug];
  if (!override) return article;

  const contextualLinks = article.contextualLinks?.map((link, idx) => {
    const translated = override.contextualLinks?.[idx];
    return translated
      ? {
          ...link,
          label: translated.label,
          description: translated.description,
        }
      : link;
  });

  return {
    ...article,
    title: override.title,
    seoTitle: override.seoTitle,
    subtitle: override.subtitle,
    summary: override.summary,
    seoDescription: override.seoDescription,
    categoryName: override.categoryName,
    labels: override.labels,
    authorName: override.authorName,
    authorRole: override.authorRole,
    reviewedBy: override.reviewedBy,
    correctionNote: override.correctionNote,
    editorialOrigin: article.isLiveBloggerPost ? article.editorialOrigin : 'localized-adaptation',
    imageAlt: override.imageAlt,
    imageCaption: override.imageCaption,
    editorialContext: override.editorialContext,
    sections: override.sections,
    faqs: override.faqs,
    contextualLinks,
  };
}

export function getLocalizedArticles(lang: LanguageCode, baseArticles: Article[] = EVERGREEN_ARTICLES): Article[] {
  if (lang === 'en') return baseArticles;
  return baseArticles.map((article) => getLocalizedArticle(article, lang));
}

export function getLocalizedArticleBySlug(
  slug: string,
  lang: LanguageCode,
  allArticles: Article[] = EVERGREEN_ARTICLES
): Article | undefined {
  const base = getArticleBySlug(slug, allArticles);
  return base ? getLocalizedArticle(base, lang) : undefined;
}

export function getLocalizedCategory(slug: CategorySlug, lang: LanguageCode): CategoryInfo | undefined {
  const base = getCategoryBySlug(slug);
  if (!base) return undefined;
  if (lang === 'en') return base;
  const dict = getDictForLang(lang);
  const localized = dict.categories[slug];
  if (!localized) return base;
  return {
    ...base,
    name: localized.name,
    shortDescription: localized.shortDescription,
    seoDescription: localized.seoDescription,
  };
}

export function getLocalizedCategories(lang: LanguageCode): CategoryInfo[] {
  return EDITORIAL_CATEGORIES.map((cat) => getLocalizedCategory(cat.slug, lang) || cat);
}

export function getLocalizedPolicyPage(pageId: PolicyPageId, lang: LanguageCode): PolicyContent {
  if (lang === 'en') return POLICY_PAGES[pageId];
  return localeBundleCache[lang]?.policies[pageId] ?? POLICY_PAGES[pageId];
}

export function getLocalizedAllPolicyPages(lang: LanguageCode): Record<PolicyPageId, PolicyContent> {
  if (lang === 'en') return POLICY_PAGES;
  return localeBundleCache[lang]?.policies ?? POLICY_PAGES;
}

export function getLocalizedWorkflowSteps(lang: LanguageCode): EditorialWorkflowStep[] {
  if (lang === 'en') return EDITORIAL_WORKFLOW_STEPS;
  return localeBundleCache[lang]?.workflow ?? EDITORIAL_WORKFLOW_STEPS;
}

export function getLocalizedAuthorProfile(authorId: string | undefined, lang: LanguageCode): AuthorProfile {
  const base = getAuthorProfile(authorId);
  if (lang === 'en') return base;
  const localizedAuthors = localeBundleCache[lang]?.authors;
  if (!localizedAuthors) return base;
  if (authorId && authorId in localizedAuthors) {
    return localizedAuthors[authorId];
  }
  return localizedAuthors['editorial-desk'] ?? AUTHOR_PROFILES['editorial-desk'];
}

export function getLocalizedAiTools(lang: LanguageCode): LocalizedAiToolItem[] {
  const summaries = lang === 'en' ? undefined : localeBundleCache[lang]?.aiToolSummaries;
  return AI_TOOLS_DIRECTORY.map((tool) => {
    const loc = summaries?.[tool.id];
    return {
      ...tool,
      summary: loc?.summary ?? tool.summary,
      displayCategory: loc?.category ?? tool.category,
      lastVerified: loc?.lastVerified ?? tool.lastVerified,
    };
  });
}

export function getLocalizedAiModels(lang: LanguageCode): AIModelComparisonRow[] {
  if (lang === 'en') return AI_MODEL_COMPARISON;
  const summaries = localeBundleCache[lang]?.aiModelSummaries;
  if (!summaries) return AI_MODEL_COMPARISON;
  return AI_MODEL_COMPARISON.map((row) => {
    const loc = summaries[row.modelName];
    return loc
      ? {
          ...row,
          capabilities: loc.capabilities,
          lastVerified: loc.lastVerified,
        }
      : row;
  });
}
