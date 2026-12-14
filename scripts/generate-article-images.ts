import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'public', 'images', 'articles');

interface ArticlePlateSpec {
  slug: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
  secondary: string;
  deskTag: string;
  headline: string;
  drawOps: string[];
}

function gridOps(): string[] {
  const ops: string[] = ['stroke "rgba(148,163,184,0.08)"', 'stroke-width 1.5'];
  for (let x = 80; x < 1600; x += 80) {
    ops.push(`line ${x},0 ${x},810`);
  }
  for (let y = 80; y < 810; y += 80) {
    ops.push(`line 0,${y} 1600,${y}`);
  }
  return ops;
}

const PLATES: ArticlePlateSpec[] = [
  {
    slug: 'how-modern-ai-inference-infrastructure-scales-globally',
    bgTop: '#060B16',
    bgBottom: '#10203E',
    accent: '#2563EB',
    secondary: '#60A5FA',
    deskTag: 'TECHNOLOGY & AI  ·  DISTRIBUTED INFERENCE',
    headline: 'AI Inference Architecture & Edge Routing',
    drawOps: [
      'fill "rgba(37,99,235,0.14)" stroke "rgba(96,165,250,0.35)" stroke-width 2 circle 1160,420 1160,115',
      'fill "rgba(37,99,235,0.10)" stroke "rgba(148,163,184,0.28)" stroke-width 2 circle 1160,420 1160,225',
      'fill none stroke "#3B82F6" stroke-width 6 polyline 220,640 490,410 780,500 1080,270 1380,340',
      'fill none stroke "rgba(148,163,184,0.48)" stroke-width 3 polyline 220,490 490,410 740,260 1080,270 1300,550',
      'fill "rgba(11,19,36,0.88)" stroke "rgba(59,130,246,0.55)" stroke-width 2 roundrectangle 160,145 550,345 14,14',
      'fill "rgba(255,255,255,0.88)" stroke none roundrectangle 195,185 415,201 7,7',
      'fill "rgba(96,165,250,0.62)" roundrectangle 195,222 490,234 5,5',
      'fill "#2563EB" roundrectangle 195,258 355,304 8,8',
      'fill "rgba(255,255,255,0.12)" stroke "rgba(148,163,184,0.35)" stroke-width 1.5 roundrectangle 375,258 505,304 8,8',
      'fill "#0B1324" stroke "#60A5FA" stroke-width 4 circle 220,640 220,624',
      'fill "#2563EB" stroke "#FFFFFF" stroke-width 4 circle 490,410 490,390',
      'fill "#0B1324" stroke "#60A5FA" stroke-width 4 circle 780,500 780,484',
      'fill "#2563EB" stroke "#FFFFFF" stroke-width 4 circle 1080,270 1080,248',
      'fill "#0B1324" stroke "#60A5FA" stroke-width 4 circle 1380,340 1380,324',
    ],
  },
  {
    slug: 'understanding-global-maritime-chokepoints-and-supply-chains',
    bgTop: '#07111F',
    bgBottom: '#0F253E',
    accent: '#0284C7',
    secondary: '#38BDF8',
    deskTag: 'WORLD AFFAIRS  ·  MARITIME CORRIDORS',
    headline: 'Global Shipping Lanes & Digital Port Customs',
    drawOps: [
      'fill none stroke "rgba(148,163,184,0.28)" stroke-width 2 circle 960,440 960,140',
      'fill none stroke "rgba(56,189,248,0.45)" stroke-width 2.5 ellipse 960,440 160,300 0,360',
      'fill none stroke "rgba(148,163,184,0.30)" stroke-width 2 ellipse 960,440 300,105 0,360',
      'stroke "rgba(56,189,248,0.55)" stroke-width 2 line 200,440 1400,440',
      'fill none stroke "#38BDF8" stroke-width 6 path "M 220,650 Q 650,250 1380,280"',
      'fill none stroke "rgba(255,255,255,0.45)" stroke-width 3 path "M 280,250 Q 760,540 1320,600"',
      'fill "rgba(7,17,31,0.9)" stroke "rgba(56,189,248,0.5)" stroke-width 2 roundrectangle 160,145 500,310 12,12',
      'fill "#0284C7" stroke none roundrectangle 195,185 285,232 4,4',
      'fill "rgba(56,189,248,0.38)" roundrectangle 298,185 388,232 4,4',
      'fill "rgba(255,255,255,0.20)" roundrectangle 402,185 462,232 4,4',
      'fill "rgba(148,163,184,0.42)" roundrectangle 195,254 445,266 5,5',
      'fill "#0284C7" stroke "#FFFFFF" stroke-width 3 circle 220,650 220,636',
      'fill "#FFFFFF" stroke "#0284C7" stroke-width 5 circle 805,390 805,372',
      'fill "#38BDF8" stroke "#FFFFFF" stroke-width 3 circle 1380,280 1380,266',
    ],
  },
  {
    slug: 'how-central-banks-measure-core-inflation-and-purchasing-power',
    bgTop: '#0A1020',
    bgBottom: '#192642',
    accent: '#2563EB',
    secondary: '#93C5FD',
    deskTag: 'BUSINESS & FINANCE  ·  MONETARY POLICY',
    headline: 'Core Inflation Baskets & Purchasing Power',
    drawOps: [
      'stroke "rgba(148,163,184,0.45)" stroke-width 2.5 line 200,700 1400,700',
      'fill "rgba(148,163,184,0.22)" stroke "rgba(148,163,184,0.38)" stroke-width 1.5 roundrectangle 250,440 360,700 6,6',
      'fill "rgba(148,163,184,0.24)" roundrectangle 420,370 530,700 6,6',
      'fill "rgba(148,163,184,0.22)" roundrectangle 590,400 700,700 6,6',
      'fill "#2563EB" stroke "#93C5FD" stroke-width 2 roundrectangle 760,260 870,700 6,6',
      'fill "rgba(59,130,246,0.48)" stroke "rgba(147,197,253,0.45)" stroke-width 1.5 roundrectangle 930,320 1040,700 6,6',
      'fill "rgba(148,163,184,0.24)" roundrectangle 1100,380 1210,700 6,6',
      'fill none stroke "#FFFFFF" stroke-width 6 polyline 240,515 475,415 645,440 815,245 985,295 1260,340',
      'fill "#2563EB" stroke "#FFFFFF" stroke-width 4 circle 815,245 815,230',
      'fill "#93C5FD" stroke "#FFFFFF" stroke-width 3 circle 1260,340 1260,328',
      'fill "rgba(10,16,32,0.88)" stroke "rgba(147,197,253,0.4)" stroke-width 1.5 roundrectangle 160,145 580,265 12,12',
      'fill "#FFFFFF" stroke none roundrectangle 195,180 380,196 7,7',
      'fill "rgba(147,197,253,0.58)" roundrectangle 195,214 525,226 5,5',
    ],
  },
  {
    slug: 'why-deep-space-observatories-operate-in-the-infrared-spectrum',
    bgTop: '#040814',
    bgBottom: '#111C38',
    accent: '#D97706',
    secondary: '#FBBF24',
    deskTag: 'SCIENCE & SPACE  ·  INFRARED OBSERVATORIES',
    headline: 'Cosmic Redshift & L2 Cryogenic Telescopes',
    drawOps: [
      'fill "rgba(217,119,6,0.85)" stroke "#FCD34D" stroke-width 3 circle 840,435 840,345',
      'fill none stroke "rgba(251,191,36,0.38)" stroke-width 2 circle 840,435 840,290',
      'fill none stroke "rgba(148,163,184,0.42)" stroke-width 2.5 ellipse 840,435 440,145 0,360',
      'fill none stroke "rgba(59,130,246,0.65)" stroke-width 3.5 ellipse 840,435 560,210 0,360',
      'fill "#FBBF24" stroke "#FFFFFF" stroke-width 2.5 polygon 1220,240 1255,260 1255,300 1220,320 1185,300 1185,260',
      'fill "#60A5FA" stroke "#FFFFFF" stroke-width 3 circle 410,520 410,504',
      'fill "#FFFFFF" stroke none circle 240,210 240,206',
      'fill "#FDE68A" circle 1390,180 1390,175',
      'fill "#FFFFFF" circle 1310,670 1310,666',
      'fill "#93C5FD" circle 330,680 330,676',
      'fill "rgba(4,8,20,0.84)" stroke "rgba(251,191,36,0.4)" stroke-width 1.5 roundrectangle 160,150 540,225 10,10',
      'fill "#FBBF24" stroke none roundrectangle 190,180 315,194 6,6',
      'fill "rgba(96,165,250,0.65)" roundrectangle 335,180 505,194 6,6',
    ],
  },
  {
    slug: 'how-adaptive-bitrate-streaming-delivers-4k-cinema-worldwide',
    bgTop: '#080C18',
    bgBottom: '#1A1F3C',
    accent: '#2563EB',
    secondary: '#818CF8',
    deskTag: 'ENTERTAINMENT  ·  ADAPTIVE BITRATE 4K',
    headline: 'HLS, MPEG-DASH, AV1 Codecs & CDN Edge Delivery',
    drawOps: [
      'fill "rgba(11,19,36,0.75)" stroke "rgba(148,163,184,0.38)" stroke-width 2.5 roundrectangle 280,155 1360,695 22,22',
      'fill "rgba(37,99,235,0.16)" stroke "rgba(129,140,248,0.58)" stroke-width 2.5 roundrectangle 360,215 1280,605 12,12',
      'fill "rgba(11,19,36,0.72)" stroke "#FFFFFF" stroke-width 3 circle 820,410 820,300',
      'fill "#3B82F6" stroke none polygon 792,362 882,410 792,458',
      'fill "rgba(148,163,184,0.32)" roundrectangle 360,638 1280,650 5,5',
      'fill "#3B82F6" roundrectangle 360,638 940,650 5,5',
      'fill "#FFFFFF" circle 940,644 940,632',
      'fill "#1E293B" stroke "#60A5FA" stroke-width 2 roundrectangle 155,270 300,318 8,8',
      'fill "#1E293B" stroke "#818CF8" stroke-width 2 roundrectangle 155,340 300,388 8,8',
      'fill "#2563EB" stroke none roundrectangle 155,410 300,458 8,8',
    ],
  },
  {
    slug: 'principles-of-biophilic-daylighting-in-modern-civic-workspaces',
    bgTop: '#091522',
    bgBottom: '#142A3A',
    accent: '#0D9488',
    secondary: '#5EEAD4',
    deskTag: 'LIFESTYLE  ·  DAYLIGHTING & ACOUSTICS',
    headline: 'Architectural Daylighting & Acoustic Zoning',
    drawOps: [
      'fill "rgba(13,148,136,0.20)" stroke "#5EEAD4" stroke-width 3 polygon 280,275 800,130 1320,275',
      'fill "rgba(9,21,34,0.72)" stroke "rgba(148,163,184,0.40)" stroke-width 2.5 rectangle 280,275 1320,715',
      'stroke "rgba(94,234,212,0.48)" stroke-width 2 line 280,385 1320,385',
      'stroke "rgba(148,163,184,0.30)" stroke-width 2 line 540,275 540,715',
      'stroke "rgba(148,163,184,0.30)" stroke-width 2 line 800,275 800,715',
      'stroke "rgba(148,163,184,0.30)" stroke-width 2 line 1060,275 1060,715',
      'fill "rgba(94,234,212,0.14)" stroke none polygon 560,275 780,275 950,600 420,600',
      'fill "rgba(255,255,255,0.08)" stroke "rgba(255,255,255,0.48)" stroke-width 2 rectangle 705,530 895,715',
      'fill "rgba(251,191,36,0.26)" stroke "#FCD34D" stroke-width 2 circle 1220,175 1220,125',
    ],
  },
  {
    slug: 'engineering-zero-cls-digital-publications-for-global-mobile-readers',
    bgTop: '#060B16',
    bgBottom: '#132445',
    accent: '#2563EB',
    secondary: '#60A5FA',
    deskTag: 'TECHNOLOGY & AI  ·  ZERO-CLS ENGINEERING',
    headline: 'Core Web Vitals, Reserved Frames & Mobile Speed',
    drawOps: [
      'fill "rgba(11,19,36,0.88)" stroke "rgba(148,163,184,0.40)" stroke-width 2.5 roundrectangle 200,140 960,720 18,18',
      'fill "rgba(37,99,235,0.22)" stroke "#3B82F6" stroke-width 2.5 roundrectangle 250,190 910,410 12,12',
      'fill "rgba(255,255,255,0.88)" stroke none roundrectangle 250,440 670,464 6,6',
      'fill "rgba(148,163,184,0.45)" roundrectangle 250,486 870,500 5,5',
      'fill "rgba(148,163,184,0.35)" roundrectangle 250,516 830,530 5,5',
      'fill "rgba(96,165,250,0.14)" stroke "rgba(96,165,250,0.50)" stroke-width 2 roundrectangle 250,566 910,680 10,10',
      'fill "rgba(11,19,36,0.92)" stroke "#60A5FA" stroke-width 3 roundrectangle 1020,170 1390,720 26,26',
      'fill "rgba(37,99,235,0.28)" stroke "#3B82F6" stroke-width 2 roundrectangle 1055,225 1355,390 10,10',
      'fill "#FFFFFF" stroke none roundrectangle 1055,420 1295,438 5,5',
      'fill "rgba(148,163,184,0.45)" roundrectangle 1055,456 1335,468 4,4',
      'fill "rgba(148,163,184,0.35)" roundrectangle 1055,484 1315,496 4,4',
      'fill "rgba(37,99,235,0.16)" stroke "rgba(96,165,250,0.48)" stroke-width 1.5 roundrectangle 1055,535 1355,645 10,10',
    ],
  },
  {
    slug: 'understanding-real-yield-inflation-adjustment-and-compounding-horizons',
    bgTop: '#070E1D',
    bgBottom: '#162442',
    accent: '#2563EB',
    secondary: '#34D399',
    deskTag: 'BUSINESS & FINANCE  ·  REAL YIELD & COMPOUNDING',
    headline: 'Fisher Equation, Fee Drag & Purchasing Power',
    drawOps: [
      'stroke "rgba(148,163,184,0.48)" stroke-width 2.5 line 220,680 1380,680',
      'stroke "rgba(148,163,184,0.48)" stroke-width 2.5 line 220,170 220,680',
      'fill none stroke "#60A5FA" stroke-width 6 path "M 220,640 Q 650,565 960,390 T 1360,185"',
      'fill none stroke "#34D399" stroke-width 6 path "M 220,640 Q 680,600 980,485 T 1360,355"',
      'fill none stroke "rgba(248,113,113,0.78)" stroke-width 4 path "M 220,640 Q 720,630 1020,585 T 1360,530"',
      'fill "#60A5FA" stroke "#FFFFFF" stroke-width 3 circle 1360,185 1360,171',
      'fill "#34D399" stroke "#FFFFFF" stroke-width 3 circle 1360,355 1360,341',
      'fill "#F87171" stroke "#FFFFFF" stroke-width 2.5 circle 1360,530 1360,519',
      'fill "rgba(7,14,29,0.9)" stroke "rgba(52,211,153,0.45)" stroke-width 1.5 roundrectangle 280,175 660,320 12,12',
      'fill "#60A5FA" stroke none roundrectangle 315,210 475,222 6,6',
      'fill "#34D399" roundrectangle 315,242 535,254 6,6',
      'fill "rgba(248,113,113,0.72)" roundrectangle 315,274 505,284 5,5',
    ],
  },
];

function generateAll(): void {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const baseGrid = gridOps();

  for (const spec of PLATES) {
    const png1600Path = path.join(OUT_DIR, `${spec.slug}-1600.png`);
    const webp1600Path = path.join(OUT_DIR, `${spec.slug}-1600.webp`);
    const webp800Path = path.join(OUT_DIR, `${spec.slug}-800.webp`);

    const footerOps = [
      'fill "rgba(6,11,22,0.86)" stroke none rectangle 0,770 1600,900',
      'stroke "rgba(148,163,184,0.28)" stroke-width 1.5 line 0,770 1600,770',
    ];

    const inlineDraw = [...baseGrid, ...spec.drawOps, ...footerOps].join('\n');

    execFileSync('convert', [
      '-size',
      '1600x900',
      `gradient:${spec.bgTop}-${spec.bgBottom}`,
      '-draw',
      inlineDraw,
      '-font',
      'DejaVu-Sans-Bold',
      '-pointsize',
      '24',
      '-fill',
      '#FFFFFF',
      '-annotate',
      '+72+845',
      'TRENDVERSE',
      '-font',
      'DejaVu-Sans',
      '-pointsize',
      '18',
      '-fill',
      spec.secondary,
      '-annotate',
      '+275+844',
      spec.deskTag,
      '-font',
      'DejaVu-Serif-Bold',
      '-pointsize',
      '26',
      '-fill',
      '#E2E8F0',
      '-gravity',
      'SouthEast',
      '-annotate',
      '+72+38',
      spec.headline,
      '-strip',
      png1600Path,
    ]);

    execFileSync('convert', [png1600Path, '-quality', '88', '-strip', webp1600Path]);
    execFileSync('convert', [png1600Path, '-resize', '800x450!', '-quality', '85', '-strip', webp800Path]);

    const dims = execFileSync('identify', ['-format', '%wx%h', png1600Path], { encoding: 'utf-8' }).trim();
    console.log(`Generated ${spec.slug}: PNG ${dims} + WebP (1600w & 800w)`);
  }
}

generateAll();
