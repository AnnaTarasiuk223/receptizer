import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Сталася непередбачена помилка інтерфейсу.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-cream p-6">
          <div className="max-w-md rounded-2xl border border-zinc-200 bg-paper p-6 text-center shadow-xs">
            <h1 className="font-editorial text-2xl font-semibold text-zinc-900">
              Виникла помилка відображення
            </h1>
            <p className="mt-2 text-sm text-zinc-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-5 btn btn-primary"
            >
              Спробувати знову
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
