import { NavLink, Outlet } from 'react-router';

export function AdminLayout() {
  return (
    <div className="view">
      <div>
        <h1>Administración</h1>
        <p className="mute">Solo tú ves esta sección.</p>
      </div>
      <nav className="tabs" aria-label="Administración">
        <NavLink to="/admin/invitations">Invitaciones</NavLink>
        <NavLink to="/admin/email">Correo</NavLink>
        <NavLink to="/admin/site">Página</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
