import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  FileCheck2,
  History,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { DailyBriefingResponse } from '../../server/types';
import { AppRoute, EditorialDraft } from '../types/editorial';
import { routeToUrl } from '../utils/routes';
import { syncLiveNewsSchema } from '../utils/seo';
import { trackCtaClick } from '../utils/thirdPartyScripts';
import { formatPublicationTimestamp, getArticleFreshnessLabel } from '../utils/timeFormat';
import { LanguageCode, pickLang, useI18n } from '../i18n/index';

interface WorldIn60SecondsFeatureProps {
  mode: 'section' | 'page';
  briefing: DailyBriefingResponse | null;
  history: DailyBriefingResponse[];
  loading: boolean;
  useUtc: boolean;
  countryPref: string;
  categoryPref: string;
  countPref: number;
  onChangeCountry: (country: string) => void;
  onChangeCategory: (category: string) => void;
  onChangeCount: (count: number) => void;
  onGenerate: () => void;
  onSelectHistoryItem: (item: DailyBriefingResponse) => void;
  onClearHistory: () => void;
  onSaveDraft: (draft: EditorialDraft) => void;
  savedDraftUrls: string[];
  onNavigate: (route: AppRoute) => void;
}

const COUNTRY_PREFS = [
  'All Countries',
  'India',
  'United States',
  'United Kingdom',
  'Global',
  'Australia',
  'Japan',
  'Germany',
  'France',
  'Canada',
];

const CATEGORY_PREFS = [
  'All Categories',
  'World',
  'India',
  'Technology',
  'Artificial Intelligence',
  'Business',
  'Science',
  'Space',
  'Entertainment',
  'Climate',
];

function getCountryPrefLabel(c: string, lang: LanguageCode): string {
  const map: Record<string, [string, string]> = {
    'All Countries': ['सभी देश', 'सर्व देश'],
    India: ['भारत', 'भारत'],
    'United States': ['संयुक्त राज्य अमेरिका', 'अमेरिका'],
    'United Kingdom': ['यूनाइटेड किंगडम', 'युनायटेड किंगडम'],
    Global: ['वैश्विक', 'जागतिक'],
    Australia: ['ऑस्ट्रेलिया', 'ऑस्ट्रेलिया'],
    Japan: ['जापान', 'जपान'],
    Germany: ['जर्मनी', 'जर्मनी'],
    France: ['फ्रांस', 'फ्रान्स'],
    Canada: ['कनाडा', 'कॅनडा'],
  };
  if (lang === 'en') return c;
  return lang === 'hi' ? map[c]?.[0] ?? c : map[c]?.[1] ?? c;
}

function getCategoryPrefLabel(c: string, lang: LanguageCode): string {
  const map: Record<string, [string, string]> = {
    'All Categories': ['सभी श्रेणियाँ', 'सर्व विभाग'],
    World: ['विश्व', 'जग'],
    India: ['भारत', 'भारत'],
    Technology: ['प्रौद्योगिकी', 'तंत्रज्ञान'],
    'Artificial Intelligence': ['आर्टिफिशियल इंटेलिजेंस', 'कृत्रिम बुद्धिमत्ता (AI)'],
    Business: ['व्यापार', 'व्यवसाय'],
    Science: ['विज्ञान', 'विज्ञान'],
    Space: ['अंतरिक्ष', 'अंतराळ'],
    Entertainment: ['मनोरंजन', 'मनोरंजन'],
    Climate: ['जलवायु', 'हवामान'],
  };
  if (lang === 'en') return c;
  return lang === 'hi' ? map[c]?.[0] ?? c : map[c]?.[1] ?? c;
}

export const WorldIn60SecondsFeature: React.FC<WorldIn60SecondsFeatureProps> = ({
  mode,
  briefing,
  history,
  loading,
  useUtc,
  countryPref,
  categoryPref,
  countPref,
  onChangeCountry,
  onChangeCategory,
  onChangeCount,
  onGenerate,
  onSelectHistoryItem,
  onClearHistory,
  onSaveDraft,
  savedDraftUrls,
  onNavigate,
}) => {
  const { lang, meta, t } = useI18n();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [audioStatus, setAudioStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [activeSpokenIndex, setActiveSpokenIndex] = useState<number | null>(null);
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  const [showHistory, setShowHistory] = useState(mode === 'page');

  const queueCancelledRef = useRef(false);

  useEffect(() => {
    if (!speechSupported) return;
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      const langPrefix = meta.inLanguage.toLowerCase();
      const matchingLang = available.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
      const englishFallback = available.filter((v) => v.lang.toLowerCase().startsWith('en'));
      const list =
        matchingLang.length > 0
          ? matchingLang
          : englishFallback.length > 0
          ? englishFallback
          : available;
      setVoices(list);
      setSelectedVoiceUri((prev) => {
        if (prev && list.some((v) => v.voiceURI === prev)) return prev;
        return list[0]?.voiceURI || '';
      });
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [speechSupported, meta.inLanguage]);

  const stopAudio = () => {
    queueCancelledRef.current = true;
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setAudioStatus('idle');
    setActiveSpokenIndex(null);
  };

  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  // Reset audio if briefing changes
  useEffect(() => {
    stopAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [briefing?.id]);

  useEffect(() => {
    if (mode !== 'page' || !briefing) return;
    if (briefing.aiAvailable && !briefing.fallbackMode && briefing.stories.length > 0) {
      syncLiveNewsSchema(
        briefing.stories.map((story) => ({
          headline: story.headline,
          url: story.sourceUrl,
          datePublished: story.publishedAt || briefing.generatedAt,
          publisher: story.sourceName,
          section: story.category,
          description: story.summary,
        })),
        lang
      );
    } else if (briefing.fallbackArticles && briefing.fallbackArticles.length > 0) {
      syncLiveNewsSchema(
        briefing.fallbackArticles.map((art) => ({
          headline: art.title,
          url: art.url,
          datePublished: art.publishedAt,
          publisher: art.publisher,
          section: art.category,
          description: art.summary,
        })),
        lang
      );
    } else {
      syncLiveNewsSchema(null, lang);
    }
    return () => {
      syncLiveNewsSchema(null, lang);
    };
  }, [mode, briefing, lang]);

  const speakSegments = useMemo(() => {
    if (!briefing) return [];
    const speakLang = briefing.language || lang;
    if (briefing.aiAvailable && !briefing.fallbackMode && briefing.stories.length > 0) {
      return [
        {
          index: -1,
          text: pickLang(
            speakLang,
            `Your World in 60 Seconds for ${briefing.briefingDate}. ${briefing.overview}`,
            `60 सेकंड में दुनिया, ${briefing.briefingDate}। ${briefing.overview}`,
            `६० सेकंदांत जग, ${briefing.briefingDate}. ${briefing.overview}`
          ),
        },
        ...briefing.stories.map((s, idx) => ({
          index: idx,
          text: pickLang(
            speakLang,
            `Story ${idx + 1}: ${s.headline}. ${s.summary} Why this matters: ${s.whyItMatters}`,
            `समाचार ${idx + 1}: ${s.headline}। ${s.summary} यह क्यों महत्वपूर्ण है: ${s.whyItMatters}`,
            `बातमी ${idx + 1}: ${s.headline}. ${s.summary} हे का महत्त्वाचे आहे: ${s.whyItMatters}`
          ),
        })),
      ];
    }
    if (briefing.fallbackArticles && briefing.fallbackArticles.length > 0) {
      return [
        {
          index: -1,
          text: pickLang(
            speakLang,
            `Verified live RSS headlines for ${briefing.countryPreference}, ${briefing.categoryPreference}.`,
            `${getCountryPrefLabel(briefing.countryPreference, 'hi')}, ${getCategoryPrefLabel(briefing.categoryPreference, 'hi')} के सत्यापित लाइव RSS समाचार।`,
            `${getCountryPrefLabel(briefing.countryPreference, 'mr')}, ${getCategoryPrefLabel(briefing.categoryPreference, 'mr')} साठी पडताळलेले थेट RSS मथळे.`
          ),
        },
        ...briefing.fallbackArticles.map((article, idx) => ({
          index: idx,
          text: pickLang(
            speakLang,
            `Headline ${idx + 1} from ${article.publisher}: ${article.title}. ${article.summary}`,
            `${article.publisher} से सुर्खी ${idx + 1}: ${article.title}। ${article.summary}`,
            `${article.publisher} कडून मथळा ${idx + 1}: ${article.title}. ${article.summary}`
          ),
        })),
      ];
    }
    return [];
  }, [briefing, lang]);

  const handlePlay = () => {
    if (!speechSupported || speakSegments.length === 0) return;

    if (audioStatus === 'paused') {
      window.speechSynthesis.resume();
      setAudioStatus('playing');
      return;
    }

    window.speechSynthesis.cancel();
    queueCancelledRef.current = false;
    setAudioStatus('playing');

    const chosenVoice = voices.find((v) => v.voiceURI === selectedVoiceUri) || null;

    const speakNext = (pos: number) => {
      if (queueCancelledRef.current || pos >= speakSegments.length) {
        setAudioStatus('idle');
        setActiveSpokenIndex(null);
        return;
      }

      const seg = speakSegments[pos];
      setActiveSpokenIndex(seg.index);
      const utter = new SpeechSynthesisUtterance(seg.text);
      utter.lang = chosenVoice?.lang || meta.bcp47;
      if (chosenVoice) utter.voice = chosenVoice;
      utter.rate = playbackRate;
      utter.onend = () => {
        if (!queueCancelledRef.current) {
          speakNext(pos + 1);
        }
      };
      utter.onerror = () => {
        setAudioStatus('idle');
        setActiveSpokenIndex(null);
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext(0);
  };

  const handlePause = () => {
    if (!speechSupported || audioStatus !== 'playing') return;
    window.speechSynthesis.pause();
    setAudioStatus('paused');
  };

  const visibleStories =
    mode === 'section' ? (briefing?.stories ?? []).slice(0, 6) : briefing?.stories ?? [];
  const briefingHref = routeToUrl({ view: 'briefing' }, lang);

  return (
    <section
      id="world-in-60-seconds"
      aria-label={t.briefing.kicker}
      className={mode === 'page' ? 'mx-auto max-w-[1200px] px-4 sm:px-6 py-10' : 'mx-auto max-w-[1200px] px-4 sm:px-6 py-12'}
    >
      <div className="rounded-2xl border border-slate-200 bg-[#0b1324] text-white p-6 sm:p-8">
        {/* Header Row */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-white/10 pb-6 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{t.briefing.kicker}</span>
            </div>
            {mode === 'page' ? (
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {t.briefing.title}
              </h1>
            ) : (
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {t.briefing.title}
              </h2>
            )}
            <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
              {t.briefing.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowHistory((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              <span>
                {pickLang(lang, 'History', 'इतिहास', 'इतिहास')} ({history.length})
              </span>
            </button>

            {mode === 'section' && (
              <a
                href={briefingHref}
                onClick={(e) => {
                  trackCtaClick({
                    ctaName: 'open_60s_page',
                    ctaLocation: 'world_in_60s',
                    destination: briefingHref,
                  });
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onNavigate({ view: 'briefing' });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <span>{pickLang(lang, 'Dedicated Page', 'पूर्ण पृष्ठ', 'स्वतंत्र पृष्ठ')}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              onClick={() => {
                trackCtaClick({ ctaName: 'generate_60s_briefing', ctaLocation: 'world_in_60s' });
                onGenerate();
              }}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{loading ? t.briefing.generatingBtn : t.briefing.generateBtn}</span>
            </button>
          </div>
        </div>

        {/* Country, Category & Story Count Preferences */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 mb-6 rounded-xl border border-white/10 bg-[#13203b]/60 p-4">
          <label className="text-xs text-slate-300">
            <span className="block text-[11px] text-slate-400 mb-1">{t.briefing.countryLabel}</span>
            <select
              value={countryPref}
              onChange={(e) => onChangeCountry(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0b1324] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              {COUNTRY_PREFS.map((c) => (
                <option key={c} value={c}>
                  {getCountryPrefLabel(c, lang)}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-300">
            <span className="block text-[11px] text-slate-400 mb-1">{t.briefing.categoryLabel}</span>
            <select
              value={categoryPref}
              onChange={(e) => onChangeCategory(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0b1324] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              {CATEGORY_PREFS.map((c) => (
                <option key={c} value={c}>
                  {getCategoryPrefLabel(c, lang)}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-300">
            <span className="block text-[11px] text-slate-400 mb-1">{t.briefing.countLabel}</span>
            <select
              value={countPref}
              onChange={(e) => onChangeCount(Number(e.target.value))}
              className="w-full rounded-lg border border-white/15 bg-[#0b1324] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              <option value={5}>5 {t.briefing.storiesUnit}</option>
              <option value={7}>7 {t.briefing.storiesUnit}</option>
              <option value={10}>10 {t.briefing.storiesUnit}</option>
            </select>
          </label>
        </div>

        {/* Daily Briefing History Panel */}
        {showHistory && (
          <div className="mb-6 rounded-xl border border-white/10 bg-[#060b16] p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                {t.briefing.historyTitle}
              </h3>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  {t.briefing.clearHistoryBtn}
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-slate-400">
                {pickLang(
                  lang,
                  'No past briefings stored yet. Generated briefings are saved here automatically.',
                  'अभी कोई पिछला सारांश सहेजा नहीं गया है। तैयार किए गए सारांश स्वतः यहाँ सहेजे जाते हैं।',
                  'अद्याप कोणताही मागील सारांश साठवलेला नाही. तयार केलेले सारांश येथे आपोआप साठवले जातात.'
                )}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectHistoryItem(item)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      briefing?.id === item.id
                        ? 'border-blue-500 bg-blue-600/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-semibold">
                      {item.briefingDate} · {item.stories.length} {t.briefing.storiesUnit}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {getCountryPrefLabel(item.countryPreference, lang)} / {getCategoryPrefLabel(item.categoryPreference, lang)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && (
          <div className="space-y-4">
            <div className="h-16 rounded-xl bg-white/5 animate-pulse" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-44 rounded-xl bg-white/5 animate-pulse" />
              ))}
            </div>
          </div>
        )}

        {/* Empty / Prompt State */}
        {!briefing && !loading && (
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-slate-300">
            {t.briefing.emptyPrompt}
          </div>
        )}

        {/* Error / Unavailable AI State + Verified RSS Fallback Mode */}
        {briefing && !loading && (!briefing.aiAvailable || briefing.fallbackMode || Boolean(briefing.errorMessage)) && (
          <div className="space-y-6">
            <div role="alert" className="rounded-xl border border-amber-400/30 bg-amber-950/30 p-5 text-sm text-amber-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">
                  {briefing.fallbackArticles && briefing.fallbackArticles.length > 0
                    ? t.briefing.fallbackBadge
                    : pickLang(lang, '60-Second Briefing Unavailable', '60-सेकंड सारांश अनुपलब्ध', '६०-सेकंद सारांश अनुपलब्ध')}
                </p>
                <p className="mt-1 text-xs text-amber-200/90">
                  {briefing.errorMessage ||
                    t.briefing.translatedSummaryNotice}
                </p>
              </div>
              <button
                type="button"
                onClick={onGenerate}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 shrink-0 self-start sm:self-auto cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.common.retry}</span>
              </button>
            </div>

            {briefing.fallbackArticles && briefing.fallbackArticles.length > 0 ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#13203b]/80 px-4 py-3 text-xs text-slate-200">
                  <span className="font-semibold text-slate-100">
                    {t.briefing.fallbackBadge} · {getCountryPrefLabel(briefing.countryPreference, lang)} · {getCategoryPrefLabel(briefing.categoryPreference, lang)} ({briefing.fallbackArticles.length} {t.briefing.storiesUnit})
                  </span>
                  <span className="text-slate-300">
                    {formatPublicationTimestamp(briefing.generatedAt, useUtc, lang)}
                  </span>
                </div>

                {briefing.note && (
                  <p className="text-xs text-slate-300">{briefing.note}</p>
                )}

                {/* Browser Text-to-Speech Audio Controls in Fallback Mode */}
                <div className="rounded-xl border border-white/15 bg-[#13203b] p-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Volume2 className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-semibold text-white mr-1">{t.briefing.listenTitle}:</span>

                    {!speechSupported ? (
                      <span className="text-xs text-slate-400">
                        {t.briefing.speechUnsupported}
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            trackCtaClick({ ctaName: 'play_audio_briefing', ctaLocation: 'world_in_60s' });
                            handlePlay();
                          }}
                          disabled={audioStatus === 'playing'}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{audioStatus === 'paused' ? t.briefing.resumeBtn : t.briefing.playBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handlePause}
                          disabled={audioStatus !== 'playing'}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                        >
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.briefing.pauseBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={stopAudio}
                          disabled={audioStatus === 'idle'}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                        >
                          <Square className="h-3 w-3" aria-hidden="true" />
                          <span>{t.briefing.stopBtn}</span>
                        </button>
                      </>
                    )}
                  </div>

                  {speechSupported && (
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="flex items-center gap-1.5 text-slate-300">
                        <span>{t.briefing.voiceLabel}:</span>
                        <select
                          aria-label={t.briefing.voiceLabel}
                          value={selectedVoiceUri}
                          onChange={(e) => setSelectedVoiceUri(e.target.value)}
                          className="max-w-[180px] rounded border border-white/15 bg-[#0b1324] px-2 py-1 text-xs text-white focus:outline-none"
                        >
                          {voices.length === 0 ? (
                            <option value="">{pickLang(lang, 'Default System Voice', 'सिस्टम आवाज़', 'सिस्टम आवाज')}</option>
                          ) : (
                            voices.map((v) => (
                              <option key={v.voiceURI} value={v.voiceURI}>
                                {v.name} ({v.lang})
                              </option>
                            ))
                          )}
                        </select>
                      </label>

                      <label className="flex items-center gap-1.5 text-slate-300">
                        <span>{t.briefing.speedLabel}:</span>
                        <select
                          aria-label={t.briefing.speedLabel}
                          value={playbackRate}
                          onChange={(e) => setPlaybackRate(Number(e.target.value))}
                          className="rounded border border-white/15 bg-[#0b1324] px-2 py-1 text-xs text-white focus:outline-none"
                        >
                          <option value={0.85}>0.85x</option>
                          <option value={1}>1.0x</option>
                          <option value={1.25}>1.25x</option>
                          <option value={1.5}>1.5x</option>
                        </select>
                      </label>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {(mode === 'section'
                    ? briefing.fallbackArticles.slice(0, 6)
                    : briefing.fallbackArticles
                  ).map((article, idx) => {
                    const alreadySaved = savedDraftUrls.includes(article.url);
                    const isSpeakingThis = activeSpokenIndex === idx;
                    return (
                      <article
                        key={article.id || article.url + idx}
                        className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                          isSpeakingThis
                            ? 'border-blue-400 bg-blue-950/40'
                            : 'border-white/10 bg-[#13203b]/80'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                            <span>
                              <span className="font-mono-tabular font-semibold text-blue-400">
                                {String(idx + 1).padStart(2, '0')}
                              </span>{' '}
                              · RSS · {article.category} · {article.countryTag}
                            </span>
                            <span>
                              <time dateTime={article.publishedAt}>
                                {formatPublicationTimestamp(article.publishedAt, useUtc, lang)}
                              </time>{' '}
                              · {getArticleFreshnessLabel(article.publishedAt, Date.now(), lang)}
                            </span>
                          </div>

                          <h3 className="font-display text-lg font-semibold text-white leading-snug">
                            {article.title}
                          </h3>

                          <p className="text-xs leading-relaxed text-slate-200">{article.summary}</p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${article.publisher}: ${article.title}`}
                            className="inline-flex items-center gap-1 font-medium text-blue-400 hover:underline"
                          >
                            <span>{article.publisher}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>

                          <button
                            type="button"
                            disabled={alreadySaved}
                            onClick={() =>
                              onSaveDraft({
                                id: `draft-${Date.now()}-${idx}`,
                                headline: article.title,
                                category: article.category,
                                summary: article.summary,
                                whyItMatters: `Verified RSS dispatch from ${article.publisher}.`,
                                sourceName: article.publisher,
                                sourceUrl: article.url,
                                createdAt: new Date().toISOString(),
                                status: 'pending-human-review',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-white/20 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                          >
                            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{alreadySaved ? t.briefing.savedDraftBtn : t.briefing.saveToDraftsBtn}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-white/5 p-5 text-xs text-slate-300">
                {pickLang(
                  lang,
                  `0 verified matching stories found for ${briefing.countryPreference} · ${briefing.categoryPreference}. Try broadening the country or category filter above.`,
                  `${getCountryPrefLabel(briefing.countryPreference, 'hi')} · ${getCategoryPrefLabel(briefing.categoryPreference, 'hi')} के लिए 0 सत्यापित समाचार मिले। कृपया ऊपर फ़िल्टर व्यापक करें।`,
                  `${getCountryPrefLabel(briefing.countryPreference, 'mr')} · ${getCategoryPrefLabel(briefing.categoryPreference, 'mr')} साठी ० पडताळलेल्या बातम्या आढळल्या. कृपया वरील फिल्टर बदला.`
                )}
              </div>
            )}
          </div>
        )}

        {/* Active Briefing + Audio Player */}
        {briefing && !loading && briefing.aiAvailable && !briefing.fallbackMode && !briefing.errorMessage && briefing.stories.length > 0 && (
          <div className="space-y-6">
            {/* Metadata & AI Label */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-400/25 bg-blue-950/40 px-4 py-3 text-xs text-slate-200">
              <span className="font-semibold text-blue-300">
                {t.briefing.aiReadyBadge} · {getCountryPrefLabel(briefing.countryPreference, lang)} · {getCategoryPrefLabel(briefing.categoryPreference, lang)} ({briefing.stories.length} {t.briefing.storiesUnit})
              </span>
              <span className="text-slate-300">
                {briefing.briefingDate} · {formatPublicationTimestamp(briefing.generatedAt, useUtc, lang)}
              </span>
            </div>

            {briefing.note && (
              <p className="text-xs text-slate-400">{briefing.note}</p>
            )}

            <p className="text-[11px] text-slate-400">{t.briefing.aiSummaryNote}</p>

            {/* Browser Text-to-Speech Audio Controls */}
            <div className="rounded-xl border border-white/15 bg-[#13203b] p-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <Volume2 className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-white mr-1">{t.briefing.listenTitle}:</span>

                {!speechSupported ? (
                  <span className="text-xs text-slate-400">
                    {t.briefing.speechUnsupported}
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        trackCtaClick({ ctaName: 'play_audio_briefing', ctaLocation: 'world_in_60s' });
                        handlePlay();
                      }}
                      disabled={audioStatus === 'playing'}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{audioStatus === 'paused' ? t.briefing.resumeBtn : t.briefing.playBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePause}
                      disabled={audioStatus !== 'playing'}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                    >
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.briefing.pauseBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={stopAudio}
                      disabled={audioStatus === 'idle'}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                    >
                      <Square className="h-3 w-3" aria-hidden="true" />
                      <span>{t.briefing.stopBtn}</span>
                    </button>
                  </>
                )}
              </div>

              {speechSupported && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 text-slate-300">
                    <span>{t.briefing.voiceLabel}:</span>
                    <select
                      aria-label={t.briefing.voiceLabel}
                      value={selectedVoiceUri}
                      onChange={(e) => setSelectedVoiceUri(e.target.value)}
                      className="max-w-[180px] rounded border border-white/15 bg-[#0b1324] px-2 py-1 text-xs text-white focus:outline-none"
                    >
                      {voices.length === 0 ? (
                        <option value="">{pickLang(lang, 'Default System Voice', 'सिस्टम आवाज़', 'सिस्टम आवाज')}</option>
                      ) : (
                        voices.map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name} ({v.lang})
                          </option>
                        ))
                      )}
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5 text-slate-300">
                    <span>{t.briefing.speedLabel}:</span>
                    <select
                      aria-label={t.briefing.speedLabel}
                      value={playbackRate}
                      onChange={(e) => setPlaybackRate(Number(e.target.value))}
                      className="rounded border border-white/15 bg-[#0b1324] px-2 py-1 text-xs text-white focus:outline-none"
                    >
                      <option value={0.85}>0.85x</option>
                      <option value={1}>1.0x</option>
                      <option value={1.25}>1.25x</option>
                      <option value={1.5}>1.5x</option>
                    </select>
                  </label>
                </div>
              )}
            </div>

            {/* Spoken / Reading Overview */}
            <div
              className={`rounded-xl border p-4 transition-colors ${
                activeSpokenIndex === -1
                  ? 'border-blue-400 bg-blue-950/50'
                  : 'border-white/10 bg-white/5'
              }`}
            >
              <p className="text-base leading-relaxed text-slate-100">{briefing.overview}</p>
            </div>

            {/* 5-10 Story Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {visibleStories.map((story, idx) => {
                const alreadySaved = savedDraftUrls.includes(story.sourceUrl);
                const isSpeakingThis = activeSpokenIndex === idx;
                return (
                  <article
                    key={story.sourceUrl + idx}
                    className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                      isSpeakingThis
                        ? 'border-blue-400 bg-blue-950/40'
                        : 'border-white/10 bg-[#13203b]/80'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <span>
                          <span className="font-mono-tabular font-semibold text-blue-400">
                            {String(idx + 1).padStart(2, '0')}
                          </span>{' '}
                          · {story.category} · {story.countryTag}
                        </span>
                        <span>
                          <time dateTime={story.publishedAt}>
                            {formatPublicationTimestamp(story.publishedAt, useUtc, lang)}
                          </time>{' '}
                          · {getArticleFreshnessLabel(story.publishedAt, Date.now(), lang)}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-semibold text-white leading-snug">
                        {story.headline}
                      </h3>

                      <p className="text-xs leading-relaxed text-slate-200">{story.summary}</p>

                      <p className="text-xs leading-relaxed text-slate-300">
                        <strong className="text-white">
                          {pickLang(lang, 'Why this matters:', 'यह क्यों महत्वपूर्ण है:', 'हे का महत्त्वाचे आहे:')}
                        </strong>{' '}
                        {story.whyItMatters}
                      </p>

                      <p className="text-[11px] leading-relaxed text-slate-400">
                        <strong className="text-slate-300">
                          {pickLang(lang, 'What happens next:', 'आगे क्या होगा:', 'पुढे काय होईल:')}
                        </strong>{' '}
                        {story.whatHappensNext}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <a
                        href={story.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${story.sourceName}: ${story.headline}`}
                        className="inline-flex items-center gap-1 font-medium text-blue-400 hover:underline"
                      >
                        <span>{story.sourceName}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>

                      <button
                        type="button"
                        disabled={alreadySaved}
                        onClick={() =>
                          onSaveDraft({
                            id: `draft-${Date.now()}-${idx}`,
                            headline: story.headline,
                            category: story.category,
                            summary: story.summary,
                            whyItMatters: story.whyItMatters,
                            sourceName: story.sourceName,
                            sourceUrl: story.sourceUrl,
                            createdAt: new Date().toISOString(),
                            status: 'pending-human-review',
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-white/20 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                      >
                        <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{alreadySaved ? t.briefing.savedDraftBtn : t.briefing.saveToDraftsBtn}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {mode === 'section' && briefing.stories.length > 6 && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'briefing' })}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  <span>
                    {pickLang(
                      lang,
                      `View all ${briefing.stories.length} stories on the 60-Second Briefing page`,
                      `60-सेकंड सारांश पृष्ठ पर सभी ${briefing.stories.length} समाचार देखें`,
                      `६०-सेकंद सारांश पृष्ठावर सर्व ${briefing.stories.length} बातम्या पहा`
                    )}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
