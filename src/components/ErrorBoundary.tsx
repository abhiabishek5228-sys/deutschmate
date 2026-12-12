import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.startsWith('{')) {
        try {
          const parsed = JSON.parse(friendly) as { error?: string; path?: string };
          friendly = parsed.error
            ? `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`
            : friendly;
        } catch {
          // Keep original message
        }
      }

      return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#131314] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                Something went wrong
              </h2>
            </div>
            <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full brand-gradient text-white text-sm font-semibold transition-opacity hover:opacity-95"
            >
              <RotateCcw className="w-4 h-4" />
              Reload DeutschMate
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
