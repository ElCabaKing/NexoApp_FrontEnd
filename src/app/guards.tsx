import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useSession, useUser } from '../features/auth/session';
import { ClosedPage } from '../features/site/ClosedPage';
import { Loading, RetryState } from '../shared/ui/feedback';

export function RequireSession() {
  const { status, restore } = useSession();
  const { pathname, search, hash } = useLocation();

  if (status.state === 'authenticated') return <Outlet />;
  if (status.state === 'closed') return <ClosedPage />;
  if (status.state === 'anonymous') {
    const next = pathname + search + hash;
    // After a deliberate logout the next person should not land where this one was.
    const to =
      status.signedOut || next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`;
    return <Navigate to={to} replace />;
  }
  return (
    <main className="splash">
      {status.state === 'loading' ? (
        <Loading />
      ) : (
        <RetryState error={status.error} onRetry={restore} />
      )}
    </main>
  );
}

/** The admin account only manages; the server refuses it too. */
export function RequireMember() {
  return useUser().role === 'MEMBER' ? <Outlet /> : <Navigate to="/" replace />;
}

/** Hides the admin pages from members; the server is what enforces it. */
export function RequireAdmin() {
  if (useUser().role === 'ADMIN') return <Outlet />;
  return (
    <div className="view">
      <h1>Sin acceso</h1>
      <p>Esta sección es solo para quien administra el grupo.</p>
      <Link className="btn start" to="/">
        Ir al inicio
      </Link>
    </div>
  );
}
