import type { ReactNode } from 'react';
import { describeError } from '../api/errors';
import { useDelayedFlag } from '../hooks/useDelayedFlag';

/** Free hosting sleeps when idle; say so instead of looking broken. */
export function WakingNotice({ pending }: { pending: boolean }) {
  const slow = useDelayedFlag(pending);
  return (
    <p role="status" className="waking">
      {slow && 'El servidor se está despertando. Puede tardar hasta un minuto.'}
    </p>
  );
}

export function Loading() {
  return (
    <div className="loading">
      <p>Cargando…</p>
      <WakingNotice pending />
    </div>
  );
}

interface RetryStateProps {
  error: unknown;
  onRetry: () => void;
  /** What the failure means here, said before the reason. */
  context?: string;
}

export function RetryState({ error, onRetry, context }: RetryStateProps) {
  return (
    <div className="retry">
      <p role="alert">
        {context} {describeError(error)}
      </p>
      <button type="button" className="btn sun" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  return children ? (
    <p className="err" role="alert">
      {children}
    </p>
  ) : null;
}

interface ResourceViewProps<T> {
  resource: { data?: T; error?: unknown; loading: boolean; reload: () => void };
  children: (data: T) => ReactNode;
}

/** Loading, retry and content states; a failed reload keeps the old content. */
export function ResourceView<T>({ resource, children }: ResourceViewProps<T>) {
  const { data, error, loading, reload } = resource;
  if (data !== undefined) {
    return (
      <>
        {error !== undefined && (
          <RetryState
            error={error}
            onRetry={reload}
            context="Lo que ves puede estar desactualizado."
          />
        )}
        {children(data)}
      </>
    );
  }
  if (loading) return <Loading />;
  return <RetryState error={error} onRetry={reload} />;
}
