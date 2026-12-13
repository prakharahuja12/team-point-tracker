import { Component, ErrorInfo, ReactNode } from 'react';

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
        <div className="flex min-h-screen items-center justify-center bg-[#0B1426] p-6 text-[#F2F5FA]">
          <div className="w-full max-w-lg rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-6 text-left">
            <h1 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]">
              Unable to load Team Points Tracker
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#8A97B2]">
              A database or runtime error interrupted the app. Please reload the
              page and try again.
            </p>
            <p className="mt-3 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] p-3 font-mono text-xs text-[#F87171] break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424]"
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
