import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { admin, fakeApi, member, signedIn, signedOut } from '../test/fakeApi';
import { renderApp } from '../test/renderApp';

const people = { 'GET /members': { body: [{ id: 'u2', displayName: 'Bo' }] } };
const invitations = { 'GET /admin/invitations': { body: [] } };

async function logIn(user: ReturnType<typeof renderApp>['user']) {
  await user.type(await screen.findByLabelText('Correo'), 'bo@x.co');
  await user.type(screen.getByLabelText('Contraseña'), 'password-123');
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('route guards', () => {
  afterEach(() => void vi.useRealTimers());

  it('sends a visitor to the login and back to the intended page', async () => {
    const api = fakeApi({
      ...signedOut,
      ...invitations,
      'POST /auth/login': { body: { accessToken: 't', user: admin } },
    });
    const { user, router } = renderApp(api.client, '/admin/invitations');
    await logIn(user);
    expect(await screen.findByRole('heading', { name: 'Invitaciones' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/invitations');
  });

  it('ignores a return address that leaves the app', async () => {
    const api = fakeApi({
      ...signedOut,
      ...people,
      'POST /auth/login': { body: { accessToken: 't', user: member } },
    });
    const { user, router } = renderApp(api.client, '/login?next=//evil.test');
    await logIn(user);
    await screen.findByRole('heading', { name: '1 integrante' });
    expect(router.state.location.pathname).toBe('/');
  });

  it('explains wrong credentials in Spanish', async () => {
    const api = fakeApi({
      ...signedOut,
      'POST /auth/login': { status: 401, body: { message: 'Invalid email or password' } },
    });
    const { user } = renderApp(api.client, '/login');
    await logIn(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos');
    expect(screen.queryByText(/Invalid/)).not.toBeInTheDocument();
  });

  it('hides the admin area from members', async () => {
    const api = fakeApi({ ...signedIn(member) });
    renderApp(api.client, '/admin/invitations');
    expect(await screen.findByRole('heading', { name: 'Sin acceso' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Administrar' })).not.toBeInTheDocument();
    expect(api.calls.filter(({ key }) => key.includes('/admin'))).toEqual([]);
  });

  it('shows the admin link to the admin', async () => {
    const api = fakeApi({ ...signedIn(admin), ...people });
    renderApp(api.client);
    expect(await screen.findByRole('link', { name: 'Administrar' })).toBeInTheDocument();
  });

  it('offers to retry, without logging out, when the server cannot be reached', async () => {
    const api = fakeApi({ 'POST /auth/refresh': { status: 503, body: {} }, ...people });
    const { user, router } = renderApp(api.client);
    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    expect(router.state.location.pathname).toBe('/');
    Object.assign(api.routes, signedIn(member));
    await user.click(retry);
    expect(await screen.findByRole('heading', { name: '1 integrante' })).toBeInTheDocument();
  });

  it('says that the server is waking up after a few seconds', async () => {
    vi.useFakeTimers();
    const api = fakeApi({ 'POST /auth/refresh': () => new Promise(() => {}) });
    renderApp(api.client);
    expect(screen.queryByText(/despertando/)).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(screen.getByText(/despertando/)).toBeInTheDocument();
  });

  it('returns to login when the session ends while using the app', async () => {
    const api = fakeApi({ ...signedIn(admin), ...people });
    const { user, router } = renderApp(api.client);
    const link = await screen.findByRole('link', { name: 'Administrar' });
    api.routes['GET /admin/invitations'] = { status: 401, body: {} };
    Object.assign(api.routes, signedOut);
    await user.click(link);
    expect(await screen.findByLabelText('Correo')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?next=%2Fadmin%2Finvitations');
  });

  it('logs out to a plain login page', async () => {
    const api = fakeApi({ ...signedIn(member), ...people, 'POST /auth/logout': {} });
    const { user, router } = renderApp(api.client);
    await user.click(await screen.findByRole('button', { name: 'Salir' }));
    expect(await screen.findByLabelText('Correo')).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });

  it('stays signed in when the logout cannot reach the server', async () => {
    // The admin's home, which has no other requests that could fail.
    const api = fakeApi({ ...signedIn(admin), ...people });
    const { user } = renderApp(api.client);
    await user.click(await screen.findByRole('button', { name: 'Salir' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No hay conexión');
    expect(screen.getByRole('button', { name: 'Salir' })).toBeInTheDocument();
  });
});
