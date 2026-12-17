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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('TeachGram ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something went wrong while syncing your TeachGram workspace.';
      if (this.state.message.includes('Quota exceeded')) {
        friendlyMessage =
          'Daily database quota reached. Please try again after quota resets at midnight Pacific.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyMessage = 'Your session lacked permission for that action. Please sign in again.';
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h1 className="font-display text-xl font-semibold text-slate-900">
              TeachGram encountered an error
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              Reload TeachGram
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
