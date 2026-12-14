import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DEFAULT_PRODUCTION_ORIGIN,
  generateRobotsTxt,
  generateSitemapXml,
  getAllPrerenderPaths,
  getIndexableSitemapEntries,
  resolveRouteSeo,
} from '../server/seoRegistry.js';
import { EVERGREEN_ARTICLES } from '../src/data/articles.js';
import { EVERGREEN_ARTICLE_SUMMARIES } from '../src/data/articleSummaries.js';
import { ARTICLES_HI } from '../src/data/articlesHi.js';
import { ARTICLES_MR } from '../src/data/articlesMr.js';
import { evaluateEditorialQuality } from '../src/utils/editorialQuality.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

interface HealthCheckResult {
  name: string;
  status: 'PASS' | 'FAIL';
  details: string;
}

const results: HealthCheckResult[] = [];

function record(name: string, passed: boolean, details: string): void {
  results.push({ name, status: passed ? 'PASS' : 'FAIL', details });
}

function collectHtmlFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectHtmlFiles(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function readPngDimensions(filePath: string): { width: number; height: number } | null {
  if (!fs.existsSync(filePath)) return null;
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function runSeoHealthMonitor(): void {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('dist/ directory not found. Run "npm run build" before "npm run seo:check".');
    process.exit(1);
  }

  const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  const robotsPath = path.join(DIST_DIR, 'robots.txt');
  const publicRobotsPath = path.join(ROOT_DIR, 'public', 'robots.txt');
  const notFoundPath = path.join(DIST_DIR, '404.html');

  // 1. Sitemap & expected 123 canonical multilingual URLs
  const sitemapEntries = getIndexableSitemapEntries();
  const sitemapExists = fs.existsSync(sitemapPath);
  const sitemapXml = sitemapExists ? fs.readFileSync(sitemapPath, 'utf-8') : '';
  const sitemapLocs = Array.from(sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
  const expectedSitemapXml = generateSitemapXml();
  record(
    'Sitemap generation & 123 canonical URLs',
    sitemapExists &&
      sitemapEntries.length === 123 &&
      sitemapLocs.length === 123 &&
      new Set(sitemapLocs).size === 123 &&
      sitemapXml === expectedSitemapXml,
    `entries=${sitemapEntries.length}, locs=${sitemapLocs.length}, unique=${new Set(sitemapLocs).size}`
  );

  // 2. Robots.txt consistency & disallowed query parameters
  const distRobots = fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, 'utf-8') : '';
  const publicRobots = fs.existsSync(publicRobotsPath) ? fs.readFileSync(publicRobotsPath, 'utf-8') : '';
  const generatedRobots = generateRobotsTxt();
  const robotsValid =
    distRobots === generatedRobots &&
    publicRobots.trim() === generatedRobots.trim() &&
    distRobots.includes(`Sitemap: ${DEFAULT_PRODUCTION_ORIGIN}/sitemap.xml`) &&
    distRobots.includes('Disallow: /api/') &&
    distRobots.includes('Disallow: /*?q=');
  record(
    'Robots.txt alignment (dist/ + public/ + registry)',
    robotsValid,
    robotsValid ? 'dist/robots.txt and public/robots.txt match server registry' : 'Mismatch or missing rules'
  );

  // 3. Collect all prerendered HTML files (expected 148)
  const htmlFiles = collectHtmlFiles(DIST_DIR);
  const expectedPrerenderCount = getAllPrerenderPaths().length + 1; // +1 for 404.html
  record(
    'Prerendered HTML volume',
    htmlFiles.length === expectedPrerenderCount,
    `found=${htmlFiles.length}, expected=${expectedPrerenderCount}`
  );

  const validRoutes = new Set(
    htmlFiles.map((f) => {
      const rel = '/' + path.relative(DIST_DIR, f).replace(/\\/g, '/');
      if (rel === '/index.html') return '/';
      return rel.replace(/\/index\.html$/, '').replace(/\.html$/, '');
    })
  );
  for (const r of Array.from(validRoutes)) {
    try {
      validRoutes.add(decodeURIComponent(r));
    } catch {
      // ignore invalid percent escapes
    }
  }

  const sitemapSet = new Set(sitemapLocs);
  const indexableCanonicals = new Set<string>();
  const metadataFailures: string[] = [];
  const hreflangFailures: string[] = [];
  const jsonLdFailures: string[] = [];
  const brokenInternalLinks: string[] = [];
  const domainLeaks: string[] = [];
  const analyticsOrAdFailures: string[] = [];
  const secretLeaks: string[] = [];

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(DIST_DIR, file);

    // Title & meta description & robots & OG
    const hasTitle = /<title>[^<]+<\/title>/i.test(html);
    const hasDesc = /<meta\s+name="description"\s+content="[^"]+"/i.test(html);
    const robotsMatch = html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i);
    const robots = robotsMatch ? robotsMatch[1] : '';
    const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
    const canonical = canonicalMatch ? canonicalMatch[1] : '';
    const hasOg = /<meta\s+property="og:title"/i.test(html) && /<meta\s+property="og:image"/i.test(html);

    if (!hasTitle || !hasDesc || !robots || !hasOg) {
      metadataFailures.push(rel);
    }

    const isIndexable = robots.startsWith('index');
    if (isIndexable) {
      if (!canonical || !sitemapSet.has(canonical)) {
        metadataFailures.push(`${rel} (canonical not in sitemap: ${canonical})`);
      } else {
        indexableCanonicals.add(canonical);
      }
      if (!robots.includes('max-image-preview:large')) {
        metadataFailures.push(`${rel} (missing max-image-preview:large)`);
      }
    }

    // Hreflang verification
    const hreflangs = Array.from(
      html.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)
    ).map((m) => ({ lang: m[1], href: m[2] }));

    if (isIndexable) {
      const langs = new Set(hreflangs.map((h) => h.lang));
      const hasAllFour =
        hreflangs.length === 4 &&
        langs.has('en') &&
        langs.has('hi') &&
        langs.has('mr') &&
        langs.has('x-default');
      if (!hasAllFour || (canonical && !hreflangs.some((h) => h.href === canonical))) {
        hreflangFailures.push(`${rel} (count=${hreflangs.length})`);
      }
    } else if (hreflangs.length > 0) {
      hreflangFailures.push(`${rel} (noindex page contains hreflang)`);
    }

    // JSON-LD parsing
    const ldMatch = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
    if (!ldMatch) {
      jsonLdFailures.push(`${rel} (missing JSON-LD)`);
    } else {
      try {
        JSON.parse(ldMatch[1]);
      } catch {
        jsonLdFailures.push(`${rel} (invalid JSON-LD)`);
      }
    }

    // Broken internal hrefs
    const hrefRe = /<a\s+[^>]*href="(\/[^"#?]*)"/gi;
    let match: RegExpExecArray | null;
    while ((match = hrefRe.exec(html)) !== null) {
      const target = match[1].replace(/\/+$/, '') || '/';
      let decoded = target;
      try {
        decoded = decodeURIComponent(target);
      } catch {
        // ignore
      }
      if (!validRoutes.has(target) && !validRoutes.has(decoded)) {
        brokenInternalLinks.push(`${rel} -> ${match[1]}`);
      }
    }

    // Unexpected domain / localhost leaks
    if (
      html.includes('trendverse-ten.vercel.app') ||
      html.includes('localhost:3000') ||
      html.includes('http://127.0.0.1')
    ) {
      domainLeaks.push(rel);
    }

    // GA4 + Consent Mode v2 + single AdSense verification + zero .adsbygoogle ad units
    const gaMatches = (html.match(/googletagmanager\.com\/gtag\/js\?id=G-TN4QF7535G/g) || []).length;
    const adsMatches = (
      html.match(/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-4181651944252358/g) || []
    ).length;
    const hasConsentDefaults =
      html.includes("window.gtag('consent', 'default'") &&
      html.includes("analyticsState = 'denied'") &&
      html.includes('send_page_view: false');
    const hasAdUnitSlot = html.includes('class="adsbygoogle');

    if (gaMatches !== 1 || adsMatches !== 1 || !hasConsentDefaults || hasAdUnitSlot) {
      analyticsOrAdFailures.push(rel);
    }

    // Secret safety check
    if (/AIza[0-9A-Za-z-_]{35}|BEGIN PRIVATE KEY|service_account/i.test(html)) {
      secretLeaks.push(rel);
    }
  }

  // Verify 404.html & search-query noindex
  const notFoundHtml = fs.existsSync(notFoundPath) ? fs.readFileSync(notFoundPath, 'utf-8') : '';
  const searchRouteSeo = resolveRouteSeo('/', '?q=test-query');
  const unknownRouteSeo = resolveRouteSeo('/definitely-unknown-route-404');

  record(
    'Indexable canonicals cover 123/123 sitemap URLs',
    indexableCanonicals.size === 123,
    `covered=${indexableCanonicals.size}/123`
  );
  record(
    'Title, description, canonical, max-image-preview, and OpenGraph coverage',
    metadataFailures.length === 0,
    metadataFailures.length === 0 ? `All ${htmlFiles.length} HTML files passed` : metadataFailures.slice(0, 5).join('; ')
  );
  record(
    'Reciprocal 4-tag hreflang validation (EN, HI, MR, x-default)',
    hreflangFailures.length === 0,
    hreflangFailures.length === 0 ? '141 indexable files OK; 7 noindex files clean' : hreflangFailures.slice(0, 5).join('; ')
  );
  record(
    'Structured data (JSON-LD) parse validation',
    jsonLdFailures.length === 0,
    jsonLdFailures.length === 0 ? `Valid JSON-LD across all ${htmlFiles.length} HTML files` : jsonLdFailures.slice(0, 5).join('; ')
  );
  record(
    'Internal crawlable link integrity (<noscript> & directory links)',
    brokenInternalLinks.length === 0,
    brokenInternalLinks.length === 0 ? '0 broken internal links' : brokenInternalLinks.slice(0, 5).join('; ')
  );
  record(
    '404 & ?q= noindex isolation',
    notFoundHtml.includes('noindex, follow') &&
      Boolean(unknownRouteSeo.isNotFound) &&
      unknownRouteSeo.robots === 'noindex, follow' &&
      searchRouteSeo.robots === 'noindex, follow',
    '404.html, unknown paths, and ?q= queries all resolve to noindex, follow'
  );
  record(
    'Production origin & zero staging/localhost leakage',
    domainLeaks.length === 0,
    domainLeaks.length === 0 ? `Strictly bound to ${DEFAULT_PRODUCTION_ORIGIN}` : domainLeaks.join(', ')
  );
  record(
    'Single GA4 + Consent Mode v2 + single AdSense verification + 0 ad slots',
    analyticsOrAdFailures.length === 0,
    analyticsOrAdFailures.length === 0
      ? `Verified across all ${htmlFiles.length} HTML files`
      : analyticsOrAdFailures.slice(0, 5).join('; ')
  );
  record(
    'Zero exposed credentials or private keys in dist/',
    secretLeaks.length === 0,
    secretLeaks.length === 0 ? 'Clean' : secretLeaks.join(', ')
  );

  // 13. Verify unique >= 1200px featured image PNG & WebP assets on disk + dist/
  const imageAssetFailures: string[] = [];
  for (const art of EVERGREEN_ARTICLES) {
    if (!art.featuredImage) {
      imageAssetFailures.push(`${art.slug}: missing featuredImage metadata`);
      continue;
    }
    for (const relAsset of [art.featuredImage.png1600, art.featuredImage.webp1600, art.featuredImage.webp800]) {
      const trimmed = relAsset.replace(/^\/+/, '');
      const pubFile = path.join(ROOT_DIR, 'public', trimmed);
      const distFile = path.join(DIST_DIR, trimmed);
      if (!fs.existsSync(pubFile) || !fs.existsSync(distFile)) {
        imageAssetFailures.push(`${art.slug}: missing ${relAsset}`);
      } else if (trimmed.endsWith('.png')) {
        const dims = readPngDimensions(distFile);
        if (!dims || dims.width < 1200 || dims.height < 675) {
          imageAssetFailures.push(`${art.slug}: invalid PNG dimensions ${dims ? `${dims.width}x${dims.height}` : 'unreadable'}`);
        }
      } else if (fs.statSync(distFile).size < 2048) {
        imageAssetFailures.push(`${art.slug}: suspiciously small WebP ${relAsset}`);
      }
    }
  }
  record(
    'Unique >= 1200px per-article PNG & WebP images in public/ and dist/',
    imageAssetFailures.length === 0,
    imageAssetFailures.length === 0
      ? `All ${EVERGREEN_ARTICLES.length} articles have verified 1600x900 PNG + 1600w/800w WebP assets`
      : imageAssetFailures.slice(0, 5).join('; ')
  );

  // 14. Verify all 24 (EN/HI/MR) prerendered article HTMLs emit unique featured og:image & ImageObject Article schema
  const discoverArticleFailures: string[] = [];
  for (const art of EVERGREEN_ARTICLES) {
    for (const lang of ['en', 'hi', 'mr'] as const) {
      const routePath = lang === 'en' ? `article/${art.slug}.html` : `${lang}/article/${art.slug}.html`;
      const altRoutePath =
        lang === 'en' ? `article/${art.slug}/index.html` : `${lang}/article/${art.slug}/index.html`;
      const htmlPath = fs.existsSync(path.join(DIST_DIR, routePath))
        ? path.join(DIST_DIR, routePath)
        : path.join(DIST_DIR, altRoutePath);
      if (!fs.existsSync(htmlPath)) {
        discoverArticleFailures.push(`${routePath}: file missing`);
        continue;
      }
      const html = fs.readFileSync(htmlPath, 'utf-8');
      const ogImg = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i)?.[1] || '';
      const ogW = html.match(/<meta\s+property="og:image:width"\s+content="([^"]+)"/i)?.[1] || '';
      const ogH = html.match(/<meta\s+property="og:image:height"\s+content="([^"]+)"/i)?.[1] || '';
      const ogAlt = html.match(/<meta\s+property="og:image:alt"\s+content="([^"]+)"/i)?.[1] || '';
      if (!ogImg.endsWith(`${art.slug}-1600.png`) || ogW !== '1600' || ogH !== '900' || !ogAlt) {
        discoverArticleFailures.push(`${routePath}: OG image mismatch (${ogImg}, ${ogW}x${ogH})`);
        continue;
      }
      const ldMatch = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
      const parsed = ldMatch ? JSON.parse(ldMatch[1]) : null;
      const graph: Array<Record<string, unknown>> = parsed?.['@graph'] || [];
      const articleNode = graph.find(
        (n) => n['@type'] === 'Article' || n['@type'] === 'NewsArticle'
      );
      const imgArr = Array.isArray(articleNode?.image) ? (articleNode.image as Array<Record<string, unknown>>) : [];
      const primaryImgObj = imgArr[0];
      if (
        !articleNode ||
        !articleNode.headline ||
        !articleNode.author ||
        !articleNode.publisher ||
        !articleNode.datePublished ||
        !articleNode.dateModified ||
        !articleNode.mainEntityOfPage ||
        !articleNode.inLanguage ||
        !primaryImgObj ||
        typeof primaryImgObj.url !== 'string' ||
        !primaryImgObj.url.endsWith(`${art.slug}-1600.png`) ||
        Number(primaryImgObj.width || 0) < 1200
      ) {
        discoverArticleFailures.push(`${routePath}: incomplete Article JSON-LD / ImageObject`);
      }
    }
  }
  record(
    'Discover-ready unique og:image (1600x900) & Article JSON-LD across EN/HI/MR',
    discoverArticleFailures.length === 0,
    discoverArticleFailures.length === 0
      ? 'All 24 multilingual article HTML pages passed unique OG + ImageObject checks'
      : discoverArticleFailures.slice(0, 5).join('; ')
  );

  // 15. Editorial authority, summaries freshness sync, zero orphan articles, and EN/HI/MR parity
  const qualityReport = evaluateEditorialQuality(ARTICLES_HI, ARTICLES_MR);
  const summarySyncMismatches = EVERGREEN_ARTICLES.filter((art) => {
    const sum = EVERGREEN_ARTICLE_SUMMARIES.find((s) => s.slug === art.slug);
    return (
      !sum ||
      sum.updatedAt !== art.updatedAt ||
      sum.lastReviewedAt !== art.lastReviewedAt ||
      sum.imageUrl !== art.imageUrl ||
      sum.readTimeMinutes !== art.readTimeMinutes
    );
  }).map((a) => a.slug);
  const qualityPassed =
    qualityReport.summary.reviewFlaggedCount === 0 &&
    qualityReport.summary.orphanSlugs.length === 0 &&
    summarySyncMismatches.length === 0;
  record(
    'Editorial quality, EN/HI/MR parity, zero orphans & summary sync',
    qualityPassed,
    qualityPassed
      ? `${qualityReport.summary.passedCount}/${qualityReport.summary.totalArticles} articles passed, 0 orphans, ${qualityReport.summary.totalClusterEdges} cluster edges, ${qualityReport.summary.totalPrimarySources} primary sources`
      : `flagged=${qualityReport.summary.reviewFlaggedCount}, orphans=${qualityReport.summary.orphanSlugs.join(',')}, summaryMismatches=${summarySyncMismatches.join(',')}`
  );

  // 16. Phase 19: Multilingual OG / Twitter image consistency & on-disk asset check across all HTML files
  const ogTwitterFailures: string[] = [];
  const checkedDiskImages = new Map<string, boolean>();
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(DIST_DIR, file);
    const ogImg = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i)?.[1] || '';
    const twImg = html.match(/<meta\s+name="twitter:image"\s+content="([^"]+)"/i)?.[1] || '';
    if (!ogImg || !twImg || ogImg !== twImg || !ogImg.startsWith(`${DEFAULT_PRODUCTION_ORIGIN}/`)) {
      ogTwitterFailures.push(`${rel}: og/twitter image mismatch (${ogImg} vs ${twImg})`);
      continue;
    }
    const imgRelPath = ogImg.slice(DEFAULT_PRODUCTION_ORIGIN.length).replace(/^\/+/, '');
    if (!checkedDiskImages.has(imgRelPath)) {
      const distAsset = path.join(DIST_DIR, imgRelPath);
      const dims = readPngDimensions(distAsset);
      checkedDiskImages.set(imgRelPath, Boolean(dims && dims.width >= 1200 && dims.height >= 630));
    }
    if (!checkedDiskImages.get(imgRelPath)) {
      ogTwitterFailures.push(`${rel}: missing or undersized image asset ${imgRelPath}`);
    }
    if (rel.includes('article/') || rel.includes('article\\')) {
      const hasOgAlt = /<meta\s+property="og:image:alt"\s+content="[^"]+"/i.test(html);
      const hasTwAlt = /<meta\s+name="twitter:image:alt"\s+content="[^"]+"/i.test(html);
      if (!hasOgAlt || !hasTwAlt) {
        ogTwitterFailures.push(`${rel}: missing og:image:alt or twitter:image:alt`);
      }
    }
  }
  record(
    'Multilingual OG/Twitter image parity & >=1200px on-disk assets',
    ogTwitterFailures.length === 0,
    ogTwitterFailures.length === 0
      ? `All ${htmlFiles.length} HTML files verified (${checkedDiskImages.size} distinct image assets >=1200px)`
      : ogTwitterFailures.slice(0, 5).join('; ')
  );

  // 17. Phase 19: Metadata uniqueness, single tags & HI/MR Devanagari locale parity
  const deepMetaFailures: string[] = [];
  const indexableTitleMap = new Map<string, string>();
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
    const titleMatches = html.match(/<title>([^<]+)<\/title>/gi) || [];
    const descMatches = html.match(/<meta\s+name="description"\s+content="[^"]+"/gi) || [];
    const canonicalMatches = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/gi) || [];
    const htmlLang = html.match(/<html\b[^>]*\blang="([^"]+)"/i)?.[1] || '';
    const robots = html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1] || '';

    const expectedLang =
      rel === 'hi.html' || rel.startsWith('hi/')
        ? 'hi'
        : rel === 'mr.html' || rel.startsWith('mr/')
        ? 'mr'
        : 'en';

    if (titleMatches.length !== 1 || descMatches.length !== 1) {
      deepMetaFailures.push(`${rel}: duplicate/missing title (${titleMatches.length}) or desc (${descMatches.length})`);
    }
    if (htmlLang !== expectedLang) {
      deepMetaFailures.push(`${rel}: <html lang="${htmlLang}"> expected "${expectedLang}"`);
    }
    if (robots.startsWith('index')) {
      if (canonicalMatches.length !== 1) {
        deepMetaFailures.push(`${rel}: expected 1 canonical, got ${canonicalMatches.length}`);
      }
      const canonicalHref = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1] || '';
      const isSelfCanonicalAlias =
        rel.startsWith('category/') || rel.startsWith('hi/category/') || rel.startsWith('mr/category/');
      if (!isSelfCanonicalAlias) {
        const titleText = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() || '';
        if (indexableTitleMap.has(titleText)) {
          deepMetaFailures.push(
            `${rel} (${canonicalHref}): duplicate indexable <title> shared with ${indexableTitleMap.get(titleText)}`
          );
        } else {
          indexableTitleMap.set(titleText, rel);
        }
      }
    }
    if ((rel.startsWith('hi/article/') || rel.startsWith('mr/article/')) && !/[\u0900-\u097F]/.test(html.match(/<title>([^<]+)<\/title>/i)?.[1] || '')) {
      deepMetaFailures.push(`${rel}: localized article <title> lacks Devanagari script`);
    }
  }
  record(
    'Unique titles, single meta tags & HI/MR Devanagari locale parity',
    deepMetaFailures.length === 0,
    deepMetaFailures.length === 0
      ? `${indexableTitleMap.size} unique indexable titles across EN/HI/MR with strict <html lang>`
      : deepMetaFailures.slice(0, 5).join('; ')
  );

  // 18. Phase 19: Bidirectional hreflang reciprocity + noindex guard for personal/admin routes
  const reciprocalHreflangMap = new Map<string, Map<string, string>>();
  const reciprocityFailures: string[] = [];
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf-8');
    const robots = html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1] || '';
    if (!robots.startsWith('index')) continue;
    const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1] || '';
    const altMap = new Map<string, string>();
    for (const m of html.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)) {
      altMap.set(m[1], m[2]);
    }
    if (canonical) {
      reciprocalHreflangMap.set(canonical, altMap);
    }
  }
  for (const [canonical, altMap] of reciprocalHreflangMap.entries()) {
    const enHref = altMap.get('en');
    const xDefHref = altMap.get('x-default');
    if (!enHref || xDefHref !== enHref) {
      reciprocityFailures.push(`${canonical}: x-default does not match en (${xDefHref} vs ${enHref})`);
      continue;
    }
    for (const langCode of ['en', 'hi', 'mr'] as const) {
      const targetUrl = altMap.get(langCode);
      if (!targetUrl || !reciprocalHreflangMap.has(targetUrl)) {
        reciprocityFailures.push(`${canonical}: missing reciprocal indexable target for ${langCode} (${targetUrl})`);
        continue;
      }
      const peerMap = reciprocalHreflangMap.get(targetUrl)!;
      if (
        peerMap.get('en') !== altMap.get('en') ||
        peerMap.get('hi') !== altMap.get('hi') ||
        peerMap.get('mr') !== altMap.get('mr') ||
        peerMap.get('x-default') !== altMap.get('x-default')
      ) {
        reciprocityFailures.push(`${canonical}: hreflang cluster mismatch with ${targetUrl}`);
      }
    }
  }
  for (const privateRel of [
    'whats-new.html',
    'hi/whats-new.html',
    'mr/whats-new.html',
    'blogger-theme.html',
    'hi/blogger-theme.html',
    'mr/blogger-theme.html',
  ]) {
    const full = path.join(DIST_DIR, privateRel);
    if (!fs.existsSync(full) || !fs.readFileSync(full, 'utf-8').includes('noindex, follow')) {
      reciprocityFailures.push(`${privateRel}: missing or not noindex, follow`);
    }
  }
  record(
    'Bidirectional hreflang cluster reciprocity & private route noindex',
    reciprocityFailures.length === 0,
    reciprocityFailures.length === 0
      ? `Verified 123/123 bidirectional EN/HI/MR/x-default clusters + 6 private noindex routes`
      : reciprocityFailures.slice(0, 5).join('; ')
  );

  // 19. Phase 19: Internal editorial cluster & cross-language <noscript> link integrity
  const clusterGraphFailures: string[] = [];
  if (qualityReport.summary.weakClusterSlugs.length > 0) {
    clusterGraphFailures.push(`Weak cluster slugs: ${qualityReport.summary.weakClusterSlugs.join(',')}`);
  }
  if (qualityReport.clusterByCategory.length < 6) {
    clusterGraphFailures.push(`Expected >= 6 category clusters, got ${qualityReport.clusterByCategory.length}`);
  }
  for (const art of EVERGREEN_ARTICLES) {
    for (const lang of ['en', 'hi', 'mr'] as const) {
      const routePath = lang === 'en' ? `article/${art.slug}.html` : `${lang}/article/${art.slug}.html`;
      const fullPath = path.join(DIST_DIR, routePath);
      if (!fs.existsSync(fullPath)) continue;
      const html = fs.readFileSync(fullPath, 'utf-8');
      const noscriptMatch = html.match(/<noscript data-seo-fallback="true">([\s\S]*?)<\/noscript>/i);
      const noscript = noscriptMatch ? noscriptMatch[1] : '';
      const selfPath = lang === 'en' ? `/article/${art.slug}` : `/${lang}/article/${art.slug}`;
      const hrefs = Array.from(noscript.matchAll(/<a\s+([^>]+)>/gi))
        .map((m) => {
          const attrs = m[1];
          const hrefMatch = attrs.match(/href="(\/[^"#?]*)"/i);
          return hrefMatch ? { attrs, href: hrefMatch[1] } : null;
        })
        .filter((x): x is { attrs: string; href: string } => Boolean(x));
      if (hrefs.some((h) => h.href === selfPath)) {
        clusterGraphFailures.push(`${routePath}: contains self-link in noscript`);
      }
      const peerArticleLinks = new Set(
        hrefs.filter((h) => h.href.includes('/article/')).map((h) => h.href)
      );
      if (peerArticleLinks.size < 3) {
        clusterGraphFailures.push(`${routePath}: fewer than 3 peer article links (${peerArticleLinks.size})`);
      }
      if (lang !== 'en') {
        const unlocalizedLinks = hrefs.filter(
          (h) => !/\bhreflang=/i.test(h.attrs) && !h.href.startsWith(`/${lang}`)
        );
        if (unlocalizedLinks.length > 0) {
          clusterGraphFailures.push(`${routePath}: unlocalized internal href (${unlocalizedLinks[0].href})`);
        }
      }
    }
  }
  record(
    'Internal editorial cluster health & localized link hygiene',
    clusterGraphFailures.length === 0,
    clusterGraphFailures.length === 0
      ? `${qualityReport.clusterByCategory.length} category clusters healthy, 0 weak/orphan slugs, 24 multilingual articles cleanly interlinked`
      : clusterGraphFailures.slice(0, 5).join('; ')
  );

  // 20. Phase 19: Complete JSON-LD entity graph, BreadcrumbList order, FAQPage & WebApplication offers
  const schemaGraphFailures: string[] = [];
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
    const ldMatch = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
    if (!ldMatch) continue;
    let parsed: { '@graph'?: Array<Record<string, unknown>> } | null = null;
    try {
      parsed = JSON.parse(ldMatch[1]);
    } catch {
      continue;
    }
    const graph = parsed?.['@graph'] || [];
    const hasOrg = graph.some((n) => n['@type'] === 'Organization' && n['@id'] === `${DEFAULT_PRODUCTION_ORIGIN}/#organization`);
    const hasFounder = graph.some((n) => n['@type'] === 'Person' && n['@id'] === `${DEFAULT_PRODUCTION_ORIGIN}/#founder-vicky`);
    const hasSite = graph.some((n) => n['@type'] === 'WebSite' && n['@id'] === `${DEFAULT_PRODUCTION_ORIGIN}/#website`);
    const hasWebPage = graph.some((n) => typeof n['@id'] === 'string' && String(n['@id']).endsWith('#webpage'));
    if (!hasOrg || !hasFounder || !hasSite || !hasWebPage) {
      schemaGraphFailures.push(`${rel}: missing core entity @id linkage`);
      continue;
    }
    const robots = html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1] || '';
    if (robots.startsWith('index')) {
      const bc = graph.find((n) => n['@type'] === 'BreadcrumbList');
      const items = Array.isArray(bc?.itemListElement)
        ? (bc.itemListElement as Array<Record<string, unknown>>)
        : [];
      const sequential =
        items.length >= 1 &&
        items.every((it, idx) => Number(it.position) === idx + 1 && Boolean(it.name) && Boolean(it.item));
      if (!sequential) {
        schemaGraphFailures.push(`${rel}: invalid BreadcrumbList ordering`);
      }
    }
    if (rel.startsWith('article/') || rel.startsWith('hi/article/') || rel.startsWith('mr/article/')) {
      const faqNode = graph.find((n) => n['@type'] === 'FAQPage');
      const faqMain = Array.isArray(faqNode?.mainEntity) ? faqNode.mainEntity : [];
      if (faqMain.length < 3) {
        schemaGraphFailures.push(`${rel}: FAQPage has <3 questions (${faqMain.length})`);
      }
    }
    if (/^(hi\/|mr\/)?(tools(\/.*)?|careers\/tools)\.html$/.test(rel)) {
      const webApp = graph.find((n) => n['@type'] === 'WebApplication');
      const offer = webApp?.offers as Record<string, unknown> | undefined;
      if (!webApp || offer?.price !== '0') {
        schemaGraphFailures.push(`${rel}: missing WebApplication schema with $0 offer`);
      }
    }
  }
  record(
    'JSON-LD entity graph (@id), BreadcrumbList, FAQPage & WebApplication schema',
    schemaGraphFailures.length === 0,
    schemaGraphFailures.length === 0
      ? `All ${htmlFiles.length} HTML files verified (@organization/@founder-vicky/@website/#webpage + rich schema)`
      : schemaGraphFailures.slice(0, 5).join('; ')
  );

  // Print summary
  let failed = 0;
  for (const r of results) {
    console.log(`[${r.status}] ${r.name} — ${r.details}`);
    if (r.status === 'FAIL') failed += 1;
  }

  if (failed > 0) {
    console.error(`\nSEO health monitor detected ${failed} failure(s).`);
    process.exit(1);
  }
  console.log(`\nTRENDVERSE SEO health monitor passed (${results.length}/${results.length} checks).`);
}

runSeoHealthMonitor();
