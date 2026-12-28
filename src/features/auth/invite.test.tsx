import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { openLatest } from '../../pwa/openLatest';
import { fakeApi, member, signedOut } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';
import { TERMS_VERSION } from '../terms/terms';

vi.mock('../../pwa/openLatest', () => ({ openLatest: vi.fn(() => Promise.resolve()) }));

const info = {
  'POST /auth/invitation-info': { body: { email: 'bo@x.co', expiresAt: '2027-01-01T00:00:00Z' } },
};

describe('accepting an invitation', () => {
  it('removes the token from the address and shows the invited email', async () => {
    const api = fakeApi({ ...signedOut, ...info });
    const { router } = renderApp(api.client, '/invite#token=secret-1');
    expect(await screen.findByText('bo@x.co')).toBeInTheDocument();
    expect(router.state.location.hash).toBe('');
    expect(api.calls).toContainEqual({
      key: 'POST /auth/invitation-info',
      body: { token: 'secret-1' },
    });
  });

  it('creates the account and enters the app', async () => {
    const api = fakeApi({
      ...signedOut,
      ...info,
      'POST /auth/accept-invitation': { body: { accessToken: 't', user: member } },
      'GET /members': { body: [{ id: 'u2', displayName: 'Bo' }] },
    });
    const { user, router } = renderApp(api.client, '/invite#token=secret-1');
    await user.type(await screen.findByLabelText('Tu nombre'), 'Bo');
    await user.type(screen.getByLabelText('Contraseña'), 'password-123');
    await user.click(screen.getByRole('checkbox', { name: /Acepto los términos/ }));
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));
    expect(await screen.findByRole('heading', { name: '1 integrante' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(api.calls).toContainEqual({
      key: 'POST /auth/accept-invitation',
      body: {
        token: 'secret-1',
        displayName: 'Bo',
        password: 'password-123',
        termsVersion: TERMS_VERSION,
      },
    });
  });

  it('does not create the account until the terms are accepted', async () => {
    const api = fakeApi({ ...signedOut, ...info });
    const { user } = renderApp(api.client, '/invite#token=secret-1');
    await user.type(await screen.findByLabelText('Tu nombre'), 'Bo');
    await user.type(screen.getByLabelText('Contraseña'), 'password-123');
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    // A new tab, so that the invitation is not lost.
    expect(screen.getByRole('link', { name: 'términos y condiciones' })).toHaveAttribute(
      'target',
      '_blank',
    );
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));
    expect(screen.getByRole('alert')).toHaveTextContent('aceptar los términos');
    expect(api.calls.some((call) => call.key === 'POST /auth/accept-invitation')).toBe(false);
  });

  it('explains that the terms changed instead of blaming the link', async () => {
    const api = fakeApi({
      ...signedOut,
      ...info,
      'POST /auth/accept-invitation': { status: 409, body: { code: 'TERMS_OUTDATED' } },
    });
    const { user } = renderApp(api.client, '/invite#token=secret-1');
    await user.type(await screen.findByLabelText('Tu nombre'), 'Bo');
    await user.type(screen.getByLabelText('Contraseña'), 'password-123');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Los términos cambiaron');
    // The installed app would otherwise keep showing the terms it was built with.
    await user.click(screen.getByRole('button', { name: 'Cargar la nueva versión' }));
    expect(openLatest).toHaveBeenCalledWith('/invite#token=secret-1');
  });

  it('checks the password length before sending', async () => {
    const api = fakeApi({ ...signedOut, ...info });
    const { user } = renderApp(api.client, '/invite#token=secret-1');
    await user.type(await screen.findByLabelText('Tu nombre'), 'Bo');
    await user.type(screen.getByLabelText('Contraseña'), 'short');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Crear mi cuenta' }));
    expect(screen.getByRole('alert')).toHaveTextContent('entre 10 y 128 caracteres');
    expect(api.calls.some((call) => call.key === 'POST /auth/accept-invitation')).toBe(false);
  });

  it('explains an invalid or expired link', async () => {
    const api = fakeApi({
      ...signedOut,
      'POST /auth/invitation-info': { status: 400, body: { message: 'Invalid or expired' } },
    });
    renderApp(api.client, '/invite#token=old');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Si ya creaste tu cuenta, inicia sesión',
    );
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument();
  });

  it('explains a link without token', async () => {
    const api = fakeApi(signedOut);
    renderApp(api.client, '/invite');
    expect(await screen.findByRole('alert')).toHaveTextContent('enlace de tu correo');
  });

  it('allows retrying when the server cannot be reached', async () => {
    const api = fakeApi({ ...signedOut });
    const { user } = renderApp(api.client, '/invite#token=secret-1');
    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    Object.assign(api.routes, info);
    await user.click(retry);
    expect(await screen.findByText('bo@x.co')).toBeInTheDocument();
  });
});
