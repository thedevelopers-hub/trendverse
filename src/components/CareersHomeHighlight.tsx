import React from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Globe,
  GraduationCap,
  Landmark,
  Wrench,
} from 'lucide-react';
import { AppRoute } from '../types/editorial';
import { routeToUrl } from '../utils/routes';
import { trackCtaClick } from '../utils/thirdPartyScripts';
import { useI18n } from '../i18n/index';

interface CareersHomeHighlightProps {
  onNavigate: (route: AppRoute) => void;
}

export const CareersHomeHighlight: React.FC<CareersHomeHighlightProps> = ({ onNavigate }) => {
  const { lang, t } = useI18n();

  const handleSpaNav = (e: React.MouseEvent, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  const quickTracks: Array<{
    title: string;
    subtitle: string;
    tab: 'jobs' | 'internships' | 'remote' | 'fresher' | 'scholarships' | 'government' | 'tools';
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      title: t.careers.highlightTracks.jobs.title,
      subtitle: t.careers.highlightTracks.jobs.subtitle,
      tab: 'jobs',
      icon: Briefcase,
    },
    {
      title: t.careers.highlightTracks.fresher.title,
      subtitle: t.careers.highlightTracks.fresher.subtitle,
      tab: 'fresher',
      icon: GraduationCap,
    },
    {
      title: t.careers.highlightTracks.remote.title,
      subtitle: t.careers.highlightTracks.remote.subtitle,
      tab: 'remote',
      icon: Globe,
    },
    {
      title: t.careers.highlightTracks.scholarships.title,
      subtitle: t.careers.highlightTracks.scholarships.subtitle,
      tab: 'scholarships',
      icon: Award,
    },
    {
      title: t.careers.highlightTracks.government.title,
      subtitle: t.careers.highlightTracks.government.subtitle,
      tab: 'government',
      icon: Landmark,
    },
    {
      title: t.careers.highlightTracks.tools.title,
      subtitle: t.careers.highlightTracks.tools.subtitle,
      tab: 'tools',
      icon: Wrench,
    },
  ];

  const careersUrl = routeToUrl({ view: 'careers', tab: 'overview' }, lang);

  return (
    <section
      aria-labelledby="trendverse-careers-heading"
      className="bg-[#0b1324] text-white border-y border-white/10"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              {t.careers.highlightKicker}
            </p>
            <h2
              id="trendverse-careers-heading"
              className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl"
            >
              {t.careers.highlightHeading}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-300">{t.careers.highlightSubtitle}</p>
          </div>
          <a
            href={careersUrl}
            onClick={(e) => {
              trackCtaClick({
                ctaName: 'open_careers_portal',
                ctaLocation: 'home_careers_highlight',
                destination: careersUrl,
              });
              handleSpaNav(e, { view: 'careers', tab: 'overview' });
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors self-start cursor-pointer shrink-0"
          >
            <span>{t.careers.highlightOpenBtn}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {quickTracks.map((track) => {
            const Icon = track.icon;
            const route: AppRoute = { view: 'careers', tab: track.tab };
            return (
              <a
                key={track.tab}
                href={routeToUrl(route, lang)}
                onClick={(e) => handleSpaNav(e, route)}
                className="group block rounded-xl border border-white/15 bg-white/5 p-4 text-left hover:border-blue-400 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5 text-blue-400" aria-hidden="true" />
                  <ArrowRight
                    className="h-4 w-4 text-slate-400 group-hover:text-blue-400 transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-white">
                  {track.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{track.subtitle}</p>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
