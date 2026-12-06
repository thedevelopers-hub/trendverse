import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  handleBriefingRequest,
  handleCareersAiAssistRequest,
  handleCareersGovernmentRequest,
  handleCareersOpportunitiesRequest,
  handleCareersScholarshipsRequest,
  handleCareersStudentResourcesRequest,
  handleIntegrationsStatusRequest,
  handleNewsRequest,
  handleTrendBattleRequest,
  handleTrendsRequest,
} from './server/apiHandlers.js';
import {
  generateAdsTxt,
  generateRobotsTxt,
  generateSitemapXml,
  injectSeoIntoHtml,
  resolveRouteSeo,
} from './server/seoRegistry.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '1mb' }));

  // Enforce trailingSlash: false on non-root GET/HEAD paths
  app.use((req, res, next) => {
    if (
      (req.method === 'GET' || req.method === 'HEAD') &&
      req.path.length > 1 &&
      req.path.endsWith('/') &&
      !req.path.startsWith('/api/') &&
      !req.path.startsWith('/@') &&
      !req.path.startsWith('/src/') &&
      !req.path.startsWith('/node_modules/')
    ) {
      const trimmed = req.path.replace(/\/+$/, '') || '/';
      const queryIndex = req.originalUrl.indexOf('?');
      const search = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : '';
      return res.redirect(308, `${trimmed}${search}`);
    }
    return next();
  });

  // Shared API handlers (identical implementation to Vercel /api/* Serverless Functions)
  app.all('/api/news', (req, res) => void handleNewsRequest(req, res));
  app.all('/api/trends', (req, res) => void handleTrendsRequest(req, res));
  app.all('/api/trend-battle', (req, res) => void handleTrendBattleRequest(req, res));
  app.all('/api/briefing', (req, res) => void handleBriefingRequest(req, res));
  app.all('/api/integrations/status', (req, res) => void handleIntegrationsStatusRequest(req, res));

  app.all('/api/careers/opportunities', (req, res) => void handleCareersOpportunitiesRequest(req, res));
  app.all('/api/careers/scholarships', (req, res) => void handleCareersScholarshipsRequest(req, res));
  app.all('/api/careers/government', (req, res) => void handleCareersGovernmentRequest(req, res));
  app.all('/api/careers/student-resources', (req, res) => void handleCareersStudentResourcesRequest(req, res));
  app.all('/api/careers/ai-assist', (req, res) => void handleCareersAiAssistRequest(req, res));

  // Technical SEO files: sitemap.xml, robots.txt, ads.txt
  app.get('/sitemap.xml', (_req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(generateSitemapXml(process.env));
  });

  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(generateRobotsTxt(process.env));
  });

  app.get('/ads.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(generateAdsTxt(process.env));
  });

  app.get('/llms.txt', (_req, res) => {
    const filePath = path.resolve(__dirname, 'public', 'llms.txt');
    if (!fs.existsSync(filePath)) return res.status(404).end('Not found');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(fs.readFileSync(filePath, 'utf-8'));
  });

  app.get('/.well-known/ard.json', (_req, res) => {
    const filePath = path.resolve(__dirname, 'public', '.well-known', 'ard.json');
    if (!fs.existsSync(filePath)) return res.status(404).end('Not found');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(fs.readFileSync(filePath, 'utf-8'));
  });

  // Vite Middleware in Development / Prerendered Dist in Production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get('*', async (req, res, next) => {
      const urlPath = req.path;
      const isAssetOrApi =
        urlPath.startsWith('/api/') ||
        urlPath.startsWith('/@') ||
        urlPath.startsWith('/src/') ||
        urlPath.startsWith('/node_modules/') ||
        urlPath.startsWith('/.well-known/') ||
        urlPath === '/llms.txt' ||
        /\.[a-z0-9]{2,8}$/i.test(urlPath);
      if (isAssetOrApi) return next();

      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const rawHtml = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const searchIndex = req.originalUrl.indexOf('?');
        const search = searchIndex >= 0 ? req.originalUrl.slice(searchIndex) : '';
        const seo = resolveRouteSeo(req.path, search, process.env);
        const finalHtml = injectSeoIntoHtml(transformed, req.path, search, process.env, seo);
        res
          .status(seo.isNotFound ? 404 : 200)
          .set({ 'Content-Type': 'text/html; charset=utf-8' })
          .end(finalHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distTemplate = fs.existsSync(path.join(distPath, 'index.html'))
      ? fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8')
      : '';
    const notFoundTemplate = fs.existsSync(path.join(distPath, '404.html'))
      ? fs.readFileSync(path.join(distPath, '404.html'), 'utf-8')
      : '';

    app.use(express.static(distPath, { index: 'index.html', extensions: ['html'], redirect: false }));

    app.get('*', (req, res) => {
      if (!distTemplate) {
        return res.status(404).send('Production build not found.');
      }
      const searchIndex = req.originalUrl.indexOf('?');
      const search = searchIndex >= 0 ? req.originalUrl.slice(searchIndex) : '';
      const seo = resolveRouteSeo(req.path, search, process.env);
      if (seo.isNotFound && notFoundTemplate) {
        return res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(notFoundTemplate);
      }
      const rendered = injectSeoIntoHtml(distTemplate, req.path, search, process.env, seo);
      res
        .status(seo.isNotFound ? 404 : 200)
        .set({ 'Content-Type': 'text/html; charset=utf-8' })
        .send(rendered);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TRENDVERSE 2.0 server listening on http://localhost:${PORT}`);
  });
}

startServer();
