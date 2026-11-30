import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryState {
  failed: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Infricar] render failed', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#050507] px-6 text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#68707E]">Infricar</p>
        <h1 className="mt-5 font-display text-3xl font-medium tracking-[-0.03em] text-[#ECEEF2]">
          Something went wrong
        </h1>
        <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-[#949BA8]">
          The cockpit hit an unexpected error. Your garage data is safe.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="focus-ring mt-7 inline-flex h-11 items-center justify-center rounded-full bg-[#ECEEF2] px-6 text-[13px] font-semibold text-[#08090C] transition-colors hover:bg-white"
        >
          Reload app
        </button>
      </div>
    );
  }
}
