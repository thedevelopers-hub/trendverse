import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { AppRoute, ToolId } from '../types/editorial';
import { routeToUrl } from '../utils/routes';
import { AdSlot } from './AdSlot';
import { pickLang, useI18n } from '../i18n/index';
import { trackToolUsage } from '../utils/thirdPartyScripts';

interface ToolsHubProps {
  activeTool: ToolId;
  isSpecificToolRoute?: boolean;
  onSelectTool: (toolId: ToolId) => void;
  onNavigate: (route: AppRoute) => void;
}

const TOOL_IDS: ToolId[] = [
  'word-counter',
  'percentage-calculator',
  'age-calculator',
  'unit-converter',
  'text-case-converter',
  'character-counter',
];

type UnitCategory = 'length' | 'mass' | 'temperature' | 'data' | 'speed';

const UNIT_FACTORS: Record<
  Exclude<UnitCategory, 'temperature'>,
  Record<string, { label: string; toBase: number }>
> = {
  length: {
    m: { label: 'Meters (m)', toBase: 1 },
    km: { label: 'Kilometers (km)', toBase: 1000 },
    cm: { label: 'Centimeters (cm)', toBase: 0.01 },
    mm: { label: 'Millimeters (mm)', toBase: 0.001 },
    mi: { label: 'Miles (mi)', toBase: 1609.344 },
    yd: { label: 'Yards (yd)', toBase: 0.9144 },
    ft: { label: 'Feet (ft)', toBase: 0.3048 },
    in: { label: 'Inches (in)', toBase: 0.0254 },
  },
  mass: {
    kg: { label: 'Kilograms (kg)', toBase: 1 },
    g: { label: 'Grams (g)', toBase: 0.001 },
    mg: { label: 'Milligrams (mg)', toBase: 0.000001 },
    lb: { label: 'Pounds (lb)', toBase: 0.45359237 },
    oz: { label: 'Ounces (oz)', toBase: 0.028349523125 },
    t: { label: 'Metric Tons (t)', toBase: 1000 },
  },
  data: {
    b: { label: 'Bytes (B)', toBase: 1 },
    kb: { label: 'Kilobytes (KB)', toBase: 1000 },
    mb: { label: 'Megabytes (MB)', toBase: 1_000_000 },
    gb: { label: 'Gigabytes (GB)', toBase: 1_000_000_000 },
    tb: { label: 'Terabytes (TB)', toBase: 1_000_000_000_000 },
    mib: { label: 'Mebibytes (MiB)', toBase: 1_048_576 },
    gib: { label: 'Gibibytes (GiB)', toBase: 1_073_741_824 },
  },
  speed: {
    mps: { label: 'Meters / second (m/s)', toBase: 1 },
    kph: { label: 'Kilometers / hour (km/h)', toBase: 1 / 3.6 },
    mph: { label: 'Miles / hour (mph)', toBase: 0.44704 },
    kt: { label: 'Knots (kn)', toBase: 0.514444 },
  },
};

export const ToolsHub: React.FC<ToolsHubProps> = ({
  activeTool,
  isSpecificToolRoute = false,
  onSelectTool,
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  const interactedToolsRef = useRef<Set<ToolId>>(new Set());
  const markToolInteracted = (toolId: ToolId) => {
    if (interactedToolsRef.current.has(toolId)) return;
    interactedToolsRef.current.add(toolId);
    trackToolUsage({ toolName: toolId, action: 'calculate_input', location: 'tools_hub', lang });
  };

  // 1. Word Counter State
  const [wordText, setWordText] = useState(
    'TRENDVERSE combines international journalism with fast browser-local utilities. Paste or type any draft here to inspect word counts, sentence structure, and estimated reading duration.'
  );

  // 2. Percentage Calculator State
  const [pctA, setPctA] = useState('15');
  const [pctB, setPctB] = useState('240');
  const [partVal, setPartVal] = useState('45');
  const [wholeVal, setWholeVal] = useState('180');
  const [fromVal, setFromVal] = useState('120');
  const [toVal, setToVal] = useState('150');

  // 3. Age Calculator State
  const [birthDate, setBirthDate] = useState('1996-05-14');
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().slice(0, 10));

  // 4. Unit Converter State
  const [unitCat, setUnitCat] = useState<UnitCategory>('length');
  const [unitFrom, setUnitFrom] = useState('km');
  const [unitTo, setUnitTo] = useState('mi');
  const [unitInput, setUnitInput] = useState('10');

  // 5. Text Case Converter State
  const [caseInput, setCaseInput] = useState('discover whats next with trendverse editorial tools');
  const [caseCopied, setCaseCopied] = useState(false);

  // 6. Character Counter State
  const [charText, setCharText] = useState(
    'TRENDVERSE delivers international explainers on technology, finance, science, and free web utilities.'
  );

  // Word Counter Metrics
  const wordStats = useMemo(() => {
    const trimmed = wordText.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const sentences = trimmed ? trimmed.split(/[.!?।]+/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n+/).filter((p) => p.trim().length > 0).length : 0;
    const readingSeconds = Math.ceil((words.length / 210) * 60);
    const freq: Record<string, number> = {};
    words.forEach((w) => {
      const clean = w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      if (clean.length > 3) freq[clean] = (freq[clean] || 0) + 1;
    });
    const topWords = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const secUnit = pickLang(lang, 'sec', 'सेकंड', 'सेकंद');
    const minUnit = t.tools.wordCounter.minutesUnit;

    return {
      wordCount: words.length,
      charWithSpaces: wordText.length,
      charWithoutSpaces: wordText.replace(/\s/g, '').length,
      sentences,
      paragraphs,
      readingLabel:
        words.length === 0
          ? `0 ${secUnit}`
          : readingSeconds < 60
          ? `${readingSeconds} ${secUnit}`
          : `${Math.floor(readingSeconds / 60)} ${minUnit} ${readingSeconds % 60} ${secUnit}`,
      topWords,
    };
  }, [wordText, lang, t.tools.wordCounter.minutesUnit]);

  // Percentage Calculations
  const pctResults = useMemo(() => {
    const a = Number(pctA);
    const b = Number(pctB);
    const part = Number(partVal);
    const whole = Number(wholeVal);
    const start = Number(fromVal);
    const end = Number(toVal);

    return {
      percentOf: Number.isFinite(a) && Number.isFinite(b) ? ((a / 100) * b).toFixed(4).replace(/\.?0+$/, '') : '—',
      whatPercent:
        Number.isFinite(part) && Number.isFinite(whole) && whole !== 0
          ? `${((part / whole) * 100).toFixed(2)}%`
          : whole === 0
          ? t.tools.percentageCalc.invalidNote
          : '—',
      percentChange:
        Number.isFinite(start) && Number.isFinite(end) && start !== 0
          ? `${(((end - start) / Math.abs(start)) * 100 >= 0 ? '+' : '')}${(((end - start) / Math.abs(start)) * 100).toFixed(2)}%`
          : start === 0
          ? t.tools.percentageCalc.invalidNote
          : '—',
    };
  }, [pctA, pctB, partVal, wholeVal, fromVal, toVal, t.tools.percentageCalc.invalidNote]);

  // Age Calculation
  const ageResult = useMemo(() => {
    if (!birthDate || !targetDate) {
      return {
        error: pickLang(
          lang,
          'Select both birth date and target date.',
          'जन्म तिथि और लक्ष्य तिथि दोनों चुनें।',
          'जन्मतारीख आणि लक्ष्य तारीख दोन्ही निवडा.'
        ),
      };
    }
    const dob = new Date(`${birthDate}T00:00:00`);
    const ref = new Date(`${targetDate}T00:00:00`);
    if (Number.isNaN(dob.getTime()) || Number.isNaN(ref.getTime())) {
      return {
        error: pickLang(lang, 'Enter valid calendar dates.', 'मान्य कैलेंडर तिथियाँ दर्ज करें।', 'वैध दिनदर्शिका तारखा प्रविष्ट करा.'),
      };
    }
    if (dob > ref) {
      return {
        error: pickLang(
          lang,
          'Birth date cannot be later than the target date.',
          'जन्म तिथि लक्ष्य तिथि से बाद की नहीं हो सकती।',
          'जन्मतारीख लक्ष्य तारखेपेक्षा पुढची असू शकत नाही.'
        ),
      };
    }

    let years = ref.getFullYear() - dob.getFullYear();
    let months = ref.getMonth() - dob.getMonth();
    let days = ref.getDate() - dob.getDate();

    if (days < 0) {
      const prevMonthDays = new Date(ref.getFullYear(), ref.getMonth(), 0).getDate();
      days += prevMonthDays;
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    const totalDays = Math.floor((ref.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24));
    const totalWeeks = Math.floor(totalDays / 7);

    const nextBday = new Date(ref.getFullYear(), dob.getMonth(), dob.getDate());
    if (nextBday < ref) {
      nextBday.setFullYear(ref.getFullYear() + 1);
    }
    const daysUntilNext = Math.ceil((nextBday.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));

    return {
      error: null,
      years,
      months,
      days,
      totalDays,
      totalWeeks,
      daysUntilNext,
    };
  }, [birthDate, targetDate, lang]);

  // Unit Conversion
  const unitOptions = useMemo(() => {
    if (unitCat === 'temperature') {
      return [
        { key: 'c', label: pickLang(lang, 'Celsius (°C)', 'सेल्सियस (°C)', 'सेल्सिअस (°C)') },
        { key: 'f', label: pickLang(lang, 'Fahrenheit (°F)', 'फ़ारेनहाइट (°F)', 'फॅरेनहाइट (°F)') },
        { key: 'k', label: pickLang(lang, 'Kelvin (K)', 'केल्विन (K)', 'केल्विन (K)') },
      ];
    }
    return Object.entries(UNIT_FACTORS[unitCat]).map(([key, info]) => ({
      key,
      label: info.label,
    }));
  }, [unitCat, lang]);

  const handleCategorySwitch = (nextCat: UnitCategory) => {
    setUnitCat(nextCat);
    trackToolUsage({ toolName: 'unit-converter', action: `category_${nextCat}`, location: 'tools_hub' });
    if (nextCat === 'temperature') {
      setUnitFrom('c');
      setUnitTo('f');
      setUnitInput('20');
    } else if (nextCat === 'length') {
      setUnitFrom('km');
      setUnitTo('mi');
      setUnitInput('10');
    } else if (nextCat === 'mass') {
      setUnitFrom('kg');
      setUnitTo('lb');
      setUnitInput('5');
    } else if (nextCat === 'data') {
      setUnitFrom('gb');
      setUnitTo('mb');
      setUnitInput('4');
    } else {
      setUnitFrom('kph');
      setUnitTo('mph');
      setUnitInput('100');
    }
  };

  const convertedValue = useMemo(() => {
    const val = Number(unitInput);
    if (!Number.isFinite(val)) return '—';
    if (unitCat === 'temperature') {
      let celsius = val;
      if (unitFrom === 'f') celsius = (val - 32) * (5 / 9);
      if (unitFrom === 'k') celsius = val - 273.15;

      let out = celsius;
      if (unitTo === 'f') out = celsius * (9 / 5) + 32;
      if (unitTo === 'k') out = celsius + 273.15;
      return out.toFixed(4).replace(/\.?0+$/, '');
    }
    const table = UNIT_FACTORS[unitCat];
    const fromFactor = table[unitFrom]?.toBase ?? 1;
    const toFactor = table[unitTo]?.toBase ?? 1;
    const res = (val * fromFactor) / toFactor;
    return res.toPrecision(8).replace(/\.?0+$/, '');
  }, [unitCat, unitFrom, unitTo, unitInput]);

  // Case Conversions
  const transformCase = (mode: 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'snake' | 'kebab') => {
    const text = caseInput;
    trackToolUsage({ toolName: 'text-case-converter', action: `transform_${mode}`, location: 'tools_hub' });
    if (mode === 'upper') setCaseInput(text.toUpperCase());
    else if (mode === 'lower') setCaseInput(text.toLowerCase());
    else if (mode === 'title') {
      setCaseInput(
        text
          .toLowerCase()
          .replace(/\b([a-z])/g, (m) => m.toUpperCase())
      );
    } else if (mode === 'sentence') {
      setCaseInput(
        text
          .toLowerCase()
          .replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (m) => m.toUpperCase())
      );
    } else {
      const words = text
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
      if (mode === 'camel') {
        setCaseInput(
          words.map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join('')
        );
      } else if (mode === 'snake') {
        setCaseInput(words.join('_'));
      } else if (mode === 'kebab') {
        setCaseInput(words.join('-'));
      }
    }
  };

  // Character Counter Stats
  const charStats = useMemo(() => {
    const bytes = new TextEncoder().encode(charText).length;
    const len = charText.length;
    return {
      total: len,
      noSpaces: charText.replace(/\s/g, '').length,
      lines: charText ? charText.split(/\r\n|\r|\n/).length : 0,
      bytes,
      titleStatus:
        len <= 60
          ? pickLang(lang, 'Optimal SEO Title (≤ 60 chars)', 'उपयुक्त SEO शीर्षक (≤ 60 वर्ण)', 'योग्य SEO शीर्षक (≤ ६० अक्षरे)')
          : pickLang(lang, 'Exceeds typical 60-char SERP title width', 'सामान्य 60-वर्ण SERP शीर्षक सीमा से अधिक', 'सामान्य ६०-अक्षरी SERP शीर्षक मर्यादेपेक्षा जास्त'),
      metaStatus:
        len >= 120 && len <= 160
          ? pickLang(lang, 'Optimal Meta Description (120–160 chars)', 'उपयुक्त मेटा विवरण (120–160 वर्ण)', 'योग्य मेटा वर्णन (१२०–१६० अक्षरे)')
          : len < 120
          ? pickLang(lang, 'Below 120 chars (room for more context)', '120 वर्णों से कम (अधिक विवरण जोड़ सकते हैं)', '१२० अक्षरांपेक्षा कमी (अधिक माहिती जोडू शकता)')
          : pickLang(lang, 'Exceeds 160 chars (may truncate in SERPs)', '160 वर्णों से अधिक (खोज परिणाम में कट सकता है)', '१६० अक्षरांपेक्षा जास्त (शोध परिणामांत कापले जाऊ शकते)'),
    };
  }, [charText, lang]);

  const activeGuide = t.tools.guides[activeTool];
  const activeFaqs = isSpecificToolRoute ? t.tools.faqs[activeTool] : t.tools.hubFaqs;

  const contextualResources = useMemo(() => {
    const resources: Array<{ label: string; description: string; route: AppRoute }> = [];
    if (activeTool === 'word-counter' || activeTool === 'character-counter' || activeTool === 'text-case-converter') {
      resources.push({
        label: pickLang(
          lang,
          'Engineering Zero-CLS Digital Publications for Global Mobile Readers',
          'वैश्विक मोबाइल पाठकों के लिए ज़ीरो-CLS डिजिटल प्रकाशन इंजीनियरिंग',
          'जागतिक मोबाईल वाचकांसाठी झिरो-CLS डिजिटल प्रकाशन अभियांत्रिकी'
        ),
        description: pickLang(
          lang,
          'See how semantic HTML5, Core Web Vitals, and readable typography pair with concise SEO metadata.',
          'जानें कि सिमेंटिक HTML5 और Core Web Vitals संक्षिप्त SEO मेटाडेटा के साथ कैसे काम करते हैं।',
          'सिमेंटिक HTML5 आणि Core Web Vitals अचूक SEO मेटाडेटासोबत कसे कार्य करतात ते वाचा.'
        ),
        route: { view: 'article', slug: 'engineering-zero-cls-digital-publications-for-global-mobile-readers' },
      });
      if (activeTool !== 'character-counter') {
        resources.push({
          label: t.tools.items['character-counter'].name,
          description: t.tools.items['character-counter'].description,
          route: { view: 'tools', toolId: 'character-counter' },
        });
      }
      if (activeTool !== 'word-counter') {
        resources.push({
          label: t.tools.items['word-counter'].name,
          description: t.tools.items['word-counter'].description,
          route: { view: 'tools', toolId: 'word-counter' },
        });
      }
    } else if (activeTool === 'percentage-calculator') {
      resources.push({
        label: pickLang(
          lang,
          'Understanding Real Yield, Inflation Adjustment, and Compounding Horizons',
          'वास्तविक प्रतिफल, मुद्रास्फीति समायोजन और चक्रवृद्धि क्षितिज को समझना',
          'वास्तविक परतावा, महागाई समायोजन आणि चक्रवाढ कालावधी समजून घ्या'
        ),
        description: pickLang(
          lang,
          'Apply percentage calculations to the Fisher equation and compare long-term fee compounding.',
          'फ़िशर समीकरण और दीर्घकालीन शुल्क चक्रवाढ पर प्रतिशत गणना लागू करना सीखें।',
          'फिशर समीकरण आणि दीर्घकालीन शुल्क चक्रवाढवर टक्केवारीचे नियम कसे लागू होतात ते पहा.'
        ),
        route: { view: 'article', slug: 'understanding-real-yield-inflation-adjustment-and-compounding-horizons' },
      });
      resources.push({
        label: pickLang(
          lang,
          'How Central Banks Measure Core Inflation and Household Purchasing Power',
          'केंद्रीय बैंक कोर मुद्रास्फीति और क्रय शक्ति कैसे मापते हैं',
          'मध्यवर्ती बँका कोअर महागाई आणि क्रयशक्ती कशी मोजतात'
        ),
        description: pickLang(
          lang,
          'Explore weighted CPI expenditure shares and headline vs. core inflation mechanics.',
          'भारित CPI व्यय हिस्से और हेडलाइन बनाम कोर मुद्रास्फीति को समझें।',
          'भारित CPI खर्च हिस्सा आणि हेडलाइन विरुद्ध कोअर महागाईची रचना पहा.'
        ),
        route: { view: 'article', slug: 'how-central-banks-measure-core-inflation-and-purchasing-power' },
      });
      resources.push({
        label: t.careers.highlightTracks.tools.title,
        description: t.careers.highlightTracks.tools.subtitle,
        route: { view: 'careers', tab: 'tools', toolId: 'salary-calculator' },
      });
    } else if (activeTool === 'age-calculator') {
      resources.push({
        label: t.careers.highlightTracks.scholarships.title,
        description: t.careers.highlightTracks.scholarships.subtitle,
        route: { view: 'careers', tab: 'scholarships' },
      });
      resources.push({
        label: t.careers.highlightTracks.government.title,
        description: t.careers.highlightTracks.government.subtitle,
        route: { view: 'careers', tab: 'government' },
      });
      resources.push({
        label: t.tools.items['percentage-calculator'].name,
        description: t.tools.items['percentage-calculator'].description,
        route: { view: 'tools', toolId: 'percentage-calculator' },
      });
    } else {
      resources.push({
        label: pickLang(
          lang,
          'Global Maritime Chokepoints and Modern Supply Chain Resilience',
          'वैश्विक समुद्री व्यापार गलियारे और आधुनिक आपूर्ति श्रृंखला की मज़बूती',
          'जागतिक सागरी व्यापार मार्ग आणि आधुनिक पुरवठा साखळीची क्षमता'
        ),
        description: pickLang(
          lang,
          'Connect metric distance, container throughput, and speed measurements to global logistics.',
          'मीट्रिक दूरी, कंटेनर मात्रा और गति मापन को वैश्विक व्यापार से जोड़ें।',
          'मेट्रिक अंतर, कंटेनर क्षमता आणि वेग मापन जागतिक व्यापाराशी कसे जोडलेले आहेत ते पहा.'
        ),
        route: { view: 'article', slug: 'understanding-global-maritime-chokepoints-and-supply-chains' },
      });
      resources.push({
        label: pickLang(
          lang,
          'How Adaptive Bitrate Streaming Delivers 4K Cinema Across Variable Networks',
          'एडाप्टिव्ह बिटरेट स्ट्रीमिंग बदलते नेटवर्क पर 4K सिनेमा कैसे पहुँचाती है',
          'अ‍ॅडॅप्टिव्ह बिटरेट स्ट्रीमिंग बदलत्या नेटवर्कवर 4K चित्रपट कसे पोहोचवते'
        ),
        description: pickLang(
          lang,
          'Convert between decimal MB/GB and binary MiB/GiB used in OTT video streaming.',
          'OTT वीडियो स्ट्रीमिंग में उपयोग होने वाली दशमलव MB/GB और बाइनरी MiB/GiB इकाइयों को बदलें।',
          'OTT व्हिडिओ स्ट्रीमिंगमधील दशमान MB/GB आणि बायनरी MiB/GiB एककांचे रूपांतर पहा.'
        ),
        route: { view: 'article', slug: 'how-adaptive-bitrate-streaming-delivers-4k-cinema-worldwide' },
      });
      resources.push({
        label: t.tools.items['percentage-calculator'].name,
        description: t.tools.items['percentage-calculator'].description,
        route: { view: 'tools', toolId: 'percentage-calculator' },
      });
    }
    return resources;
  }, [activeTool, lang, t.careers.highlightTracks, t.tools.items]);

  return (
    <div>
      <section className="bg-[#0b1324] text-white border-b border-white/10 py-10">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-400 mb-3">
            <a
              href={routeToUrl({ view: 'home' }, lang)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onNavigate({ view: 'home' });
              }}
              className="hover:text-white cursor-pointer"
            >
              {t.common.home}
            </a>{' '}
            /{' '}
            {isSpecificToolRoute ? (
              <>
                <a
                  href={routeToUrl({ view: 'tools' }, lang)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    onNavigate({ view: 'tools' });
                  }}
                  className="hover:text-white cursor-pointer"
                >
                  {t.footer.freeOnlineTools}
                </a>{' '}
                / <span className="text-slate-200">{t.tools.items[activeTool].name}</span>
              </>
            ) : (
              <span className="text-slate-200">{t.footer.freeOnlineTools}</span>
            )}
          </nav>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2">
            {t.tools.kicker}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            {isSpecificToolRoute ? t.tools.items[activeTool].name : t.tools.title}
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm sm:text-base text-slate-300">
            {isSpecificToolRoute ? t.tools.items[activeTool].description : t.tools.subtitle}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
        {/* Tool Selector Tabs */}
        <div
          role="tablist"
          aria-label={t.footer.freeOnlineTools}
          className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1.5 mb-8"
        >
          {TOOL_IDS.map((toolId) => (
            <a
              key={toolId}
              href={routeToUrl({ view: 'tools', toolId }, lang)}
              role="tab"
              aria-selected={activeTool === toolId}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                trackToolUsage({ toolName: toolId, action: 'select_tab', location: 'tools_hub' });
                onSelectTool(toolId);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTool === toolId
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.tools.items[toolId].name}
            </a>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6">
            {/* 1. WORD COUNTER */}
            {activeTool === 'word-counter' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold text-slate-900">
                    {t.tools.items['word-counter'].name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      trackToolUsage({ toolName: 'word-counter', action: 'clear', location: 'tools_hub' });
                      setWordText('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.tools.wordCounter.clearBtn}</span>
                  </button>
                </div>

                <textarea
                  rows={8}
                  value={wordText}
                  onChange={(e) => {
                    markToolInteracted('word-counter');
                    setWordText(e.target.value);
                  }}
                  aria-label={t.tools.wordCounter.inputLabel}
                  placeholder={t.tools.wordCounter.placeholder}
                  className="w-full rounded-lg border border-slate-300 p-4 text-sm leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {[
                    [t.tools.wordCounter.words, wordStats.wordCount],
                    [t.tools.wordCounter.characters, wordStats.charWithSpaces],
                    [t.tools.charCounter.noSpaces, wordStats.charWithoutSpaces],
                    [t.tools.wordCounter.sentences, wordStats.sentences],
                    [t.tools.wordCounter.paragraphs, wordStats.paragraphs],
                    [t.tools.wordCounter.readingTime, wordStats.readingLabel],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="text-xs text-slate-500">{label}</div>
                      <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                        {val}
                      </div>
                    </div>
                  ))}
                </div>

                {wordStats.topWords.length > 0 && (
                  <div className="border-t border-slate-200 pt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      {t.tools.wordCounter.topTerms}
                    </h3>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-700">
                      {wordStats.topWords.map(([term, count]) => (
                        <span key={term} className="font-mono-tabular">
                          {term}: <strong>{count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. PERCENTAGE CALCULATOR */}
            {activeTool === 'percentage-calculator' && (
              <div className="space-y-8">
                <h2 className="font-display text-2xl font-semibold text-slate-900">
                  {t.tools.items['percentage-calculator'].name}
                </h2>

                <div className="space-y-6 divide-y divide-slate-200">
                  <div className="pt-1">
                    <h3 className="text-sm font-semibold text-slate-800 mb-3">
                      1. {t.tools.percentageCalc.mode1Title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="number"
                        value={pctA}
                        onChange={(e) => {
                          markToolInteracted('percentage-calculator');
                          setPctA(e.target.value);
                        }}
                        aria-label="Percentage value"
                        className="w-28 rounded-lg border border-slate-300 px-3 py-2 font-mono-tabular text-sm focus:border-blue-600 focus:outline-none"
                      />
                      <span className="text-sm text-slate-600">%</span>
                      <input
                        type="number"
                        value={pctB}
                        onChange={(e) => {
                          markToolInteracted('percentage-calculator');
                          setPctB(e.target.value);
                        }}
                        aria-label="Base number"
                        className="w-32 rounded-lg border border-slate-300 px-3 py-2 font-mono-tabular text-sm focus:border-blue-600 focus:outline-none"
                      />
                      <span className="text-sm text-slate-600">=</span>
                      <span className="font-mono-tabular text-xl font-semibold text-blue-600">
                        {pctResults.percentOf}
                      </span>
                    </div>
                  </div>

                  <div className="pt-6">
                    <h3 className="text-sm font-semibold text-slate-800 mb-3">
                      2. {t.tools.percentageCalc.mode2Title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="number"
                        value={partVal}
                        onChange={(e) => {
                          markToolInteracted('percentage-calculator');
                          setPartVal(e.target.value);
                        }}
                        aria-label="Part value"
                        className="w-28 rounded-lg border border-slate-300 px-3 py-2 font-mono-tabular text-sm focus:border-blue-600 focus:outline-none"
                      />
                      <span className="text-sm text-slate-600">/</span>
                      <input
                        type="number"
                        value={wholeVal}
                        onChange={(e) => {
                          markToolInteracted('percentage-calculator');
                          setWholeVal(e.target.value);
                        }}
                        aria-label="Whole value"
                        className="w-32 rounded-lg border border-slate-300 px-3 py-2 font-mono-tabular text-sm focus:border-blue-600 focus:outline-none"
                      />
                      <span className="text-sm text-slate-600">=</span>
                      <span className="font-mono-tabular text-xl font-semibold text-blue-600">
                        {pctResults.whatPercent}
                      </span>
                    </div>
                  </div>

                  <div className="pt-6">
                    <h3 className="text-sm font-semibold text-slate-800 mb-3">
                      3. {t.tools.percentageCalc.mode3Title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="number"
                        value={fromVal}
                        onChange={(e) => {
                          markToolInteracted('percentage-calculator');
                          setFromVal(e.target.value);
                        }}
                        aria-label="Initial value"
                        className="w-28 rounded-lg border border-slate-300 px-3 py-2 font-mono-tabular text-sm focus:border-blue-600 focus:outline-none"
                      />
                      <span className="text-sm text-slate-600">→</span>
                      <input
                        type="number"
                        value={toVal}
                        onChange={(e) => {
                          markToolInteracted('percentage-calculator');
                          setToVal(e.target.value);
                        }}
                        aria-label="New value"
                        className="w-28 rounded-lg border border-slate-300 px-3 py-2 font-mono-tabular text-sm focus:border-blue-600 focus:outline-none"
                      />
                      <span className="text-sm text-slate-600">=</span>
                      <span className="font-mono-tabular text-xl font-semibold text-blue-600">
                        {pctResults.percentChange}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. AGE CALCULATOR */}
            {activeTool === 'age-calculator' && (
              <div className="space-y-6">
                <h2 className="font-display text-2xl font-semibold text-slate-900">
                  {t.tools.items['age-calculator'].name}
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="dob-input" className="block text-xs font-medium text-slate-600 mb-1.5">
                      {t.tools.ageCalc.dobLabel}
                    </label>
                    <input
                      id="dob-input"
                      type="date"
                      value={birthDate}
                      onChange={(e) => {
                        markToolInteracted('age-calculator');
                        setBirthDate(e.target.value);
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono-tabular text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ref-date-input" className="block text-xs font-medium text-slate-600 mb-1.5">
                      {t.tools.ageCalc.targetLabel}
                    </label>
                    <input
                      id="ref-date-input"
                      type="date"
                      value={targetDate}
                      onChange={(e) => {
                        markToolInteracted('age-calculator');
                        setTargetDate(e.target.value);
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono-tabular text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                {ageResult.error ? (
                  <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    {ageResult.error}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 sm:col-span-3">
                      <div className="text-xs text-slate-500">
                        {pickLang(lang, 'Exact Chronological Age', 'सटीक कालानुक्रमिक आयु', 'अचूक कालक्रमानुसार वय')}
                      </div>
                      <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                        {ageResult.years} {t.tools.ageCalc.years}, {ageResult.months} {t.tools.ageCalc.months}, {ageResult.days} {t.tools.ageCalc.days}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="text-xs text-slate-500">{t.tools.ageCalc.totalDays}</div>
                      <div className="mt-1 font-mono-tabular text-xl font-semibold text-slate-900">
                        {ageResult.totalDays?.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="text-xs text-slate-500">
                        {pickLang(lang, 'Total Weeks', 'कुल सप्ताह', 'एकूण आठवडे')}
                      </div>
                      <div className="mt-1 font-mono-tabular text-xl font-semibold text-slate-900">
                        {ageResult.totalWeeks?.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="text-xs text-slate-500">{t.tools.ageCalc.nextBirthday}</div>
                      <div className="mt-1 font-mono-tabular text-xl font-semibold text-blue-600">
                        {ageResult.daysUntilNext} {t.tools.ageCalc.days}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. UNIT CONVERTER */}
            {activeTool === 'unit-converter' && (
              <div className="space-y-6">
                <h2 className="font-display text-2xl font-semibold text-slate-900">
                  {t.tools.items['unit-converter'].name}
                </h2>

                <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
                  {(
                    [
                      ['length', t.tools.unitConverter.categories.length],
                      ['mass', t.tools.unitConverter.categories.mass],
                      ['temperature', t.tools.unitConverter.categories.temperature],
                      ['data', t.tools.unitConverter.categories.data],
                      ['speed', t.tools.unitConverter.categories.speed],
                    ] as Array<[UnitCategory, string]>
                  ).map(([catKey, label]) => (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => handleCategorySwitch(catKey)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        unitCat === catKey
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="unit-value" className="block text-xs font-medium text-slate-600 mb-1.5">
                      {t.tools.unitConverter.valueLabel}
                    </label>
                    <input
                      id="unit-value"
                      type="number"
                      value={unitInput}
                      onChange={(e) => {
                        markToolInteracted('unit-converter');
                        setUnitInput(e.target.value);
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono-tabular text-sm focus:border-blue-600 focus:outline-none"
                    />
                    <select
                      aria-label={t.tools.unitConverter.fromLabel}
                      value={unitFrom}
                      onChange={(e) => {
                        markToolInteracted('unit-converter');
                        setUnitFrom(e.target.value);
                      }}
                      className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    >
                      {unitOptions.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="block text-xs font-medium text-slate-600 mb-1.5">
                      {t.tools.unitConverter.resultLabel}
                    </div>
                    <div className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-sm font-semibold text-blue-600">
                      {convertedValue}
                    </div>
                    <select
                      aria-label={t.tools.unitConverter.toLabel}
                      value={unitTo}
                      onChange={(e) => setUnitTo(e.target.value)}
                      className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    >
                      {unitOptions.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* 5. TEXT CASE CONVERTER */}
            {activeTool === 'text-case-converter' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold text-slate-900">
                    {t.tools.items['text-case-converter'].name}
                  </h2>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(caseInput);
                      trackToolUsage({ toolName: 'text-case-converter', action: 'copy_output', location: 'tools_hub' });
                      setCaseCopied(true);
                      window.setTimeout(() => setCaseCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {caseCopied ? <Check className="h-3.5 w-3.5 text-blue-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{caseCopied ? t.tools.textCase.copiedBtn : t.tools.textCase.copyBtn}</span>
                  </button>
                </div>

                <textarea
                  rows={6}
                  value={caseInput}
                  onChange={(e) => {
                    markToolInteracted('text-case-converter');
                    setCaseInput(e.target.value);
                  }}
                  aria-label={t.tools.textCase.inputLabel}
                  placeholder={t.tools.textCase.placeholder}
                  className="w-full rounded-lg border border-slate-300 p-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['upper', 'UPPERCASE'],
                      ['lower', 'lowercase'],
                      ['title', 'Title Case'],
                      ['sentence', 'Sentence case'],
                      ['camel', 'camelCase'],
                      ['snake', 'snake_case'],
                      ['kebab', 'kebab-case'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => transformCase(mode)}
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-blue-600 hover:text-blue-600 transition-colors cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 6. CHARACTER COUNTER */}
            {activeTool === 'character-counter' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold text-slate-900">
                    {t.tools.items['character-counter'].name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      trackToolUsage({ toolName: 'character-counter', action: 'clear', location: 'tools_hub' });
                      setCharText('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.tools.wordCounter.clearBtn}</span>
                  </button>
                </div>

                <textarea
                  rows={6}
                  value={charText}
                  onChange={(e) => {
                    markToolInteracted('character-counter');
                    setCharText(e.target.value);
                  }}
                  aria-label={t.tools.charCounter.inputLabel}
                  placeholder={t.tools.charCounter.placeholder}
                  className="w-full rounded-lg border border-slate-300 p-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    [t.tools.charCounter.totalChars, charStats.total],
                    [t.tools.charCounter.noSpaces, charStats.noSpaces],
                    [t.tools.charCounter.bytesUtf8, charStats.bytes],
                    [t.tools.charCounter.lines, charStats.lines],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="text-xs text-slate-500">{label}</div>
                      <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
                        {val}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-700">
                    <span>{t.tools.charCounter.seoTitleStatus}:</span>
                    <span className="font-medium text-slate-900">{charStats.titleStatus}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-700">
                    <span>{t.tools.charCounter.seoMetaStatus}:</span>
                    <span className="font-medium text-slate-900">{charStats.metaStatus}</span>
                  </div>
                </div>
              </div>
            )}
            {/* Helpful Tool Methodology & Reference Guide */}
            <section className="mt-8 border-t border-slate-200 pt-6 space-y-2.5">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {activeGuide.heading}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {activeGuide.overview}
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
                {activeGuide.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </section>

            {/* Visible Tool FAQs (aligned with FAQPage JSON-LD) */}
            <section className="mt-8 border-t border-slate-200 pt-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {t.article.faqHeading}
              </h2>
              <div className="space-y-3">
                {activeFaqs.map((faq) => (
                  <div key={faq.question} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    <h3 className="text-sm font-semibold text-slate-900">{faq.question}</h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Reciprocal Contextual Internal Guides & Tools */}
            <section className="mt-8 border-t border-slate-200 pt-6 space-y-3">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {t.tools.relatedReadingHeading}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {contextualResources.map((item) => (
                  <a
                    key={item.label}
                    href={routeToUrl(item.route, lang)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      onNavigate(item.route);
                    }}
                    className="rounded-lg border border-slate-200 bg-white p-3.5 hover:border-blue-400 hover:bg-blue-50/40 transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-blue-700">{item.label}</div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.description}</p>
                  </a>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <AdSlot variant="rectangle" slotName="tools-sidebar" />
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="font-display text-lg font-semibold text-slate-900 mb-2">
                {t.tools.browserLocalBadge}
              </h2>
              <p className="text-xs leading-relaxed text-slate-600">
                {pickLang(
                  lang,
                  'All six TRENDVERSE utilities execute directly inside your device browser using vanilla JavaScript math and string APIs. Your inputs are never sent to external servers.',
                  'TRENDVERSE के सभी छह टूल सीधे आपके ब्राउज़र में चलते हैं। आपका कोई भी टेक्स्ट या डेटा किसी बाहरी सर्वर पर नहीं भेजा जाता।',
                  'TRENDVERSE मधील सर्व सहा साधने थेट तुमच्या ब्राउझरमध्ये कार्य करतात. तुमचा मजकूर किंवा आकडेवारी कोणत्याही बाह्य सर्व्हरवर पाठवली जात नाही.'
                )}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
