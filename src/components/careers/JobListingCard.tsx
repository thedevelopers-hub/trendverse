import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Clock,
  Flag,
  Globe,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { CareerOpportunity } from '../../../server/types';
import { formatRelativeTime } from '../../utils/timeFormat';
import {
  trackCareersOutboundApply,
  trackCtaClick,
  trackFormSubmit,
  trackOutboundSourceClick,
} from '../../utils/thirdPartyScripts';
import { LANGUAGE_META, pickLang, useI18n } from '../../i18n/index';

interface JobListingCardProps {
  job: CareerOpportunity;
  visitorTimezone: string;
  isSaved: boolean;
  isReported?: boolean;
  onToggleSave: (job: CareerOpportunity) => void;
  onViewOpportunity: (job: CareerOpportunity) => void;
  onAddToTracker?: (job: CareerOpportunity) => void;
  onReportListing: (job: CareerOpportunity, reason: string) => void;
}

function formatInTimezone(iso: string, timeZone: string, bcp47 = 'en-GB'): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat(bcp47, {
      timeZone,
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(d);
  } catch {
    return iso.slice(0, 16);
  }
}

export const JobListingCard: React.FC<JobListingCardProps> = ({
  job,
  visitorTimezone,
  isSaved,
  isReported = false,
  onToggleSave,
  onViewOpportunity,
  onAddToTracker,
  onReportListing,
}) => {
  const { lang, meta, t } = useI18n();
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Broken application link');

  const isSuspicious = job.verificationLabel === 'Potentially suspicious' || job.safetyFlags.length > 0;
  const isOfficial = job.verificationLabel === 'Official source';

  const verificationStyle = isSuspicious
    ? 'border-red-300 bg-red-50 text-red-800'
    : isOfficial
    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
    : job.verificationLabel === 'Verified source link'
    ? 'border-blue-300 bg-blue-50 text-blue-800'
    : 'border-slate-300 bg-slate-50 text-slate-700';

  const handleConfirmReport = (e: React.FormEvent) => {
    e.preventDefault();
    trackFormSubmit({
      formName: 'report_job_listing',
      formLocation: 'careers_listing',
      formCategory: reportReason,
    });
    onReportListing(job, reportReason);
    setReportOpen(false);
  };

  return (
    <article
      className={`rounded-xl border bg-white p-5 transition-colors ${
        isSuspicious ? 'border-red-300 bg-red-50/20' : 'border-slate-200 hover:border-blue-300'
      }`}
    >
      {/* Top Meta Strip: Verification Label + Employment Type + Work Mode */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-semibold ${verificationStyle}`}
          >
            {isSuspicious ? (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            ) : isOfficial ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{job.verificationLabel}</span>
          </span>

          <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-800">
            {job.employmentType}
          </span>

          <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-medium text-blue-800">
            {job.workMode}
          </span>

          <span className="rounded border border-slate-200 px-2 py-0.5 text-slate-600">
            {job.experienceLevel}
          </span>

          {job.isSponsored && (
            <span className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
              Sponsored
            </span>
          )}
        </div>

        <span className="font-mono-tabular text-xs text-slate-500">
          {pickLang(lang, 'Posted', 'प्रकाशित', 'प्रकाशित')} {formatRelativeTime(job.postedAt, Date.now(), lang)} (
          {formatInTimezone(job.postedAt, visitorTimezone, meta.bcp47)})
        </span>
      </div>

      {/* Main Title & Company */}
      <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold leading-snug text-slate-900">
            {job.title}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
              <Briefcase className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
              <span>{job.company}</span>
            </span>
            {job.companyWebsite && (
              <a
                href={job.companyWebsite}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackOutboundSourceClick({
                    publisher: job.company,
                    destinationUrl: job.companyWebsite!,
                    location: 'careers_company_site',
                    contentCategory: 'careers',
                    lang,
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
              >
                <span>{pickLang(lang, 'Company site', 'कंपनी साइट', 'कंपनी साइट')}</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            {job.department && (
              <span className="text-xs text-slate-500">
                {pickLang(lang, 'Dept:', 'विभाग:', 'विभाग:')} {job.department}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSave(job)}
            aria-pressed={isSaved}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              isSaved
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-blue-400'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSaved ? t.careers.savedOpportunity : t.careers.saveOpportunity}</span>
          </button>

          {onAddToTracker && (
            <button
              type="button"
              onClick={() => onAddToTracker(job)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
            >
              <span>{pickLang(lang, '+ Track', '+ ट्रैक करें', '+ ट्रॅक करा')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Location, Country, Remote Eligibility & Salary Row */}
      <dl className="mt-3.5 grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-start gap-1.5">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          <div>
            <dt className="text-slate-500">{pickLang(lang, 'Location & Country', 'स्थान और देश', 'ठिकाण आणि देश')}</dt>
            <dd className="font-medium text-slate-900">
              {job.city} · {job.country} ({job.timezone})
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-1.5">
          <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          <div>
            <dt className="text-slate-500">{pickLang(lang, 'Remote Eligibility', 'रिमोट पात्रता', 'रिमोट पात्रता')}</dt>
            <dd className="font-medium text-slate-900">{job.remoteScope}</dd>
          </div>
        </div>

        <div className="flex items-start gap-1.5">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          <div>
            <dt className="text-slate-500">{pickLang(lang, 'Salary / Stipend', 'वेतन / मानदेय', 'वेतन / विद्यावेतन')}</dt>
            <dd className="font-medium text-slate-900">
              {job.salaryText
                ? job.salaryText
                : pickLang(lang, 'Not disclosed by employer', 'नियोक्ता द्वारा घोषित नहीं', 'कंपनीने जाहीर केलेले नाही')}
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-1.5">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          <div>
            <dt className="text-slate-500">{pickLang(lang, 'Deadline / Verified', 'अंतिम तिथि / सत्यापित', 'अंतिम मुदत / पडताळणी')}</dt>
            <dd className="font-medium text-slate-900">
              {job.applicationDeadline
                ? `${pickLang(lang, 'Closes', 'समाप्ति', 'बंद')} ${formatInTimezone(job.applicationDeadline, visitorTimezone, meta.bcp47)}`
                : `${pickLang(lang, 'Verified', 'सत्यापित', 'पडताळलेले')} ${formatRelativeTime(job.lastVerifiedAt, Date.now(), lang)}`}
            </dd>
          </div>
        </div>
      </dl>

      {/* Excerpt */}
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{job.summary}</p>

      {/* Safety Warnings when flagged */}
      {job.safetyFlags.length > 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {pickLang(lang, 'Student Safety Warning:', 'छात्र सुरक्षा चेतावनी:', 'विद्यार्थी सुरक्षा इशारा:')}
            </p>
            <p className="mt-0.5">
              {pickLang(
                lang,
                `Automated screening detected potential risk signals: ${job.safetyFlags.join('; ')}. Never pay registration/training fees or share Aadhaar, passport, or bank OTP details.`,
                `स्वचालित जाँच में संभावित जोखिम संकेत मिले: ${job.safetyFlags.join('; ')}। कभी भी पंजीकरण/प्रशिक्षण शुल्क न दें और आधार, पासपोर्ट या बैंक OTP साझा न करें।`,
                `स्वयंचलित तपासणीत संभाव्य जोखमीचे संकेत आढळले: ${job.safetyFlags.join('; ')}. नोंदणी किंवा प्रशिक्षण शुल्क कधीही देऊ नका आणि आधार, पासपोर्ट किंवा बँक OTP शेअर करू नका.`
              )}
            </p>
          </div>
        </div>
      )}

      {/* Skills Strip */}
      {job.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.skills.map((skill) => (
            <span
              key={skill}
              className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      {/* Footer: Attribution, Verified Timestamp, Report & Apply Link */}
      <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-slate-500 space-y-0.5">
          <p>
            {t.common.sourceLabel}:{' '}
            <a
              href={job.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackOutboundSourceClick({
                  publisher: job.sourceName,
                  destinationUrl: job.sourceUrl,
                  location: 'careers_source_link',
                  contentCategory: 'careers',
                  lang,
                })
              }
              className="font-medium text-slate-700 underline hover:text-blue-700"
            >
              {job.sourceName}
            </a>{' '}
            · {pickLang(lang, 'Last verified', 'अंतिम सत्यापन', 'शेवटची पडताळणी')}{' '}
            {formatInTimezone(job.lastVerifiedAt, visitorTimezone, meta.bcp47)}
          </p>
          {job.attributionNotice && <p className="text-[11px] text-slate-400">{job.attributionNotice}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReportOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:border-amber-400 hover:text-amber-800 cursor-pointer"
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isReported
                ? pickLang(lang, 'Reported', 'रिपोर्ट किया गया', 'तक्रार नोंदवली')
                : pickLang(lang, 'Report', 'रिपोर्ट', 'तक्रार')}
            </span>
          </button>

          <a
            href={job.applicationUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              trackCtaClick({
                ctaName: 'apply_original_source',
                ctaLocation: 'careers_listing',
                destination: job.sourceName,
                contentCategory: 'careers',
              });
              trackOutboundSourceClick({
                publisher: job.sourceName,
                destinationUrl: job.applicationUrl,
                location: 'careers_apply_link',
                contentCategory: 'careers',
                lang,
              });
              trackCareersOutboundApply({
                publisher: job.sourceName,
                destinationUrl: job.applicationUrl,
                employmentType: job.employmentType,
                lang,
              });
              onViewOpportunity(job);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1324] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600 transition-colors"
          >
            <span>{t.careers.openApplyLink}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Inline Report Listing Form */}
      {reportOpen && (
        <form
          onSubmit={handleConfirmReport}
          className="mt-3 flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs sm:flex-row sm:items-center"
        >
          <label htmlFor={`report-${job.id}`} className="font-semibold text-amber-950">
            {pickLang(lang, 'Report issue:', 'समस्या रिपोर्ट करें:', 'समस्या कळवा:')}
          </label>
          <select
            id={`report-${job.id}`}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className="rounded border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
          >
            <option value="Broken application link">
              {pickLang(lang, 'Broken application link', 'टूटा हुआ आवेदन लिंक', 'अर्ज दुवा तुटलेला आहे')}
            </option>
            <option value="Expired or closed position">
              {pickLang(lang, 'Expired or closed position', 'समाप्त या बंद पद', 'मुदत संपलेली किंवा बंद संधी')}
            </option>
            <option value="Registration or training fee requested">
              {pickLang(lang, 'Registration or training fee requested', 'पंजीकरण या प्रशिक्षण शुल्क माँगा गया', 'नोंदणी किंवा प्रशिक्षण शुल्क मागितले')}
            </option>
            <option value="Suspicious domain or scam">
              {pickLang(lang, 'Suspicious domain or scam', 'संदिग्ध डोमेन या धोखाधड़ी', 'संशयास्पद डोमेन किंवा फसवणूक')}
            </option>
            <option value="Duplicate listing">
              {pickLang(lang, 'Duplicate listing', 'डुप्लिकेट सूची', 'दुहेरी नोंद')}
            </option>
          </select>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded bg-amber-800 px-3 py-1.5 font-semibold text-white hover:bg-amber-900 cursor-pointer"
            >
              {pickLang(lang, 'Submit Report', 'रिपोर्ट भेजें', 'तक्रार पाठवा')}
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="rounded border border-amber-300 px-2.5 py-1.5 text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              {pickLang(lang, 'Cancel', 'रद्द करें', 'रद्द करा')}
            </button>
          </div>
        </form>
      )}
    </article>
  );
};
