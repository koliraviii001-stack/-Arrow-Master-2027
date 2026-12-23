import React from 'react';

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
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-white p-6 text-center">
          <div className="card-3d-white max-w-sm rounded-[28px] p-6">
            <h1 className="font-display text-2xl font-extrabold text-[#0B2545]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#4a6484]">
              Your saved game progress is safe. Reload to continue playing.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-3d-navy mt-5 h-12 w-full rounded-2xl font-display text-base font-bold text-white cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
