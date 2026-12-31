import { NavLink, Outlet } from 'react-router';

/** The games played with the characters of Nexo Tycoon. */
export function GamesLayout() {
  return (
    <>
      <nav className="tabs games" aria-label="Juegos">
        <NavLink to="/tycoon" end>
          Guarida
        </NavLink>
        <NavLink to="/tycoon/assault">Asalto</NavLink>
        <NavLink to="/tycoon/tower">Torre</NavLink>
      </nav>
      <Outlet />
    </>
  );
}
