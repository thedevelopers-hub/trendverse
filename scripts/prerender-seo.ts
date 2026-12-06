import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildNotFoundSeo,
  generateAdsTxt,
  generateRobotsTxt,
  generateSitemapXml,
  getAllPrerenderPaths,
  injectSeoIntoHtml,
  resolveSiteOrigin,
} from '../server/seoRegistry.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');
const templatePath = path.join(distDir, 'index.html');

function runPrerender() {
  if (!fs.existsSync(templatePath)) {
    throw new Error(`dist/index.html not found at ${templatePath}. Run vite build first.`);
  }

  const baseTemplate = fs.readFileSync(templatePath, 'utf-8');
  const origin = resolveSiteOrigin(process.env);

  // 1. Write static fallback SEO files into dist/
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), generateSitemapXml(process.env), 'utf-8');
  fs.writeFileSync(path.join(distDir, 'robots.txt'), generateRobotsTxt(process.env), 'utf-8');
  fs.writeFileSync(path.join(distDir, 'ads.txt'), generateAdsTxt(process.env), 'utf-8');

  // 2. Write static 404.html (noindex, follow, no canonical, no hreflang) for unknown routes
  const notFoundSeo = buildNotFoundSeo(origin, '/404', 'en');
  const notFoundHtml = injectSeoIntoHtml(baseTemplate, '/404', '', process.env, notFoundSeo);
  fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf-8');

  // 3. Prerender flat clean-URL HTML files (e.g. dist/hi.html, dist/hi/news-center.html)
  // compatible with Vercel cleanUrls: true & trailingSlash: false with zero redirect hops
  const paths = getAllPrerenderPaths();
  let count = 0;

  for (const routePath of paths) {
    const renderedHtml = injectSeoIntoHtml(baseTemplate, routePath, '', process.env);

    if (routePath === '/') {
      fs.writeFileSync(templatePath, renderedHtml, 'utf-8');
      count += 1;
      continue;
    }

    const segments = routePath
      .split('/')
      .filter(Boolean)
      .map((s) => decodeURIComponent(s));

    const parentSegments = segments.slice(0, -1);
    const leafSegment = segments[segments.length - 1];
    const targetDir = parentSegments.length > 0 ? path.join(distDir, ...parentSegments) : distDir;
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, `${leafSegment}.html`), renderedHtml, 'utf-8');
    count += 1;
  }

  console.log(
    `TRENDVERSE SEO prerender complete: ${count} clean-URL HTML files + 404.html + sitemap.xml, robots.txt, ads.txt`
  );
}

runPrerender();
