import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Invitation } from '../../../shared/api/types';
import { admin, fakeApi, signedIn } from '../../../test/fakeApi';
import { renderApp } from '../../../test/renderApp';

const invitation = (over: Partial<Invitation> = {}): Invitation => ({
  id: 'i1',
  email: 'xx@x.co',
  status: 'pending',
  createdAt: '2026-12-28T10:00:00Z',
  expiresAt: '2026-12-31T10:00:00Z',
  delivery: { status: 'sent', lastSentAt: '2026-12-28T10:00:00Z', error: null },
  ...over,
});
const failed = { status: 'failed' as const, lastSentAt: null, error: 'Error 401' };

function open(list: Invitation[], extra = {}) {
  const api = fakeApi({
    ...signedIn(admin),
    'GET /admin/invitations': { body: list },
    ...extra,
  });
  return { api, ...renderApp(api.client, '/admin/invitations') };
}
const keys = (api: ReturnType<typeof fakeApi>) => api.calls.map((call) => call.key);

describe('invitations admin', () => {
  it('shows the status of each invitation and actions only for open ones', async () => {
    open([invitation(), invitation({ id: 'i2', email: 'ok@x.co', status: 'accepted' })]);
    const pending = (await screen.findByText('xx@x.co')).closest('li')!;
    expect(within(pending).getByText('Pendiente')).toBeInTheDocument();
    expect(within(pending).getByRole('button', { name: 'Reenviar' })).toBeInTheDocument();
    const accepted = screen.getByText('ok@x.co').closest('li')!;
    expect(within(accepted).getByText('Aceptada')).toBeInTheDocument();
    expect(within(accepted).queryByRole('button')).not.toBeInTheDocument();
  });

  it('creates an invitation and lists it', async () => {
    const { api, user } = open([], { 'POST /admin/invitations': { body: invitation() } });
    api.routes['GET /admin/invitations'] = { body: [] };
    await user.type(await screen.findByLabelText('Correo de la persona'), 'xx@x.co');
    api.routes['GET /admin/invitations'] = { body: [invitation()] };
    await user.click(screen.getByRole('button', { name: 'Enviar invitación' }));
    expect(await screen.findByText('Invitación enviada a xx@x.co.')).toBeInTheDocument();
    expect(await screen.findByText('Pendiente')).toBeInTheDocument();
    expect(api.calls).toContainEqual({
      key: 'POST /admin/invitations',
      body: { email: 'xx@x.co' },
    });
  });

  it('warns when the invitation was created but the email failed', async () => {
    const created = invitation({ delivery: failed });
    const { user } = open([created], { 'POST /admin/invitations': { body: created } });
    await user.type(await screen.findByLabelText('Correo de la persona'), 'xx@x.co');
    await user.click(screen.getByRole('button', { name: 'Enviar invitación' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('el correo no se pudo enviar');
    expect(screen.getByText('Falló el envío')).toBeInTheDocument();
    expect(screen.queryByText(/Error 401/)).not.toBeInTheDocument();
  });

  it('explains a duplicate', async () => {
    const { user } = open([], { 'POST /admin/invitations': { status: 409, body: {} } });
    await user.type(await screen.findByLabelText('Correo de la persona'), 'xx@x.co');
    await user.click(screen.getByRole('button', { name: 'Enviar invitación' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('ya tiene cuenta o una invitación');
  });

  it('resends', async () => {
    const { api, user } = open([invitation({ status: 'expired' })], {
      'POST /admin/invitations/i1/resend': { body: invitation() },
    });
    await user.click(await screen.findByRole('button', { name: 'Reenviar' }));
    expect(await screen.findByText('Enviamos un enlace nuevo a xx@x.co.')).toBeInTheDocument();
    expect(keys(api)).toContain('POST /admin/invitations/i1/resend');
  });

  it('says so when the list could not be updated after an action', async () => {
    const { api, user } = open([invitation()], {
      'POST /admin/invitations/i1/resend': { body: invitation() },
    });
    const resend = await screen.findByRole('button', { name: 'Reenviar' });
    api.routes['GET /admin/invitations'] = { status: 503, body: {} };
    await user.click(resend);
    expect(await screen.findByRole('alert')).toHaveTextContent('puede estar desactualizado');
    expect(screen.getByText('xx@x.co')).toBeInTheDocument();
    api.routes['GET /admin/invitations'] = { body: [invitation({ status: 'accepted' })] };
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Aceptada')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('revokes only after confirming in the app', async () => {
    const { api, user } = open([invitation()], { 'DELETE /admin/invitations/i1': {} });
    await user.click(await screen.findByRole('button', { name: 'Revocar' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(keys(api)).not.toContain('DELETE /admin/invitations/i1');

    await user.click(screen.getByRole('button', { name: 'Revocar' }));
    api.routes['GET /admin/invitations'] = { body: [invitation({ status: 'revoked' })] };
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Revocar' }));
    expect(await screen.findByText('Revocada')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
