import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ensureDictionaryLoaded } from './i18n/index.tsx';
import { ensureLocaleContentLoaded } from './data/localizedContent.ts';
import { detectLanguageFromPath } from './utils/routes.ts';

async function bootstrap() {
  const { lang } = detectLanguageFromPath(window.location.pathname);
  await Promise.all([ensureDictionaryLoaded(lang), ensureLocaleContentLoaded(lang)]);
  createRoot(document.getElementById('root')!).render(
    <ErrorBoundary lang={lang}>
      <App />
    </ErrorBoundary>
  );
}

void bootstrap();
