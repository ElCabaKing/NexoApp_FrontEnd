import { useState } from 'react';
import { NavLink, Outlet, ScrollRestoration } from 'react-router';
import { useSession, useUser } from '../features/auth/session';
import { Bell } from '../features/notifications/Bell';
import { BadgesProvider } from '../features/tycoon/badges';
import { describeError } from '../shared/api/errors';
import { hasUnsavedChanges } from '../shared/hooks/unsaved';
import { Avatar } from '../shared/ui/Avatar';
import { ConfirmDialog } from '../shared/ui/ConfirmDialog';
import { ErrorText } from '../shared/ui/feedback';
import { AdminIcon, GameIcon, GroupIcon, HomeIcon, MoneyIcon, PlansIcon } from '../shared/ui/icons';

export function AppShell() {
  const user = useUser();
  const { logout } = useSession();
  const [error, setError] = useState<string>();
  const [leaving, setLeaving] = useState(false);
  const [asking, setAsking] = useState(false);

  async function leave() {
    setAsking(false);
    setLeaving(true);
    setError(undefined);
    try {
      await logout();
    } catch (cause) {
      setError(describeError(cause));
      setLeaving(false);
    }
  }

  const shell = (
    <div className="app">
      <nav aria-label="Principal">
        <div className="logo">NexoApp</div>
        <NavLink to="/" end>
          <HomeIcon />
          Inicio
        </NavLink>
        {user.role === 'MEMBER' && (
          <>
            <NavLink to="/plans">
              <PlansIcon />
              Planes
            </NavLink>
            <NavLink to="/tycoon" aria-label="Nexo Tycoon">
              <GameIcon />
              <span>
                <span className="wide">Nexo </span>Tycoon
              </span>
            </NavLink>
            <NavLink to="/expenses">
              <MoneyIcon />
              Gastos
            </NavLink>
            <NavLink to="/group">
              <GroupIcon />
              Grupo
            </NavLink>
          </>
        )}
        {user.role === 'ADMIN' && (
          <NavLink to="/admin">
            <AdminIcon />
            Administrar
          </NavLink>
        )}
      </nav>
      <div className="main">
        <header className="top">
          <Avatar name={user.displayName} id={user.id} />
          <b>{user.displayName}</b>
          {user.role === 'MEMBER' && <Bell />}
          <button
            type="button"
            className="btn ghost"
            disabled={leaving}
            onClick={() => (hasUnsavedChanges() ? setAsking(true) : void leave())}
          >
            Salir
          </button>
        </header>
        <ErrorText>{error}</ErrorText>
        <main>
          <Outlet />
        </main>
      </div>
      {asking && (
        <ConfirmDialog
          title="Cambios sin guardar"
          message="Tienes cambios sin guardar. Si sales, los perderás."
          cancelLabel="Seguir editando"
          confirmLabel="Salir sin guardar"
          onConfirm={() => void leave()}
          onCancel={() => setAsking(false)}
        />
      )}
      <ScrollRestoration />
    </div>
  );
  return user.role === 'MEMBER' ? <BadgesProvider>{shell}</BadgesProvider> : shell;
}
