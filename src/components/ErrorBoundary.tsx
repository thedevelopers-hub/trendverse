import React from 'react';
import { pickLang, LanguageCode } from '../i18n/index';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  lang?: LanguageCode;
  onResetToHome?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _errorInfo: React.ErrorInfo): void {
    // Error handled gracefully by fallback UI without leaking internals to the page
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  private handleGoHome = (): void => {
    this.setState({ hasError: false });
    if (this.props.onResetToHome) {
      this.props.onResetToHome();
    } else if (typeof window !== 'undefined') {
      window.location.assign('/');
    }
  };

  override render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const docLang =
      this.props.lang ||
      (typeof document !== 'undefined' &&
      (document.documentElement.lang === 'hi' || document.documentElement.lang === 'mr')
        ? (document.documentElement.lang as LanguageCode)
        : 'en');

    return (
      <section
        role="alert"
        aria-live="assertive"
        className="mx-auto max-w-[760px] px-4 sm:px-6 py-16"
      >
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-2">
            {pickLang(docLang, 'Display Notice', 'प्रदर्शन सूचना', 'प्रदर्शन सूचना')}
          </p>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            {pickLang(
              docLang,
              'This section could not be loaded right now.',
              'यह अनुभाग अभी लोड नहीं हो सका।',
              'हा विभाग आत्ता लोड होऊ शकला नाही.'
            )}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            {pickLang(
              docLang,
              'A temporary rendering or network interruption occurred. You can retry loading this view or return safely to the homepage.',
              'अस्थायी नेटवर्क या रेंडरिंग रुकावट हुई है। आप इस पृष्ठ को पुनः प्रयास कर सकते हैं या मुख्य पृष्ठ पर लौट सकते हैं।',
              'तात्पुरता नेटवर्क किंवा रेंडरिंग अडथळा आला आहे. तुम्ही पुन्हा प्रयत्न करू शकता किंवा मुख्यपृष्ठावर परत जाऊ शकता.'
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={this.handleRetry}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-500 transition-colors cursor-pointer"
            >
              {pickLang(docLang, 'Try Again', 'पुनः प्रयास करें', 'पुन्हा प्रयत्न करा')}
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-800 hover:border-blue-500 transition-colors cursor-pointer"
            >
              {pickLang(docLang, 'Return to Home', 'मुख्य पृष्ठ पर जाएँ', 'मुख्यपृष्ठावर परत जा')}
            </button>
          </div>
        </div>
      </section>
    );
  }
}
