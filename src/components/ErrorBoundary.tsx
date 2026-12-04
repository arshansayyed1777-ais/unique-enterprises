import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        message = parsed.error.includes('Quota exceeded')
          ? 'Daily database quota exceeded. Please try again tomorrow.'
          : `${parsed.error} (${parsed.operationType || 'read'} ${parsed.path || ''})`;
      }
    } catch {
      // Plain error string
    }
    return { hasError: true, message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white text-neutral-950 flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-neutral-300 p-8 space-y-5">
            <p className="text-xs font-mono text-neutral-500">Unique Enterprises</p>
            <h1 className="text-2xl font-serif font-medium tracking-tight">
              Something interrupted this view.
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-neutral-950 text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
