import { LANGUAGE_META, LanguageCode } from '../i18n/types';

export interface WorldClockCity {
  city: string;
  region: string;
  timeZone: string;
}

export const WORLD_CLOCK_CITIES: WorldClockCity[] = [
  { city: 'Mumbai', region: 'IN', timeZone: 'Asia/Kolkata' },
  { city: 'London', region: 'UK', timeZone: 'Europe/London' },
  { city: 'New York', region: 'US', timeZone: 'America/New_York' },
  { city: 'Los Angeles', region: 'US', timeZone: 'America/Los_Angeles' },
  { city: 'Dubai', region: 'AE', timeZone: 'Asia/Dubai' },
  { city: 'Singapore', region: 'SG', timeZone: 'Asia/Singapore' },
  { city: 'Tokyo', region: 'JP', timeZone: 'Asia/Tokyo' },
  { city: 'Sydney', region: 'AU', timeZone: 'Australia/Sydney' },
];

function getLocaleTag(lang: LanguageCode = 'en'): string {
  return LANGUAGE_META[lang]?.bcp47 || 'en-US';
}

export function getVisitorTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function formatLiveClock(
  date: Date,
  useUtc: boolean,
  lang: LanguageCode = 'en'
): {
  weekday: string;
  dateText: string;
  timeText: string;
  zoneLabel: string;
} {
  const timeZone = useUtc ? 'UTC' : getVisitorTimeZone();
  const locale = getLocaleTag(lang);

  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    timeZone,
  }).format(date);

  const dateText = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone,
  }).format(date);

  const timeText = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone,
  }).format(date);

  const zoneParts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'short',
  }).formatToParts(date);
  const shortZone = zoneParts.find((p) => p.type === 'timeZoneName')?.value || timeZone;

  return {
    weekday,
    dateText,
    timeText,
    zoneLabel: useUtc ? 'UTC' : `${timeZone} (${shortZone})`,
  };
}

export function formatCityClock(
  date: Date,
  timeZone: string,
  lang: LanguageCode = 'en'
): {
  time: string;
  day: string;
  tzShort: string;
} {
  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(date);

  const day = new Intl.DateTimeFormat(getLocaleTag(lang), {
    weekday: 'short',
    timeZone,
  }).format(date);

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'short',
  }).formatToParts(date);
  const tzShort = parts.find((p) => p.type === 'timeZoneName')?.value || '';

  return { time, day, tzShort };
}

export function formatPublicationTimestamp(
  isoString: string,
  useUtc: boolean,
  lang: LanguageCode = 'en'
): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;

  const timeZone = useUtc ? 'UTC' : getVisitorTimeZone();
  return new Intl.DateTimeFormat(getLocaleTag(lang), {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
    timeZoneName: 'short',
  }).format(parsed);
}

export function formatRelativeTime(
  isoString: string,
  nowMs: number = Date.now(),
  lang: LanguageCode = 'en'
): string {
  const target = Date.parse(isoString);
  if (Number.isNaN(target)) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - target) / 1000));
  if (diffSec < 60) {
    if (lang === 'hi') return 'अभी-अभी';
    if (lang === 'mr') return 'आत्ताच';
    return 'Just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    if (lang === 'hi') return `${diffMin} मिनट पहले`;
    if (lang === 'mr') return `${diffMin} मिनिटांपूर्वी`;
    return `${diffMin} ${diffMin === 1 ? 'minute' : 'minutes'} ago`;
  }
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) {
    if (lang === 'hi') return `${diffHrs} घंटे पहले`;
    if (lang === 'mr') return `${diffHrs} तासांपूर्वी`;
    return `${diffHrs} ${diffHrs === 1 ? 'hour' : 'hours'} ago`;
  }
  const diffDays = Math.floor(diffHrs / 24);
  if (lang === 'hi') return `${diffDays} दिन पहले`;
  if (lang === 'mr') return `${diffDays} दिवसांपूर्वी`;
  return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
}

export function getArticleFreshnessLabel(
  isoString: string,
  nowMs: number = Date.now(),
  lang: LanguageCode = 'en'
): string {
  const target = Date.parse(isoString);
  if (Number.isNaN(target)) {
    return lang === 'hi' ? 'समय असत्यापित' : lang === 'mr' ? 'वेळ असत्यापित' : 'Timestamp unverified';
  }
  const ageMs = nowMs - target;
  if (ageMs < 0) {
    return lang === 'hi' ? 'निर्धारित' : lang === 'mr' ? 'नियोजित' : 'Scheduled';
  }
  const ageHours = ageMs / (60 * 60 * 1000);
  if (ageHours < 6) {
    return lang === 'hi' ? 'ताज़ा (<6घं)' : lang === 'mr' ? 'ताजी (<6ता)' : 'Fresh (<6h)';
  }
  if (ageHours < 24) {
    return lang === 'hi' ? 'आज (<24घं)' : lang === 'mr' ? 'आज (<24ता)' : 'Today (<24h)';
  }
  if (ageHours < 48) {
    return lang === 'hi' ? 'हाल ही में (1–2दि)' : lang === 'mr' ? 'अलीकडील (1–2दि)' : 'Recent (1–2d)';
  }
  const ageDays = Math.floor(ageHours / 24);
  if (lang === 'hi') return `पुराना लेख (${ageDays} दिन पहले)`;
  if (lang === 'mr') return `मागील लेख (${ageDays} दिवसांपूर्वी)`;
  return `Older article (${ageDays}d ago)`;
}
