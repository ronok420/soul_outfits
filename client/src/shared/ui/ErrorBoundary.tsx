import { Component, type ReactNode } from 'react';
import { ErrorState } from './ErrorState';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error(error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-dvh place-items-center bg-bg px-6 text-fg">
        <ErrorState title="The page tripped." message="Something unexpected broke. Reload and try again." onRetry={() => location.reload()} />
      </div>
    );
  }
}
