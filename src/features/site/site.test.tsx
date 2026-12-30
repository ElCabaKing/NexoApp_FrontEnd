import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, fakeApi, member, signedIn, signedOut } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';

const people = { 'GET /members': { body: [] } };
const refused = { status: 503, body: { code: 'SITE_CLOSED' } };
const closed = { 'POST /auth/refresh': refused };
const GONE = 'La página ya no está disponible';

async function logIn(user: ReturnType<typeof renderApp>['user']) {
  await user.type(await screen.findByLabelText('Correo'), 'bo@x.co');
  await user.type(screen.getByLabelText('Contraseña'), 'password-123');
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('closed site', () => {
  it.each(['/', '/tycoon', '/admin/site', '/terms', '/invite#token=abc', '/nowhere'])(
    'shows the sad GOYO at %s',
    async (path) => {
      renderApp(fakeApi({ ...closed, 'POST /auth/invitation-info': refused }).client, path);
      expect(await screen.findByRole('heading', { name: GONE })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: /GOYO.*triste/ })).toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    },
  );

  it('appears as soon as any request of a member is refused', async () => {
    const api = fakeApi({ ...signedIn(member), 'GET /members': refused });
    renderApp(api.client);
    expect(await screen.findByRole('heading', { name: GONE })).toBeInTheDocument();
  });

  it('lets the admin sign in', async () => {
    const api = fakeApi({
      ...closed,
      ...people,
      'POST /auth/login': { body: { accessToken: 't', user: admin } },
    });
    const { user } = renderApp(api.client, '/login');
    await logIn(user);
    expect(await screen.findByRole('link', { name: 'Administrar' })).toBeInTheDocument();
  });

  it('sends a member who signs in to the sad GOYO', async () => {
    const api = fakeApi({ ...closed, 'POST /auth/login': refused });
    const { user } = renderApp(api.client, '/login');
    await logIn(user);
    expect(await screen.findByRole('heading', { name: GONE })).toBeInTheDocument();
  });

  it('is not confused with a server failure', async () => {
    const api = fakeApi({ 'POST /auth/refresh': { status: 503, body: {} } });
    renderApp(api.client);
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.queryByText(GONE)).not.toBeInTheDocument();
  });

  it('does not appear while the site is open', async () => {
    renderApp(fakeApi(signedOut).client, '/terms');
    expect(
      await screen.findByRole('heading', { name: 'Términos y condiciones' }),
    ).toBeInTheDocument();
  });
});

describe('site switch', () => {
  const open = (isClosed: boolean) =>
    fakeApi({
      ...signedIn(admin),
      'GET /admin/site': { body: { closed: isClosed } },
      'PUT /admin/site': (body) => ({ body }),
    });
  const changes = (api: ReturnType<typeof open>) =>
    api.calls.filter(({ key }) => key === 'PUT /admin/site').map(({ body }) => body);

  it('disables the site only after confirming', async () => {
    const api = open(false);
    const { user } = renderApp(api.client, '/admin/site');
    const disable = await screen.findByRole('button', { name: 'Deshabilitar la página' });
    await user.click(disable);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(changes(api)).toEqual([]);

    await user.click(disable);
    const dialog = within(screen.getByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Deshabilitar' }));
    expect(await screen.findByRole('button', { name: 'Habilitar la página' })).toBeInTheDocument();
    expect(changes(api)).toEqual([{ closed: true }]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('enables it again', async () => {
    const api = open(true);
    const { user } = renderApp(api.client, '/admin/site');
    await user.click(await screen.findByRole('button', { name: 'Habilitar la página' }));
    await screen.findByRole('button', { name: 'Deshabilitar la página' });
    expect(changes(api)).toEqual([{ closed: false }]);
  });

  it('keeps the old state when the change fails', async () => {
    const api = open(true);
    api.routes['PUT /admin/site'] = { status: 500, body: {} };
    const { user } = renderApp(api.client, '/admin/site');
    await user.click(await screen.findByRole('button', { name: 'Habilitar la página' }));
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Habilitar la página' })).toBeInTheDocument();
  });
});
