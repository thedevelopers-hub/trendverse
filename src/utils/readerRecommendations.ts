import { getLocalizedArticle, getLocalizedCategory } from '../data/localizedContent';
import { LanguageCode, pickLang } from '../i18n/index';
import { AppRoute, Article, CategorySlug } from '../types/editorial';
import { routeToUrl } from './routes';
import {
  ArticleProgressRecord,
  computeReadingStreaks,
  computeWeeklyReadingSummary,
  ReadingHistoryRecord,
  ReadingStreakSummary,
  SavedStoryRecord,
  VisitorActivityState,
  WeeklyReadingSummary,
} from './visitorActivity';

export const DESK_AFFINITY: Record<CategorySlug, CategorySlug[]> = {
  'technology-ai': ['entertainment', 'science-space', 'business-finance'],
  world: ['business-finance', 'technology-ai', 'science-space'],
  'business-finance': ['world', 'technology-ai', 'lifestyle'],
  'science-space': ['technology-ai', 'world', 'lifestyle'],
  entertainment: ['technology-ai', 'lifestyle', 'world'],
  lifestyle: ['technology-ai', 'science-space', 'business-finance'],
};

export interface RecommendationEntry {
  article: Article;
  score: number;
  reasonText: string;
  progressPct: number;
}

export interface ContinueReadingEntry {
  article: Article;
  progress: ArticleProgressRecord;
}

export interface ResolvedStoredStory {
  id: string;
  title: string;
  categoryName: string;
  categorySlug?: CategorySlug;
  publisher: string;
  url: string;
  isInternalSlug?: string;
  route?: AppRoute;
  isAvailable: boolean;
  progressPct: number;
  timestamp: string;
}

export interface LocalReaderIntelligenceSnapshot {
  streaks: ReadingStreakSummary;
  weeklySummary: WeeklyReadingSummary;
  inProgressCount: number;
  completedExplainersCount: number;
  savedCount: number;
  totalHistoryCount: number;
  followedCount: number;
  topRecommendations: RecommendationEntry[];
  continueQueue: ContinueReadingEntry[];
}

function buildUserCategoryAffinity(
  visitorState: VisitorActivityState,
  localizedArticles: Article[]
): Map<CategorySlug, number> {
  const affinity = new Map<CategorySlug, number>();

  for (const cat of visitorState.followedCategories) {
    affinity.set(cat, (affinity.get(cat) ?? 0) + 10);
  }

  for (const saved of visitorState.savedItems) {
    const matched = saved.isInternalSlug
      ? localizedArticles.find((a) => a.slug === saved.isInternalSlug)
      : undefined;
    if (matched) {
      affinity.set(matched.category, (affinity.get(matched.category) ?? 0) + 4);
    }
  }

  for (const [idx, hist] of visitorState.readingHistory.slice(0, 15).entries()) {
    const matched = hist.isInternalSlug
      ? localizedArticles.find((a) => a.slug === hist.isInternalSlug)
      : undefined;
    if (matched) {
      const recencyWeight = Math.max(1, 5 - Math.floor(idx / 3));
      affinity.set(matched.category, (affinity.get(matched.category) ?? 0) + recencyWeight);
    }
  }

  for (const prog of Object.values(visitorState.articleProgress)) {
    if (prog.scrollPct >= 10) {
      affinity.set(prog.category, (affinity.get(prog.category) ?? 0) + 3);
    }
  }

  // Reinforce recent 7-day reading momentum per category locally
  for (const daily of (visitorState.dailyReadLog ?? []).slice(0, 20)) {
    const matched = daily.isInternalSlug
      ? localizedArticles.find((a) => a.slug === daily.isInternalSlug)
      : undefined;
    if (matched) {
      affinity.set(matched.category, (affinity.get(matched.category) ?? 0) + 2);
    }
  }

  return affinity;
}

/**
 * Pure deterministic client-side recommendation engine.
 * Works locally without authentication, sends zero reading history to third parties,
 * and never invents fake view counts or popularity metrics.
 */
export function getPersonalizedRecommendations(params: {
  articles: Article[];
  visitorState: VisitorActivityState;
  lang: LanguageCode;
  currentArticle?: Article | null;
  limit?: number;
}): RecommendationEntry[] {
  const { articles, visitorState, lang, currentArticle = null, limit = 3 } = params;
  if (articles.length === 0) return [];

  const localizedPool = articles.map((a) => getLocalizedArticle(a, lang));
  const categoryAffinity = buildUserCategoryAffinity(visitorState, localizedPool);
  const weeklySummary = computeWeeklyReadingSummary(visitorState);
  const currentLabels = currentArticle
    ? new Set(currentArticle.labels.map((l) => l.toLowerCase()).filter((l) => l !== 'open standards'))
    : new Set<string>();
  const currentAffinityOrder = currentArticle ? DESK_AFFINITY[currentArticle.category] || [] : [];

  const scored = localizedPool
    .filter((candidate) => !currentArticle || candidate.id !== currentArticle.id)
    .map((candidate) => {
      const progress = visitorState.articleProgress[candidate.slug];
      const progressPct = progress?.scrollPct ?? 0;
      const isFollowed = visitorState.followedCategories.includes(candidate.category);
      const userAffinityScore = categoryAffinity.get(candidate.category) ?? 0;
      const isAlreadyCompleted = Boolean(progress?.completed || progressPct >= 95);
      const isInProgress = progressPct >= 10 && progressPct < 95;
      const isSaved = visitorState.savedItems.some(
        (s) => s.id === candidate.id || s.isInternalSlug === candidate.slug
      );
      const hasNeverBeenOpened = !visitorState.readMap[candidate.id] && progressPct === 0;

      let score = userAffinityScore;

      // Boost matching topic context when reading a specific explainer
      let sameDeskAsCurrent = false;
      let sharedLabelCount = 0;
      if (currentArticle) {
        if (candidate.category === currentArticle.category) {
          score += 7;
          sameDeskAsCurrent = true;
        }
        sharedLabelCount = candidate.labels.filter((l) =>
          currentLabels.has(l.toLowerCase())
        ).length;
        score += sharedLabelCount * 3;
        const affIdx = currentAffinityOrder.indexOf(candidate.category);
        if (affIdx >= 0) score += 3 - affIdx;
      }

      if (isInProgress) score += 5;
      if (isSaved) score += 2;
      if (weeklySummary.goalEnabled && !weeklySummary.goalMet && hasNeverBeenOpened) {
        score += 2;
      }
      if (isAlreadyCompleted) score -= 9;

      // Subtle recency tie-breaker based on real updatedAt date
      const updatedMs = Date.parse(candidate.updatedAt);
      if (!Number.isNaN(updatedMs)) {
        score += Math.max(0, Math.min(2, (updatedMs - Date.parse('2025-01-01')) / 3.15e10));
      }

      // Build transparent human-readable local explanation
      const catMeta = getLocalizedCategory(candidate.category, lang);
      const deskName = catMeta?.name ?? candidate.categoryName;
      let reasonText = pickLang(
        lang,
        `Recent explainer in ${deskName}`,
        `${deskName} में हालिया विश्लेषक लेख`,
        `${deskName} मधील अलीकडील सखोल लेख`
      );

      if (isInProgress) {
        reasonText = pickLang(
          lang,
          `Continue reading · ${progressPct}% complete`,
          `पढ़ना जारी रखें · ${progressPct}% पूर्ण`,
          `वाचन सुरू ठेवा · ${progressPct}% पूर्ण`
        );
      } else if (isFollowed) {
        reasonText = pickLang(
          lang,
          `Followed topic: ${deskName}`,
          `अनुसरण किया गया विषय: ${deskName}`,
          `फॉलो केलेला विषय: ${deskName}`
        );
      } else if (sameDeskAsCurrent || sharedLabelCount > 0) {
        reasonText = pickLang(
          lang,
          `Related topic in ${deskName}`,
          `${deskName} से संबंधित विषय`,
          `${deskName} शी संबंधित विषय`
        );
      } else if ((categoryAffinity.get(candidate.category) ?? 0) >= 3) {
        reasonText = pickLang(
          lang,
          `Based on your reading in ${deskName}`,
          `${deskName} में आपके पठन इतिहास पर आधारित`,
          `${deskName} मधील तुमच्या वाचनावर आधारित`
        );
      } else if (weeklySummary.goalEnabled && !weeklySummary.goalMet && hasNeverBeenOpened) {
        reasonText = pickLang(
          lang,
          `Next step for weekly goal (${weeklySummary.uniqueStoriesThisWeek}/${weeklySummary.weeklyGoalTarget})`,
          `साप्ताहिक लक्ष्य के लिए अगला लेख (${weeklySummary.uniqueStoriesThisWeek}/${weeklySummary.weeklyGoalTarget})`,
          `साप्ताहिक ध्येयासाठी पुढील लेख (${weeklySummary.uniqueStoriesThisWeek}/${weeklySummary.weeklyGoalTarget})`
        );
      }

      return {
        article: candidate,
        score,
        reasonText,
        progressPct,
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return Date.parse(b.article.updatedAt) - Date.parse(a.article.updatedAt);
    });

  return scored.slice(0, limit);
}

/**
 * Returns partially read internal articles sorted by most recently updated progress.
 */
export function getContinueReadingQueue(params: {
  articles: Article[];
  visitorState: VisitorActivityState;
  lang: LanguageCode;
  excludeSlug?: string;
  limit?: number;
}): ContinueReadingEntry[] {
  const { articles, visitorState, lang, excludeSlug, limit = 4 } = params;
  const localizedPool = articles.map((a) => getLocalizedArticle(a, lang));

  const queue: ContinueReadingEntry[] = [];
  for (const progress of Object.values(visitorState.articleProgress)) {
    if (progress.slug === excludeSlug) continue;
    if (progress.completed || progress.scrollPct < 5 || progress.scrollPct >= 95) continue;
    const match = localizedPool.find((a) => a.slug === progress.slug);
    if (!match) continue;
    queue.push({ article: match, progress });
  }

  return queue
    .sort((a, b) => Date.parse(b.progress.updatedAt) - Date.parse(a.progress.updatedAt))
    .slice(0, limit);
}

/**
 * Deterministic previous / next linear editorial navigation for ArticlePage.
 */
export function getPreviousAndNextArticles(params: {
  currentSlug: string;
  articles: Article[];
  lang: LanguageCode;
}): { previous: Article | null; next: Article | null } {
  const { currentSlug, articles, lang } = params;
  if (articles.length <= 1) return { previous: null, next: null };

  const localized = articles.map((a) => getLocalizedArticle(a, lang));
  const idx = localized.findIndex((a) => a.slug === currentSlug);
  if (idx === -1) return { previous: null, next: null };

  const previous = idx > 0 ? localized[idx - 1] : localized[localized.length - 1];
  const next = idx < localized.length - 1 ? localized[idx + 1] : localized[0];

  return {
    previous: previous.slug === currentSlug ? null : previous,
    next: next.slug === currentSlug || next.slug === previous.slug ? null : next,
  };
}

/**
 * Dynamically resolves Saved or Reading History records against the active language.
 * Internal evergreen articles translate immediately on language switch; missing/removed items
 * degrade cleanly without runtime errors.
 */
export function resolveStoredStory(
  record: SavedStoryRecord | ReadingHistoryRecord,
  localizedArticles: Article[],
  visitorState: VisitorActivityState,
  lang: LanguageCode
): ResolvedStoredStory {
  const timestamp = 'savedAt' in record ? record.savedAt : record.readAt;

  if (record.isInternalSlug) {
    const found = localizedArticles.find((a) => a.slug === record.isInternalSlug);
    if (found) {
      const progressPct = visitorState.articleProgress[found.slug]?.scrollPct ?? 0;
      return {
        id: record.id,
        title: found.title,
        categoryName: found.categoryName,
        categorySlug: found.category,
        publisher: found.authorName,
        url: routeToUrl({ view: 'article', slug: found.slug }, lang),
        isInternalSlug: found.slug,
        route: { view: 'article', slug: found.slug },
        isAvailable: true,
        progressPct,
        timestamp,
      };
    }

    return {
      id: record.id,
      title: record.title,
      categoryName: record.category,
      publisher: record.publisher,
      url: record.url,
      isInternalSlug: record.isInternalSlug,
      isAvailable: false,
      progressPct: visitorState.articleProgress[record.isInternalSlug]?.scrollPct ?? 0,
      timestamp,
    };
  }

  return {
    id: record.id,
    title: record.title,
    categoryName: record.category,
    publisher: record.publisher,
    url: record.url,
    isAvailable: Boolean(record.url && record.url.startsWith('http')),
    progressPct: 0,
    timestamp,
  };
}

export function getLocalReaderIntelligenceSnapshot(
  articles: Article[],
  visitorState: VisitorActivityState,
  lang: LanguageCode,
  referenceDate: Date = new Date()
): LocalReaderIntelligenceSnapshot {
  const streaks = computeReadingStreaks(visitorState, referenceDate);
  const weeklySummary = computeWeeklyReadingSummary(visitorState, referenceDate);
  const continueQueue = getContinueReadingQueue({
    articles,
    visitorState,
    lang,
    limit: 4,
  });
  const topRecommendations = getPersonalizedRecommendations({
    articles,
    visitorState,
    lang,
    limit: 4,
  });
  const progressList = Object.values(visitorState.articleProgress);
  const completedExplainersCount = progressList.filter(
    (p) => p.completed || p.scrollPct >= 95
  ).length;
  const inProgressCount = progressList.filter(
    (p) => !p.completed && p.scrollPct >= 5 && p.scrollPct < 95
  ).length;

  return {
    streaks,
    weeklySummary,
    inProgressCount,
    completedExplainersCount,
    savedCount: visitorState.savedItems.length,
    totalHistoryCount: visitorState.readingHistory.length,
    followedCount: visitorState.followedCategories.length,
    topRecommendations,
    continueQueue,
  };
}
