import React from 'react';
import { AppRoute, PolicyPageId } from '../types/editorial';
import { FOUNDER_BRAND_IDENTITY } from '../data/brandIdentity';
import { routeToUrl } from '../utils/routes';
import { openConsentPreferences } from '../utils/consent';
import { useI18n } from '../i18n/index';
import { trackCategoryClick } from '../utils/thirdPartyScripts';
import { getLocalizedCategories } from '../data/localizedContent';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { lang, t } = useI18n();
  const localizedCategories = getLocalizedCategories(lang);

  const policyLinks: Array<{ id: PolicyPageId; label: string }> = [
    { id: 'about', label: t.policyMeta.about.title },
    { id: 'contact', label: t.policyMeta.contact.title },
    { id: 'privacy-policy', label: t.policyMeta['privacy-policy'].title },
    { id: 'terms-and-conditions', label: t.policyMeta['terms-and-conditions'].title },
    { id: 'editorial-policy', label: t.policyMeta['editorial-policy'].title },
    { id: 'corrections-policy', label: t.policyMeta['corrections-policy'].title },
    { id: 'disclaimer', label: t.policyMeta.disclaimer.title },
  ];

  const handleNavClick = (e: React.MouseEvent, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <footer className="bg-[#060b16] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <a
              href={routeToUrl({ view: 'home' }, lang)}
              onClick={(e) => handleNavClick(e, { view: 'home' })}
              className="inline-block font-display text-2xl font-bold tracking-wider text-white cursor-pointer"
            >
              TRENDVERSE
            </a>
            <p className="mt-2 text-sm font-medium text-blue-400">{t.common.tagline}</p>
            <p className="mt-4 text-sm leading-relaxed text-slate-400 max-w-sm">
              {t.footer.descriptionIntro} {t.footer.founderPrefix}{' '}
              <strong className="text-white">{FOUNDER_BRAND_IDENTITY.founderName}</strong>.
            </p>
            <p className="mt-2 text-xs text-slate-400">
              {t.footer.publisherLabel}{' '}
              <span className="text-slate-200">{FOUNDER_BRAND_IDENTITY.publisherName}</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {t.footer.editorialDeskLabel}{' '}
              <a
                href={`mailto:${FOUNDER_BRAND_IDENTITY.contactEmail}`}
                className="text-slate-200 hover:text-white underline underline-offset-2"
              >
                {FOUNDER_BRAND_IDENTITY.contactEmail}
              </a>
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              {t.footer.sectionsHeading}
            </h2>
            <ul className="space-y-2.5 text-sm">
              {localizedCategories.map((cat) => {
                const route: AppRoute = { view: 'category', slug: cat.slug };
                return (
                  <li key={cat.slug}>
                    <a
                      href={routeToUrl(route, lang)}
                      onClick={(e) => {
                        trackCategoryClick({ categorySlug: cat.slug, location: 'footer', lang });
                        handleNavClick(e, route);
                      }}
                      className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                    >
                      {cat.name}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              {t.footer.careersToolsHeading}
            </h2>
            <ul className="space-y-2.5 text-sm">
              {(
                [
                  { label: t.footer.liveNewsCenter, route: { view: 'news-center' } },
                  { label: t.footer.aiCenter, route: { view: 'ai-center' } },
                  { label: t.footer.careersPortal, route: { view: 'careers', tab: 'overview' } },
                  { label: t.footer.internships, route: { view: 'careers', tab: 'internships' } },
                  { label: t.footer.scholarships, route: { view: 'careers', tab: 'scholarships' } },
                  { label: t.footer.govPortals, route: { view: 'careers', tab: 'government' } },
                  { label: t.footer.careerTools, route: { view: 'careers', tab: 'tools' } },
                  { label: t.footer.briefingAndBattle, route: { view: 'briefing' } },
                  { label: t.footer.freeOnlineTools, route: { view: 'tools', toolId: 'word-counter' } },
                ] as Array<{ label: string; route: AppRoute }>
              ).map((item) => (
                <li key={item.label}>
                  <a
                    href={routeToUrl(item.route, lang)}
                    onClick={(e) => handleNavClick(e, item.route)}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              {t.footer.institutionalHeading}
            </h2>
            <ul className="space-y-2.5 text-sm">
              {policyLinks.map((item) => {
                const route: AppRoute = { view: 'policy', pageId: item.id };
                return (
                  <li key={item.id}>
                    <a
                      href={routeToUrl(route, lang)}
                      onClick={(e) => handleNavClick(e, route)}
                      className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={() => openConsentPreferences()}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left"
                >
                  {t.footer.privacySettings}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} TRENDVERSE. {t.footer.copyrightSuffix}
          </p>
          <p>
            {t.footer.editionLabel} ·{' '}
            <a href="/sitemap.xml" className="hover:text-white underline underline-offset-2">
              {t.footer.sitemapLabel}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};
