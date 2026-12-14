import { EVERGREEN_ARTICLES } from '../data/articles';
import { getArticleFeaturedImage } from '../data/articleImages';
import type { ArticleLocalizationOverride } from '../data/articlesHi';
import { Article } from '../types/editorial';

export interface ArticleQualityCheckMap {
  originalityAndContext: boolean;
  searchIntentMeta: boolean;
  accuracyAndSources: boolean;
  insightsAndFaqs: boolean;
  headingsHierarchy: boolean;
  internalLinksAndCluster: boolean;
  authorAndReviewer: boolean;
  featuredImageReady: boolean;
  freshnessAndHistory: boolean;
  localizationParity: boolean;
}

export interface ArticleEditorialAuditRow {
  slug: string;
  title: string;
  category: string;
  categoryName: string;
  editorialStatus: string;
  editorialOrigin: string;
  authorName: string;
  reviewedBy: string;
  publishedAt: string;
  updatedAt: string;
  sourceVerifiedAt: string;
  imageWidth: number;
  imageHeight: number;
  wordCounts: {
    en: number;
    hi: number | null;
    mr: number | null;
  };
  sectionCount: number;
  faqCount: number;
  sourceCount: number;
  outgoingArticleLinks: string[];
  incomingArticleLinks: number;
  checks: ArticleQualityCheckMap;
  status: 'PASS' | 'needs-editorial-review';
  flags: string[];
}

export interface CategoryClusterHealth {
  category: string;
  categoryName: string;
  articleCount: number;
  totalIncomingLinks: number;
  totalOutgoingLinks: number;
  totalPrimarySources: number;
  avgWordsEn: number;
  weakSlugs: string[];
}

export interface EditorialQualitySummary {
  totalArticles: number;
  passedCount: number;
  reviewFlaggedCount: number;
  orphanSlugs: string[];
  weakClusterSlugs: string[];
  totalPrimarySources: number;
  totalFaqs: number;
  totalClusterEdges: number;
}

export interface EditorialQualityReport {
  articles: ArticleEditorialAuditRow[];
  clusterByCategory: CategoryClusterHealth[];
  summary: EditorialQualitySummary;
}

function countWordsInSections(
  sections: Article['sections'] | ArticleLocalizationOverride['sections'],
  extraTexts: string[] = []
): number {
  const chunks: string[] = [...extraTexts];
  for (const sec of sections) {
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

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

/**
 * Deterministic editorial quality and Discover-readiness auditor.
 * Inspects actual article fields, source citations, contextual cluster graph,
 * responsive featured image specs, freshness history, and EN/HI/MR localization parity.
 * Flags review items cleanly without fabricating scores or auto-publishing drafts.
 */
export function evaluateEditorialQuality(
  hiArticles?: Record<string, ArticleLocalizationOverride>,
  mrArticles?: Record<string, ArticleLocalizationOverride>
): EditorialQualityReport {
  const publishedArticles = EVERGREEN_ARTICLES.filter(
    (a) => a.editorialStatus !== 'draft-pending-review'
  );

  // Build directed graph of contextual peer-article links across evergreen explainers
  const incomingCounts = new Map<string, number>();
  for (const art of publishedArticles) {
    incomingCounts.set(art.slug, 0);
  }
  let totalClusterEdges = 0;
  for (const art of publishedArticles) {
    const uniqueTargets = new Set<string>();
    for (const link of art.contextualLinks ?? []) {
      if (link.route.view === 'article' && link.route.slug !== art.slug) {
        uniqueTargets.add(link.route.slug);
      }
    }
    for (const target of uniqueTargets) {
      if (incomingCounts.has(target)) {
        incomingCounts.set(target, (incomingCounts.get(target) ?? 0) + 1);
        totalClusterEdges += 1;
      }
    }
  }

  const rows: ArticleEditorialAuditRow[] = publishedArticles.map((art) => {
    const flags: string[] = [];
    const hi = hiArticles?.[art.slug];
    const mr = mrArticles?.[art.slug];

    const enWords = countWordsInSections(art.sections, [
      art.title,
      art.subtitle,
      art.editorialContext?.whatHappened ?? '',
      art.editorialContext?.whyItMatters ?? '',
      art.editorialContext?.whatReadersShouldUnderstand ?? '',
    ]);
    const hiWords = hi
      ? countWordsInSections(hi.sections, [
          hi.title,
          hi.subtitle,
          hi.editorialContext?.whatHappened ?? '',
          hi.editorialContext?.whyItMatters ?? '',
          hi.editorialContext?.whatReadersShouldUnderstand ?? '',
        ])
      : null;
    const mrWords = mr
      ? countWordsInSections(mr.sections, [
          mr.title,
          mr.subtitle,
          mr.editorialContext?.whatHappened ?? '',
          mr.editorialContext?.whyItMatters ?? '',
          mr.editorialContext?.whatReadersShouldUnderstand ?? '',
        ])
      : null;

    const outgoingArticleLinks = (art.contextualLinks ?? [])
      .filter((l) => l.route.view === 'article')
      .map((l) => (l.route.view === 'article' ? l.route.slug : ''));
    const incomingCount = incomingCounts.get(art.slug) ?? 0;

    // 1. Originality & Editorial Context
    const originalityAndContext = Boolean(
      art.editorialOrigin &&
        art.editorialContext?.whatHappened &&
        art.editorialContext?.whyItMatters &&
        art.editorialContext?.whatReadersShouldUnderstand &&
        enWords >= 350
    );
    if (!originalityAndContext) {
      flags.push('Missing editorialOrigin, structured context, or minimum explainer depth');
    }

    // 2. Search Intent & SEO Snippets
    const seoTitleLen = (art.seoTitle || '').length;
    const seoDescLen = (art.seoDescription || '').length;
    const searchIntentMeta =
      seoTitleLen > 10 &&
      seoTitleLen <= 68 &&
      seoDescLen >= 100 &&
      seoDescLen <= 165 &&
      art.subtitle.length >= 25;
    if (!searchIntentMeta) {
      flags.push(`SEO metadata out of bounds (title=${seoTitleLen} chars, desc=${seoDescLen} chars)`);
    }

    // 3. Accuracy & Primary Institutional Sources
    const validSources = art.sources.filter(
      (s) => s.label.trim().length > 0 && s.publisher.trim().length > 0 && /^https:\/\//i.test(s.url)
    );
    const accuracyAndSources = validSources.length >= 2 && Boolean(art.sourceVerifiedAt);
    if (!accuracyAndSources) {
      flags.push(`Requires >= 2 verified HTTPS primary sources and sourceVerifiedAt`);
    }

    // 4. Insights & Grounded FAQs
    const insightsAndFaqs =
      art.sections.length >= 3 && (art.faqs?.length ?? 0) >= 3;
    if (!insightsAndFaqs) {
      flags.push('Requires >= 3 structured sections and >= 3 grounded FAQs');
    }

    // 5. Headings Hierarchy
    const secIds = new Set(art.sections.map((s) => s.id));
    const headingsHierarchy =
      art.sections.every((s) => s.id.trim().length > 0 && s.heading.trim().length > 0) &&
      secIds.size === art.sections.length;
    if (!headingsHierarchy) {
      flags.push('Duplicate or empty section heading IDs');
    }

    // 6. Internal Links & Zero Orphan Check
    const internalLinksAndCluster =
      (art.contextualLinks?.length ?? 0) >= 2 && incomingCount >= 1;
    if (!internalLinksAndCluster) {
      flags.push(
        incomingCount < 1
          ? 'Orphan article: 0 incoming contextual links from peer articles'
          : 'Fewer than 2 contextual cluster links'
      );
    }

    // 7. Author & Reviewer Attribution
    const authorAndReviewer = Boolean(
      art.authorName.trim() &&
        art.reviewedBy?.trim() &&
        art.editorialStatus === 'human-reviewed'
    );
    if (!authorAndReviewer) {
      flags.push('Requires named author/desk, reviewer, and human-reviewed editorial status');
    }

    // 8. Unique High-Res Featured Image
    const expectedImg = getArticleFeaturedImage(art.slug);
    const imgWidth = art.featuredImage?.width ?? 0;
    const imgHeight = art.featuredImage?.height ?? 0;
    const featuredImageReady = Boolean(
      expectedImg &&
        art.featuredImage &&
        art.featuredImage.png1600 === expectedImg.png1600 &&
        art.imageUrl === expectedImg.png1600 &&
        imgWidth >= 1200 &&
        imgHeight >= 675 &&
        art.imageAlt.trim().length >= 15 &&
        art.imageCaption.trim().length >= 15
    );
    if (!featuredImageReady) {
      flags.push('Featured image missing unique >= 1200px asset, alt text, or caption');
    }

    // 9. Freshness & Revision History
    const freshnessAndHistory = Boolean(
      art.publishedAt &&
        art.updatedAt &&
        art.updatedAt >= art.publishedAt &&
        art.lastReviewedAt === art.updatedAt &&
        art.correctionNote &&
        (art.updateHistory?.length ?? 0) >= 1
    );
    if (!freshnessAndHistory) {
      flags.push('Missing synced updatedAt/lastReviewedAt, correctionNote, or updateHistory');
    }

    // 10. Multilingual Localization Parity (EN / HI / MR)
    let localizationParity = true;
    if (hiArticles && mrArticles) {
      const hiOk = Boolean(
        hi &&
          hasDevanagari(hi.title) &&
          hasDevanagari(hi.summary) &&
          hi.sections.length === art.sections.length &&
          (hi.faqs?.length ?? 0) === (art.faqs?.length ?? 0) &&
          (hi.contextualLinks?.length ?? 0) === (art.contextualLinks?.length ?? 0)
      );
      const mrOk = Boolean(
        mr &&
          hasDevanagari(mr.title) &&
          hasDevanagari(mr.summary) &&
          mr.sections.length === art.sections.length &&
          (mr.faqs?.length ?? 0) === (art.faqs?.length ?? 0) &&
          (mr.contextualLinks?.length ?? 0) === (art.contextualLinks?.length ?? 0)
      );
      localizationParity = hiOk && mrOk;
      if (!localizationParity) {
        flags.push('EN/HI/MR structural section, FAQ, contextualLink, or Devanagari parity mismatch');
      }
    }

    const checks: ArticleQualityCheckMap = {
      originalityAndContext,
      searchIntentMeta,
      accuracyAndSources,
      insightsAndFaqs,
      headingsHierarchy,
      internalLinksAndCluster,
      authorAndReviewer,
      featuredImageReady,
      freshnessAndHistory,
      localizationParity,
    };

    const status = flags.length === 0 ? 'PASS' : 'needs-editorial-review';

    return {
      slug: art.slug,
      title: art.title,
      category: art.category,
      categoryName: art.categoryName,
      editorialStatus: art.editorialStatus ?? 'unknown',
      editorialOrigin: art.editorialOrigin ?? 'unknown',
      authorName: art.authorName,
      reviewedBy: art.reviewedBy ?? 'Unassigned',
      publishedAt: art.publishedAt,
      updatedAt: art.updatedAt,
      sourceVerifiedAt: art.sourceVerifiedAt ?? art.updatedAt,
      imageWidth: imgWidth,
      imageHeight: imgHeight,
      wordCounts: {
        en: enWords,
        hi: hiWords,
        mr: mrWords,
      },
      sectionCount: art.sections.length,
      faqCount: art.faqs?.length ?? 0,
      sourceCount: art.sources.length,
      outgoingArticleLinks,
      incomingArticleLinks: incomingCount,
      checks,
      status,
      flags,
    };
  });

  const orphanSlugs = rows.filter((r) => r.incomingArticleLinks < 1).map((r) => r.slug);
  const weakClusterSlugs = rows
    .filter((r) => r.incomingArticleLinks < 1 || r.outgoingArticleLinks.length < 1)
    .map((r) => r.slug);
  const passedCount = rows.filter((r) => r.status === 'PASS').length;

  const byCatMap = new Map<string, ArticleEditorialAuditRow[]>();
  for (const row of rows) {
    const list = byCatMap.get(row.category) ?? [];
    list.push(row);
    byCatMap.set(row.category, list);
  }

  const clusterByCategory: CategoryClusterHealth[] = Array.from(byCatMap.entries()).map(
    ([category, catRows]) => ({
      category,
      categoryName: catRows[0]?.categoryName ?? category,
      articleCount: catRows.length,
      totalIncomingLinks: catRows.reduce((sum, r) => sum + r.incomingArticleLinks, 0),
      totalOutgoingLinks: catRows.reduce((sum, r) => sum + r.outgoingArticleLinks.length, 0),
      totalPrimarySources: catRows.reduce((sum, r) => sum + r.sourceCount, 0),
      avgWordsEn: Math.round(
        catRows.reduce((sum, r) => sum + r.wordCounts.en, 0) / Math.max(1, catRows.length)
      ),
      weakSlugs: catRows
        .filter((r) => r.incomingArticleLinks < 1 || r.outgoingArticleLinks.length < 1)
        .map((r) => r.slug),
    })
  );

  return {
    articles: rows,
    clusterByCategory,
    summary: {
      totalArticles: rows.length,
      passedCount,
      reviewFlaggedCount: rows.length - passedCount,
      orphanSlugs,
      weakClusterSlugs,
      totalPrimarySources: rows.reduce((sum, r) => sum + r.sourceCount, 0),
      totalFaqs: rows.reduce((sum, r) => sum + r.faqCount, 0),
      totalClusterEdges,
    },
  };
}
