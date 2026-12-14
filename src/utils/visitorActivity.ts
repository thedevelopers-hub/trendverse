import { CategorySlug } from '../types/editorial';

export interface SavedStoryRecord {
  id: string;
  title: string;
  category: string;
  publisher: string;
  url: string;
  publishedAt: string;
  savedAt: string;
  isInternalSlug?: string;
}

export interface ReadingHistoryRecord {
  id: string;
  title: string;
  category: string;
  publisher: string;
  url: string;
  readAt: string;
  isInternalSlug?: string;
}

export interface ArticleProgressRecord {
  slug: string;
  category: CategorySlug;
  scrollPct: number;
  updatedAt: string;
  completed: boolean;
}

export interface DailyReadEntry {
  dateKey: string; // YYYY-MM-DD (local date)
  storyId: string;
  category: string;
  isInternalSlug?: string;
  estimatedMinutes: number;
  completed?: boolean;
}

export interface ReadingGoalConfig {
  enabled: boolean;
  weeklyArticlesTarget: number;
}

export type ReaderFontScale = 'standard' | 'comfortable' | 'large';
export type ReaderSurfaceTheme = 'crisp' | 'warm-paper';
export type ReaderLineSpacing = 'balanced' | 'relaxed';

export interface ReaderPreferences {
  fontScale: ReaderFontScale;
  surface: ReaderSurfaceTheme;
  lineSpacing: ReaderLineSpacing;
}

export interface VisitorActivityState {
  isReturningVisitor: boolean;
  firstVisitAt: string;
  previousVisitAt: string | null;
  currentVisitAt: string;
  readMap: Record<string, string>; // id -> ISO timestamp
  savedItems: SavedStoryRecord[];
  readingHistory: ReadingHistoryRecord[];
  articleProgress: Record<string, ArticleProgressRecord>; // slug -> scroll progress
  followedCategories: CategorySlug[];
  readerPrefs: ReaderPreferences;
  readingGoal: ReadingGoalConfig;
  dailyReadLog: DailyReadEntry[];
}

export interface ReadingStreakSummary {
  currentStreakDays: number;
  longestStreakDays: number;
  activeToday: boolean;
  totalActiveDays: number;
  lastActiveDate: string | null;
}

export interface WeeklyDayBucket {
  dateKey: string;
  storiesRead: number;
  estimatedMinutes: number;
}

export interface WeeklyReadingSummary {
  weekStartKey: string;
  weekEndKey: string;
  days: WeeklyDayBucket[];
  uniqueStoriesThisWeek: number;
  completedExplainersThisWeek: number;
  estimatedMinutesThisWeek: number;
  topCategory: string | null;
  weeklyGoalTarget: number;
  goalEnabled: boolean;
  goalProgressPct: number;
  goalMet: boolean;
}

export const VALID_CATEGORY_SLUGS: ReadonlySet<CategorySlug> = new Set([
  'technology-ai',
  'world',
  'business-finance',
  'science-space',
  'entertainment',
  'lifestyle',
]);

export const DEFAULT_READER_PREFS: ReaderPreferences = {
  fontScale: 'standard',
  surface: 'crisp',
  lineSpacing: 'balanced',
};

export const DEFAULT_READING_GOAL: ReadingGoalConfig = {
  enabled: true,
  weeklyArticlesTarget: 3,
};

const STORAGE_KEY = 'trendverse_visitor_activity_v2';
const SESSION_KEY = 'trendverse_active_session_v2';
const MAX_DAILY_LOG_ENTRIES = 180;

export function toLocalDateKey(input: Date | string = new Date()): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

function diffDaysBetweenKeys(laterKey: string, earlierKey: string): number {
  const [y1, m1, d1] = laterKey.split('-').map(Number);
  const [y2, m2, d2] = earlierKey.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((t1 - t2) / 86_400_000);
}

function sanitizeReaderPrefs(raw: Partial<ReaderPreferences> | undefined): ReaderPreferences {
  const fontScale: ReaderFontScale =
    raw?.fontScale === 'comfortable' || raw?.fontScale === 'large' ? raw.fontScale : 'standard';
  const surface: ReaderSurfaceTheme =
    raw?.surface === 'warm-paper' ? 'warm-paper' : 'crisp';
  const lineSpacing: ReaderLineSpacing =
    raw?.lineSpacing === 'relaxed' ? 'relaxed' : 'balanced';
  return { fontScale, surface, lineSpacing };
}

function sanitizeReadingGoal(raw: Partial<ReadingGoalConfig> | undefined): ReadingGoalConfig {
  const rawTarget =
    typeof raw?.weeklyArticlesTarget === 'number' && Number.isFinite(raw.weeklyArticlesTarget)
      ? Math.round(raw.weeklyArticlesTarget)
      : DEFAULT_READING_GOAL.weeklyArticlesTarget;
  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : DEFAULT_READING_GOAL.enabled,
    weeklyArticlesTarget: Math.max(1, Math.min(21, rawTarget)),
  };
}

function sanitizeDailyReadLog(
  raw: unknown,
  fallbackHistory: ReadingHistoryRecord[]
): DailyReadEntry[] {
  const dedup = new Map<string, DailyReadEntry>();

  const pushEntry = (entry: DailyReadEntry) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.dateKey) || !entry.storyId) return;
    const key = `${entry.dateKey}::${entry.storyId}`;
    const existing = dedup.get(key);
    dedup.set(key, {
      dateKey: entry.dateKey,
      storyId: entry.storyId,
      category: entry.category || 'Editorial',
      isInternalSlug: entry.isInternalSlug || existing?.isInternalSlug,
      estimatedMinutes: Math.max(1, Math.min(30, Math.round(entry.estimatedMinutes || 4))),
      completed: Boolean(existing?.completed || entry.completed),
    });
  };

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Partial<DailyReadEntry>;
      if (typeof rec.dateKey !== 'string' || typeof rec.storyId !== 'string') continue;
      pushEntry({
        dateKey: rec.dateKey,
        storyId: rec.storyId,
        category: typeof rec.category === 'string' ? rec.category : 'Editorial',
        isInternalSlug: typeof rec.isInternalSlug === 'string' ? rec.isInternalSlug : undefined,
        estimatedMinutes:
          typeof rec.estimatedMinutes === 'number' && Number.isFinite(rec.estimatedMinutes)
            ? rec.estimatedMinutes
            : 4,
        completed: Boolean(rec.completed),
      });
    }
  } else if (fallbackHistory.length > 0) {
    // Backfill transparently from existing local readingHistory if upgrading from Phase 18
    for (const h of fallbackHistory) {
      if (!h.readAt || !h.id) continue;
      pushEntry({
        dateKey: toLocalDateKey(h.readAt),
        storyId: h.id,
        category: h.category || 'Editorial',
        isInternalSlug: h.isInternalSlug,
        estimatedMinutes: h.isInternalSlug ? 6 : 3,
      });
    }
  }

  return Array.from(dedup.values())
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, MAX_DAILY_LOG_ENTRIES);
}

function sanitizeFollowedCategories(raw: unknown): CategorySlug[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<CategorySlug>();
  for (const item of raw) {
    if (typeof item === 'string' && VALID_CATEGORY_SLUGS.has(item as CategorySlug)) {
      seen.add(item as CategorySlug);
    }
  }
  return Array.from(seen);
}

function sanitizeArticleProgress(
  raw: unknown
): Record<string, ArticleProgressRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, ArticleProgressRecord> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const rec = val as Partial<ArticleProgressRecord>;
    if (typeof rec.slug !== 'string' || !rec.slug) continue;
    const category = VALID_CATEGORY_SLUGS.has(rec.category as CategorySlug)
      ? (rec.category as CategorySlug)
      : 'technology-ai';
    const rawPct = typeof rec.scrollPct === 'number' && Number.isFinite(rec.scrollPct)
      ? rec.scrollPct
      : 0;
    const scrollPct = Math.max(0, Math.min(100, Math.round(rawPct)));
    result[key] = {
      slug: rec.slug,
      category,
      scrollPct,
      updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : new Date().toISOString(),
      completed: Boolean(rec.completed) || scrollPct >= 95,
    };
  }
  return result;
}

export function initVisitorActivity(): VisitorActivityState {
  const nowIso = new Date().toISOString();
  let stored: Partial<VisitorActivityState> | null = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    stored = raw ? (JSON.parse(raw) as Partial<VisitorActivityState>) : null;
  } catch {
    stored = null;
  }

  let hasActiveSession = false;
  try {
    hasActiveSession = Boolean(sessionStorage.getItem(SESSION_KEY));
  } catch {
    hasActiveSession = false;
  }

  if (!stored || !stored.firstVisitAt) {
    const initialState: VisitorActivityState = {
      isReturningVisitor: false,
      firstVisitAt: nowIso,
      previousVisitAt: null,
      currentVisitAt: nowIso,
      readMap: {},
      savedItems: [],
      readingHistory: [],
      articleProgress: {},
      followedCategories: [],
      readerPrefs: { ...DEFAULT_READER_PREFS },
      readingGoal: { ...DEFAULT_READING_GOAL },
      dailyReadLog: [],
    };
    saveVisitorActivity(initialState);
    try {
      sessionStorage.setItem(SESSION_KEY, nowIso);
    } catch {
      // ignore
    }
    return initialState;
  }

  let previousVisitAt = stored.previousVisitAt ?? null;
  let currentVisitAt = stored.currentVisitAt || stored.firstVisitAt;
  let isReturningVisitor = Boolean(stored.isReturningVisitor);

  if (!hasActiveSession) {
    previousVisitAt = currentVisitAt;
    currentVisitAt = nowIso;
    isReturningVisitor = true;
    try {
      sessionStorage.setItem(SESSION_KEY, nowIso);
    } catch {
      // ignore
    }
  }

  const sanitizedHistory = Array.isArray(stored.readingHistory) ? stored.readingHistory : [];
  const nextState: VisitorActivityState = {
    isReturningVisitor,
    firstVisitAt: stored.firstVisitAt,
    previousVisitAt,
    currentVisitAt,
    readMap:
      stored.readMap && typeof stored.readMap === 'object' && !Array.isArray(stored.readMap)
        ? stored.readMap
        : {},
    savedItems: Array.isArray(stored.savedItems) ? stored.savedItems : [],
    readingHistory: sanitizedHistory,
    articleProgress: sanitizeArticleProgress(stored.articleProgress),
    followedCategories: sanitizeFollowedCategories(stored.followedCategories),
    readerPrefs: sanitizeReaderPrefs(stored.readerPrefs),
    readingGoal: sanitizeReadingGoal(stored.readingGoal),
    dailyReadLog: sanitizeDailyReadLog(stored.dailyReadLog, sanitizedHistory),
  };
  saveVisitorActivity(nextState);
  return nextState;
}

export function saveVisitorActivity(state: VisitorActivityState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearVisitorActivity(): VisitorActivityState {
  const nowIso = new Date().toISOString();
  try {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.setItem(SESSION_KEY, nowIso);
  } catch {
    // ignore
  }
  const fresh: VisitorActivityState = {
    isReturningVisitor: false,
    firstVisitAt: nowIso,
    previousVisitAt: null,
    currentVisitAt: nowIso,
    readMap: {},
    savedItems: [],
    readingHistory: [],
    articleProgress: {},
    followedCategories: [],
    readerPrefs: { ...DEFAULT_READER_PREFS },
    readingGoal: { ...DEFAULT_READING_GOAL },
    dailyReadLog: [],
  };
  saveVisitorActivity(fresh);
  return fresh;
}

export function getArticleProgressPct(
  state: VisitorActivityState,
  slug: string
): number {
  return state.articleProgress[slug]?.scrollPct ?? 0;
}

export function recordDailyReadActivity(
  state: VisitorActivityState,
  entry: {
    storyId: string;
    category: string;
    isInternalSlug?: string;
    estimatedMinutes?: number;
    completed?: boolean;
    dateKey?: string;
  }
): VisitorActivityState {
  const dateKey = entry.dateKey || toLocalDateKey();
  const prevLog = Array.isArray(state.dailyReadLog) ? state.dailyReadLog : [];
  const existingIdx = prevLog.findIndex(
    (item) => item.dateKey === dateKey && item.storyId === entry.storyId
  );

  let nextLog: DailyReadEntry[];
  if (existingIdx >= 0) {
    const existing = prevLog[existingIdx];
    const nextCompleted = Boolean(existing.completed || entry.completed);
    const nextMinutes = Math.max(
      existing.estimatedMinutes,
      entry.estimatedMinutes ?? (entry.isInternalSlug ? 6 : 3)
    );
    if (
      existing.completed === nextCompleted &&
      existing.estimatedMinutes === nextMinutes
    ) {
      return state;
    }
    nextLog = prevLog.map((item, idx) =>
      idx === existingIdx
        ? { ...item, completed: nextCompleted, estimatedMinutes: nextMinutes }
        : item
    );
  } else {
    nextLog = [
      {
        dateKey,
        storyId: entry.storyId,
        category: entry.category || 'Editorial',
        isInternalSlug: entry.isInternalSlug,
        estimatedMinutes: Math.max(
          1,
          Math.min(30, Math.round(entry.estimatedMinutes ?? (entry.isInternalSlug ? 6 : 3)))
        ),
        completed: Boolean(entry.completed),
      },
      ...prevLog,
    ].slice(0, MAX_DAILY_LOG_ENTRIES);
  }

  const next: VisitorActivityState = {
    ...state,
    dailyReadLog: nextLog,
  };
  saveVisitorActivity(next);
  return next;
}

export function upsertArticleProgress(
  state: VisitorActivityState,
  slug: string,
  category: CategorySlug,
  rawPct: number
): VisitorActivityState {
  const clamped = Math.max(0, Math.min(100, Math.round(rawPct)));
  const existing = state.articleProgress[slug];
  const nextPct = existing ? Math.max(existing.scrollPct, clamped) : clamped;
  const nowCompleted = Boolean(existing?.completed) || nextPct >= 95;

  if (
    existing &&
    nextPct === existing.scrollPct &&
    existing.category === category &&
    existing.completed === nowCompleted
  ) {
    return state;
  }

  const next: VisitorActivityState = {
    ...state,
    articleProgress: {
      ...state.articleProgress,
      [slug]: {
        slug,
        category,
        scrollPct: nextPct,
        updatedAt: new Date().toISOString(),
        completed: nowCompleted,
      },
    },
  };

  if (nowCompleted && !existing?.completed) {
    // Find matching story id in readingHistory or fallback to slug
    const matchingHistory = state.readingHistory.find((h) => h.isInternalSlug === slug);
    return recordDailyReadActivity(next, {
      storyId: matchingHistory?.id || slug,
      category: matchingHistory?.category || category,
      isInternalSlug: slug,
      estimatedMinutes: 6,
      completed: true,
    });
  }

  saveVisitorActivity(next);
  return next;
}

export function toggleFollowedCategory(
  state: VisitorActivityState,
  category: CategorySlug
): VisitorActivityState {
  if (!VALID_CATEGORY_SLUGS.has(category)) return state;
  const exists = state.followedCategories.includes(category);
  const followedCategories = exists
    ? state.followedCategories.filter((c) => c !== category)
    : [...state.followedCategories, category];
  const next: VisitorActivityState = {
    ...state,
    followedCategories,
  };
  saveVisitorActivity(next);
  return next;
}

export function updateReaderPreferences(
  state: VisitorActivityState,
  patch: Partial<ReaderPreferences>
): VisitorActivityState {
  const nextPrefs = sanitizeReaderPrefs({ ...state.readerPrefs, ...patch });
  const next: VisitorActivityState = {
    ...state,
    readerPrefs: nextPrefs,
  };
  saveVisitorActivity(next);
  return next;
}

export function updateReadingGoal(
  state: VisitorActivityState,
  patch: Partial<ReadingGoalConfig>
): VisitorActivityState {
  const nextGoal = sanitizeReadingGoal({ ...state.readingGoal, ...patch });
  const next: VisitorActivityState = {
    ...state,
    readingGoal: nextGoal,
  };
  saveVisitorActivity(next);
  return next;
}

/**
 * Computes privacy-first local reading streaks strictly from the browser's daily read log.
 * A streak remains active if the visitor read today or yesterday (so morning readers do not reset).
 */
export function computeReadingStreaks(
  state: VisitorActivityState,
  referenceDate: Date = new Date()
): ReadingStreakSummary {
  const todayKey = toLocalDateKey(referenceDate);
  const yesterdayKey = addDaysToKey(todayKey, -1);

  const uniqueDates = Array.from(
    new Set((state.dailyReadLog ?? []).map((entry) => entry.dateKey))
  )
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && k <= todayKey)
    .sort();

  if (uniqueDates.length === 0) {
    return {
      currentStreakDays: 0,
      longestStreakDays: 0,
      activeToday: false,
      totalActiveDays: 0,
      lastActiveDate: null,
    };
  }

  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueDates.length; i += 1) {
    const gap = diffDaysBetweenKeys(uniqueDates[i], uniqueDates[i - 1]);
    if (gap === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (gap > 1) {
      run = 1;
    }
  }

  const lastActiveDate = uniqueDates[uniqueDates.length - 1];
  const activeToday = lastActiveDate === todayKey;

  let currentStreakDays = 0;
  if (lastActiveDate === todayKey || lastActiveDate === yesterdayKey) {
    currentStreakDays = 1;
    for (let i = uniqueDates.length - 2; i >= 0; i -= 1) {
      const gap = diffDaysBetweenKeys(uniqueDates[i + 1], uniqueDates[i]);
      if (gap === 1) {
        currentStreakDays += 1;
      } else {
        break;
      }
    }
  }

  return {
    currentStreakDays,
    longestStreakDays: Math.max(longest, currentStreakDays),
    activeToday,
    totalActiveDays: uniqueDates.length,
    lastActiveDate,
  };
}

/**
 * Computes rolling 7-day reading activity and weekly reading goal progress strictly locally.
 */
export function computeWeeklyReadingSummary(
  state: VisitorActivityState,
  referenceDate: Date = new Date()
): WeeklyReadingSummary {
  const weekEndKey = toLocalDateKey(referenceDate);
  const weekStartKey = addDaysToKey(weekEndKey, -6);

  const log = state.dailyReadLog ?? [];
  const weekEntries = log.filter(
    (entry) => entry.dateKey >= weekStartKey && entry.dateKey <= weekEndKey
  );

  const days: WeeklyDayBucket[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const key = addDaysToKey(weekEndKey, offset);
    const dayRows = weekEntries.filter((e) => e.dateKey === key);
    days.push({
      dateKey: key,
      storiesRead: dayRows.length,
      estimatedMinutes: dayRows.reduce((sum, r) => sum + r.estimatedMinutes, 0),
    });
  }

  const uniqueIds = new Set(weekEntries.map((e) => e.isInternalSlug || e.storyId));
  const completedSet = new Set<string>();
  for (const e of weekEntries) {
    if (e.completed) completedSet.add(e.isInternalSlug || e.storyId);
  }
  for (const prog of Object.values(state.articleProgress)) {
    if (prog.completed && toLocalDateKey(prog.updatedAt) >= weekStartKey) {
      completedSet.add(prog.slug);
    }
  }

  const catCounts = new Map<string, number>();
  for (const e of weekEntries) {
    catCounts.set(e.category, (catCounts.get(e.category) ?? 0) + 1);
  }
  let topCategory: string | null = null;
  let topCount = 0;
  for (const [cat, count] of catCounts.entries()) {
    if (count > topCount) {
      topCategory = cat;
      topCount = count;
    }
  }

  const goal = state.readingGoal ?? DEFAULT_READING_GOAL;
  const target = Math.max(1, goal.weeklyArticlesTarget);
  const uniqueStoriesThisWeek = uniqueIds.size;
  const goalProgressPct = Math.min(100, Math.round((uniqueStoriesThisWeek / target) * 100));

  return {
    weekStartKey,
    weekEndKey,
    days,
    uniqueStoriesThisWeek,
    completedExplainersThisWeek: completedSet.size,
    estimatedMinutesThisWeek: weekEntries.reduce((sum, e) => sum + e.estimatedMinutes, 0),
    topCategory,
    weeklyGoalTarget: target,
    goalEnabled: goal.enabled,
    goalProgressPct,
    goalMet: goal.enabled && uniqueStoriesThisWeek >= target,
  };
}
