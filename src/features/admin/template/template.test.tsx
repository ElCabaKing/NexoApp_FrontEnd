import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, fakeApi, signedIn } from '../../../test/fakeApi';
import { renderApp } from '../../../test/renderApp';

const template = {
  key: 'invitation',
  subject: 'Hola',
  html: '<p>{{inviteUrl}}</p>',
  text: '{{inviteUrl}}',
  updatedAt: '2026-12-28T10:00:00Z',
  placeholders: ['inviteUrl', 'appName'],
  requiredPlaceholders: ['inviteUrl'],
};
const PREVIEW = 'POST /admin/email-templates/invitation/preview';
const SAVE = 'PUT /admin/email-templates/invitation';
const TEST = 'POST /admin/email-templates/invitation/test';

function open(extra = {}) {
  const api = fakeApi({
    ...signedIn(admin),
    'GET /members': { body: [] },
    'GET /admin/email-templates/invitation': { body: template },
    [PREVIEW]: (body: unknown) => ({ body }),
    ...extra,
  });
  return { api, ...renderApp(api.client, '/admin/email') };
}
const subject = () => screen.findByLabelText('Asunto');
const frame = () => screen.getByTitle('Vista previa del correo');
const count = (api: ReturnType<typeof fakeApi>, key: string) =>
  api.calls.filter((call) => call.key === key).length;

describe('email template editor', () => {
  it('previews through the backend in a sandboxed frame, after a pause', async () => {
    const { api, user } = open();
    await user.type(await subject(), ' mundo');
    expect(await screen.findByText('Hola mundo')).toBeInTheDocument();
    expect(frame()).toHaveAttribute('sandbox', '');
    expect(frame()).toHaveAttribute('srcdoc', template.html);
    // One request for what was loaded and one for the whole burst of typing.
    expect(count(api, PREVIEW)).toBeLessThanOrEqual(2);
  });

  it('shows validation errors in Spanish and blocks saving', async () => {
    const { user } = open({
      [PREVIEW]: {
        status: 400,
        body: {
          message: [
            'subject uses an unknown placeholder: {{nope}}',
            'html must contain {{inviteUrl}}',
          ],
        },
      },
    });
    await user.type(await subject(), '!');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('El asunto usa una variable que no existe: {{nope}}');
    expect(alert).toHaveTextContent('El contenido HTML debe incluir {{inviteUrl}}');
    expect(screen.getByRole('button', { name: 'Guardar plantilla' })).toBeDisabled();
  });

  it('lets the person retry a save that failed on the way', async () => {
    let attempts = 0;
    const { user } = open({
      [SAVE]: (body: object) =>
        ++attempts === 1 ? { status: 503, body: {} } : { body: { ...template, ...body } },
    });
    await user.type(await subject(), '!');
    const save = screen.getByRole('button', { name: 'Guardar plantilla' });
    await user.click(save);
    expect(await screen.findByRole('alert')).toHaveTextContent('El servidor no respondió bien');
    expect(save).toBeEnabled();
    await user.click(save);
    expect(await screen.findByText('Plantilla guardada.')).toBeInTheDocument();
  });

  it('allows saving, and retrying the preview, when the preview is unavailable', async () => {
    const { api, user } = open({ [PREVIEW]: { status: 503, body: {} } });
    await user.type(await subject(), ' mundo');
    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    expect(screen.getByRole('button', { name: 'Guardar plantilla' })).toBeEnabled();
    api.routes[PREVIEW] = (body: unknown) => ({ body });
    await user.click(retry);
    expect(await screen.findByText('Hola mundo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });

  it('keeps what is typed while a save is on its way', async () => {
    let finish!: () => void;
    const { user } = open({
      [SAVE]: (body: object) =>
        new Promise((resolve) => (finish = () => resolve({ body: { ...template, ...body } }))),
    });
    await user.type(await subject(), '!');
    await user.click(screen.getByRole('button', { name: 'Guardar plantilla' }));
    await user.type(await subject(), '?');
    finish();
    expect(await screen.findByText('Plantilla guardada.')).toBeInTheDocument();
    expect(await subject()).toHaveValue('Hola!?');
    expect(screen.getByRole('button', { name: 'Guardar plantilla' })).toBeEnabled();
  });

  it('saves and then allows sending a test of the saved version', async () => {
    const { api, user } = open({
      [SAVE]: (body: object) => ({ body: { ...template, ...body } }),
      [TEST]: { body: { to: admin.email, delivery: 'sent' } },
    });
    await user.type(await subject(), '!');
    const test = screen.getByRole('button', { name: 'Enviarme una prueba' });
    expect(test).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Guardar plantilla' }));
    expect(await screen.findByText('Plantilla guardada.')).toBeInTheDocument();
    expect(api.calls).toContainEqual({
      key: SAVE,
      body: { subject: 'Hola!', html: template.html, text: template.text },
    });
    await user.click(test);
    expect(await screen.findByText(`Enviamos una prueba a ${admin.email}.`)).toBeInTheDocument();
  });

  it('reports a failed test send', async () => {
    const { user } = open({ [TEST]: { body: { to: admin.email, delivery: 'failed' } } });
    await subject();
    await user.click(screen.getByRole('button', { name: 'Enviarme una prueba' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo enviar la prueba');
  });

  it('warns before leaving with unsaved changes', async () => {
    const { user, router } = open();
    await user.type(await subject(), '!');
    await user.click(screen.getByRole('link', { name: 'Inicio' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Seguir editando' }),
    );
    expect(router.state.location.pathname).toBe('/admin/email');

    const unload = new Event('beforeunload', { cancelable: true });
    fireEvent(window, unload);
    expect(unload.defaultPrevented).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Salir' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('cambios sin guardar');
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Seguir editando' }),
    );

    await user.click(screen.getByRole('link', { name: 'Inicio' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Salir sin guardar' }),
    );
    expect(router.state.location.pathname).toBe('/');
  });

  it('leaves freely when nothing changed', async () => {
    const { user, router } = open();
    await subject();
    await user.click(screen.getByRole('link', { name: 'Inicio' }));
    expect(router.state.location.pathname).toBe('/');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
