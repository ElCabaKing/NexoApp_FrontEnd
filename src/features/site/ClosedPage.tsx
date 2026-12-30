import { Outlet } from 'react-router';
import { Goyo } from '../../shared/ui/Goyo';
import { useSession } from '../auth/session';

/** All that is left of the app while the admin keeps it closed. */
export function ClosedPage() {
  return (
    <main className="gate">
      <div className="art">
        <Goyo sad crown={false} />
      </div>
      <div className="in">
        <h1>La página ya no está disponible</h1>
        <p>GOYO también la extraña.</p>
      </div>
    </main>
  );
}

/** For the pages that need no session. The login stays reachable for the admin. */
export function RequireOpenSite() {
  return useSession().status.state === 'closed' ? <ClosedPage /> : <Outlet />;
}
