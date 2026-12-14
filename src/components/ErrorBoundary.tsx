import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';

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
      message: error.message || 'Terjadi gangguan tak terduga pada antarmuka.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Portal ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="hud-grid-bg flex min-h-screen items-center justify-center p-4"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="hud-frame chamfer-card w-full max-w-md">
            <div
              className="chamfer-card p-6 text-center"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            >
              <ShieldAlert
                className="mx-auto mb-3 h-8 w-8"
                style={{ color: 'var(--accent-secondary)' }}
              />
              <h1 className="font-mono text-base font-bold">
                GANGGUAN SISTEM PORTAL
              </h1>
              <p
                className="mt-2 text-xs leading-relaxed break-words"
                style={{ color: 'var(--text-secondary)' }}
              >
                {this.state.message}
              </p>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="hud-focus chamfer-btn mt-5 inline-flex items-center gap-2 px-4 py-2 font-mono text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--text-on-accent)',
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>MUAT ULANG PANEL</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
