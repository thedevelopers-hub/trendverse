import React, { useEffect, useRef, useState } from 'react';
import { Globe, Menu, Search, X } from 'lucide-react';
import { AppRoute } from '../types/editorial';
import { routeToUrl } from '../utils/routes';
import { trackCtaClick, trackLanguageSelect } from '../utils/thirdPartyScripts';
import { LANGUAGE_META, LanguageCode, SUPPORTED_LANGUAGES, useI18n } from '../i18n/index';

interface HeaderProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({ currentRoute, onNavigate, onOpenSearch }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { lang, t, onSwitchLanguage } = useI18n();

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const navItems: Array<{ label: string; route: AppRoute; isActive: boolean }> = [
    {
      label: t.header.navNewsroom,
      route: { view: 'home' },
      isActive:
        currentRoute.view === 'home' ||
        currentRoute.view === 'article' ||
        currentRoute.view === 'news-center' ||
        currentRoute.view === 'category' ||
        currentRoute.view === 'ai-center' ||
        currentRoute.view === 'blogger-hub',
    },
    {
      label: t.header.navBriefing,
      route: { view: 'briefing' },
      isActive: currentRoute.view === 'briefing',
    },
    {
      label: t.header.navTrendBattle,
      route: { view: 'trend-battle' },
      isActive: currentRoute.view === 'trend-battle',
    },
    {
      label: t.header.navWhatsNew,
      route: { view: 'whats-new' },
      isActive: currentRoute.view === 'whats-new',
    },
    {
      label: t.header.navCareers,
      route: { view: 'careers', tab: 'overview' },
      isActive: currentRoute.view === 'careers',
    },
    {
      label: t.header.navTools,
      route: { view: 'tools', toolId: 'word-counter' },
      isActive: currentRoute.view === 'tools',
    },
  ];

  const handleLinkClick = (e: React.MouseEvent, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const handleLanguageChange = (nextLang: LanguageCode) => {
    setMobileMenuOpen(false);
    if (nextLang === lang) return;
    trackLanguageSelect({ nextLang, previousLang: lang, location: 'header' });
    onSwitchLanguage(nextLang);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b1324]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href={routeToUrl({ view: 'home' }, lang)}
          onClick={(e) => handleLinkClick(e, { view: 'home' })}
          className="font-display text-xl font-bold tracking-wider text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-blue-400 transition-colors"
        >
          TRENDVERSE
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-4">
          {navItems.map((item) => (
            <a
              key={item.route.view}
              href={routeToUrl(item.route, lang)}
              aria-current={item.isActive ? 'page' : undefined}
              onClick={(e) => handleLinkClick(e, item.route)}
              className={`text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors underline-offset-8 ${
                item.isActive
                  ? 'text-white underline decoration-blue-500 decoration-2'
                  : 'text-slate-300 hover:text-white hover:underline'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Language Selector + Search Action + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200">
            <Globe className="h-3.5 w-3.5 text-blue-400 shrink-0" aria-hidden="true" />
            <label htmlFor="header-lang-select" className="sr-only">
              {t.header.languageLabel}
            </label>
            <select
              id="header-lang-select"
              aria-label={t.header.languageLabel}
              value={lang}
              onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
              className="bg-transparent text-xs font-medium text-white focus:outline-none cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((code) => (
                <option key={code} value={code} className="bg-[#0b1324] text-white">
                  {LANGUAGE_META[code].nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              trackCtaClick({ ctaName: 'open_search', ctaLocation: 'header' });
              onOpenSearch();
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.header.searchButton}</span>
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            aria-label={mobileMenuOpen ? t.header.closeMenu : t.header.openMenu}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex lg:hidden items-center justify-center rounded-lg border border-white/20 p-2 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile navigation"
          className="border-t border-white/10 bg-[#0b1324] px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <a
                key={item.route.view}
                href={routeToUrl(item.route, lang)}
                aria-current={item.isActive ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.route)}
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                  item.isActive
                    ? 'bg-blue-600/20 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}

            <div className="mt-2 border-t border-white/10 pt-3">
              <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {t.header.languageLabel}
              </div>
              <div className="grid grid-cols-3 gap-2 px-1">
                {SUPPORTED_LANGUAGES.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleLanguageChange(code)}
                    className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      lang === code
                        ? 'bg-blue-600 text-white'
                        : 'border border-white/15 bg-white/5 text-slate-300 hover:text-white'
                    }`}
                  >
                    {LANGUAGE_META[code].nativeLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
};
