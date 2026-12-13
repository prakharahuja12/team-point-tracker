import { Component, ErrorInfo, ReactNode } from 'react';
import { PookieLogo } from './PookieLogo';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center p-6 text-slate-900 dark:text-slate-100">
          <div className="glass-panel animate-modal-in w-full max-w-lg rounded-2xl p-6 text-left">
            <div className="flex items-center gap-3">
              <PookieLogo size="md" />
              <h1 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
                Unable to load Pookie Tracker
              </h1>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              A database or runtime error interrupted the app. Please reload the
              page and try again.
            </p>
            <p className="mt-3 rounded-xl border border-red-200/80 bg-red-50/75 p-3 font-mono text-xs text-red-700 dark:border-red-500/35 dark:bg-red-950/50 dark:text-red-300 break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
