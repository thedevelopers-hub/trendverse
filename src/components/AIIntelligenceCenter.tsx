import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Cpu } from 'lucide-react';
import { LiveNewsItem } from '../../server/types';
import { AppRoute, Article } from '../types/editorial';
import {
  AI_TOOL_CATEGORIES,
  AIToolCategory,
} from '../data/aiDirectory';
import { getLocalizedAiModels, getLocalizedAiTools, getLocalizedArticles } from '../data/localizedContent';
import { pickLang, useI18n } from '../i18n/index';
import { LanguageCode } from '../i18n/types';
import { formatPublicationTimestamp } from '../utils/timeFormat';
import { routeToUrl } from '../utils/routes';
import { trackOutboundSourceClick } from '../utils/thirdPartyScripts';

interface AIIntelligenceCenterProps {
  mode?: 'section' | 'page';
  newsItems: LiveNewsItem[];
  articles: Article[];
  useUtc: boolean;
  onNavigate: (route: AppRoute) => void;
}

type AITab = 'news' | 'tools' | 'models' | 'learning';

function getAiCatLabel(cat: AIToolCategory, lang: LanguageCode): string {
  if (lang === 'en') return cat;
  const hiMap: Record<AIToolCategory, string> = {
    Writing: 'लेखन',
    'Image Generation': 'छवि निर्माण',
    'Video Generation': 'वीडियो निर्माण',
    Audio: 'ऑडियो',
    Coding: 'कोडिंग',
    Research: 'अनुसंधान',
    Productivity: 'उत्पादकता',
  };
  const mrMap: Record<AIToolCategory, string> = {
    Writing: 'लेखन',
    'Image Generation': 'प्रतिमा निर्मिती',
    'Video Generation': 'व्हिडिओ निर्मिती',
    Audio: 'ऑडिओ',
    Coding: 'कोडिंग',
    Research: 'संशोधन',
    Productivity: 'उत्पादकता',
  };
  return lang === 'hi' ? hiMap[cat] : mrMap[cat];
}

export const AIIntelligenceCenter: React.FC<AIIntelligenceCenterProps> = ({
  mode = 'section',
  newsItems,
  articles,
  useUtc,
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  const [activeTab, setActiveTab] = useState<AITab>('news');
  const [toolCat, setToolCat] = useState<'All' | AIToolCategory>('All');

  const localizedTools = useMemo(() => getLocalizedAiTools(lang), [lang]);
  const localizedModels = useMemo(() => getLocalizedAiModels(lang), [lang]);
  const localizedArticles = useMemo(() => getLocalizedArticles(lang, articles), [lang, articles]);

  const aiNews = useMemo(() => {
    const exact = newsItems.filter(
      (item) =>
        item.category === 'Artificial Intelligence' ||
        item.category === 'Technology' ||
        /\bai\b|artificial intelligence|machine learning|llm|gemini|model/i.test(item.title)
    );
    return exact.slice(0, 6);
  }, [newsItems]);

  const filteredTools = useMemo(() => {
    if (toolCat === 'All') return localizedTools;
    return localizedTools.filter((tool) => tool.category === toolCat);
  }, [toolCat, localizedTools]);

  const learningArticles = useMemo(() => {
    return localizedArticles.filter(
      (a) => a.category === 'technology-ai' || a.category === 'science-space'
    );
  }, [localizedArticles]);

  return (
    <section
      id="ai-intelligence-center"
      aria-label={t.aiCenter.kicker}
      className="bg-slate-50 border-y border-slate-200 py-14"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-5 mb-7">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1.5">
              <Cpu className="h-4 w-4" aria-hidden="true" />
              <span>{t.aiCenter.kicker}</span>
            </div>
            {mode === 'page' ? (
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
                {t.aiCenter.title}
              </h1>
            ) : (
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
                {t.aiCenter.title}
              </h2>
            )}
            <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">{t.aiCenter.subtitle}</p>
          </div>

          <div
            role="tablist"
            aria-label={t.aiCenter.kicker}
            className="flex flex-wrap gap-1.5 rounded-xl bg-slate-200/70 p-1"
          >
            {[
              { id: 'news' as const, label: t.aiCenter.tabNews },
              { id: 'tools' as const, label: t.aiCenter.tabTools },
              { id: 'models' as const, label: t.aiCenter.tabModels },
              { id: 'learning' as const, label: t.aiCenter.tabLearning },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Section A: Latest AI News */}
        {activeTab === 'news' && (
          <div>
            {aiNews.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                {t.aiCenter.emptyNews}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {aiNews.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-500 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                        <span className="font-semibold text-blue-600">{item.publisher}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-slate-900 leading-snug">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackOutboundSourceClick({
                              publisher: item.publisher,
                              destinationUrl: item.url,
                              location: 'ai_center_news',
                              contentCategory: 'technology-ai',
                              lang,
                            })
                          }
                          className="hover:text-blue-600"
                        >
                          {item.title}
                        </a>
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-3">{item.summary}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                      <time dateTime={item.publishedAt}>
                        {formatPublicationTimestamp(item.publishedAt, useUtc, lang)}
                      </time>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackOutboundSourceClick({
                            publisher: item.publisher,
                            destinationUrl: item.url,
                            location: 'ai_center_news_source',
                            contentCategory: 'technology-ai',
                            lang,
                          })
                        }
                        aria-label={`${t.common.sourceLabel}: ${item.title}`}
                        className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
                      >
                        <span>{t.common.sourceLabel}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Section B: AI Tools Directory */}
        {activeTab === 'tools' && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setToolCat('All')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  toolCat === 'All'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.common.all}
              </button>
              {AI_TOOL_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setToolCat(c)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    toolCat === c
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {getAiCatLabel(c, lang)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTools.map((tool) => (
                <div
                  key={tool.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="text-xs text-slate-600 mb-1.5">
                      <span className="font-semibold text-blue-600">{tool.displayCategory}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{tool.provider}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{tool.name}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{tool.summary}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-600">
                      {t.aiCenter.verifiedPrefix}: {tool.lastVerified}
                    </span>
                    <a
                      href={tool.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackOutboundSourceClick({
                          publisher: tool.provider,
                          destinationUrl: tool.officialUrl,
                          location: 'ai_center_directory',
                          contentCategory: 'technology-ai',
                          lang,
                        })
                      }
                      aria-label={`${t.aiCenter.visitOfficial}: ${tool.name}`}
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                    >
                      <span>{t.aiCenter.visitOfficial}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section C: AI Model Comparison */}
        {activeTab === 'models' && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3.5">{t.aiCenter.modelCol}</th>
                  <th className="px-4 py-3.5">{t.aiCenter.providerCol}</th>
                  <th className="px-4 py-3.5">{t.aiCenter.capabilitiesCol}</th>
                  <th className="px-4 py-3.5">{t.aiCenter.documentation}</th>
                  <th className="px-4 py-3.5">{t.aiCenter.pricing}</th>
                  <th className="px-4 py-3.5">{t.aiCenter.verifiedPrefix}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {localizedModels.map((row) => (
                  <tr key={row.modelName} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {row.modelName}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">{row.provider}</td>
                    <td className="px-4 py-3.5 text-slate-600 max-w-md">{row.capabilities}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <a
                        href={row.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackOutboundSourceClick({
                            publisher: row.provider,
                            destinationUrl: row.officialUrl,
                            location: 'ai_center_model_docs',
                            contentCategory: 'technology-ai',
                            lang,
                          })
                        }
                        aria-label={`${t.aiCenter.documentation}: ${row.modelName}`}
                        className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                      >
                        <span>{t.aiCenter.documentation}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <a
                        href={row.pricingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackOutboundSourceClick({
                            publisher: row.provider,
                            destinationUrl: row.pricingUrl,
                            location: 'ai_center_model_pricing',
                            contentCategory: 'technology-ai',
                            lang,
                          })
                        }
                        aria-label={`${t.aiCenter.pricing}: ${row.modelName}`}
                        className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                      >
                        <span>{t.aiCenter.pricing}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                      {row.lastVerified}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Section D: AI Learning Center */}
        {activeTab === 'learning' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {learningArticles.map((art) => {
              const artUrl = routeToUrl({ view: 'article', slug: art.slug }, lang);
              return (
                <div
                  key={art.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div>
                    <div className="text-xs text-slate-500 mb-2">
                      <span className="font-semibold text-blue-600">{art.categoryName}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{art.readTimeMinutes} {t.common.minRead}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-slate-900">
                      <a
                        href={artUrl}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                          e.preventDefault();
                          onNavigate({ view: 'article', slug: art.slug });
                        }}
                        className="text-left hover:text-blue-600 cursor-pointer"
                      >
                        {art.title}
                      </a>
                    </h3>
                    <p className="mt-2 text-sm text-slate-600">{art.summary}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <a
                      href={artUrl}
                      aria-label={`${t.common.readExplainer}: ${art.title}`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                        e.preventDefault();
                        onNavigate({ view: 'article', slug: art.slug });
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      <span>{t.common.readExplainer}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
