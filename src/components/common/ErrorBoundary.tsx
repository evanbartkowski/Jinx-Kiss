import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
}

function isDynamicImportError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || '');
  return /dynamically imported module|ChunkLoadError|Loading chunk|importing a module script failed/i.test(msg);
}

/**
 * Prevents any unexpected page or stale lazy-chunk error from taking down the whole app.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, isChunkError: false };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      isChunkError: isDynamicImportError(error),
    };
  }

  componentDidCatch(error: unknown) {
    if (isDynamicImportError(error)) {
      try {
        const key = 'jinxkiss_chunk_reload_once';
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  handleHome = () => {
    this.setState({ hasError: false, isChunkError: false });
    this.props.onReset?.();
  };

  handleReload = () => {
    try {
      sessionStorage.removeItem('jinxkiss_chunk_reload_once');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="w-full max-w-md mx-auto py-20 px-4 text-center">
        <div className="p-8 rounded-3xl glass-panel border border-brand-pink/40 space-y-4 shadow-2xl">
          <h2 className="text-xl font-black uppercase text-white tracking-wide">
            {this.state.isChunkError ? 'Update Ready' : 'Something Went Wrong'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            {this.state.isChunkError
              ? 'A newer version of JinxKiss is live. Reload to open this page.'
              : 'That screen hit an unexpected snag. Head back home or reload to continue playing.'}
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-2">
            {this.props.onReset && (
              <button
                type="button"
                onClick={this.handleHome}
                className="px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/15 text-xs font-bold text-zinc-100 hover:bg-white/[0.14] cursor-pointer"
              >
                Back to Home
              </button>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-pink to-brand-violet text-xs font-extrabold text-white shadow-neon-pink cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
