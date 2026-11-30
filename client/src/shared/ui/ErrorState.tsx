import { Button } from './Button';
export function ErrorState({ title = 'Something slipped.', message = 'We could not load this. Try again in a moment.', onRetry }: { title?: string; message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="mx-auto grid max-w-md place-items-center gap-4 py-20 text-center">
      <p className="numeral text-6xl text-muted">!</p>
      <h2 className="display-md">{title}</h2>
      <p className="text-muted">{message}</p>
      {onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
