import { useCallback, useState, type FormEvent } from 'react';
import type { Invitation } from '../../../shared/api/types';
import { useAction, type Feedback } from '../../../shared/hooks/useAction';
import { useResource } from '../../../shared/hooks/useResource';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { ResourceView } from '../../../shared/ui/feedback';
import { Outcome } from '../../../shared/ui/Outcome';
import { useApi } from '../../auth/session';
import { InvitationList } from './InvitationList';

const PATH = '/admin/invitations';

/** A failed send still creates the invitation, so it is reported apart. */
const sendOutcome = ({ delivery }: Invitation, success: string): Feedback =>
  delivery.status === 'failed'
    ? { error: 'La invitación se guardó, pero el correo no se pudo enviar. Usa Reenviar.' }
    : { notice: success };

export function InvitationsPage() {
  const api = useApi();
  const invitations = useResource(useCallback(() => api.request<Invitation[]>(PATH), [api]));
  const action = useAction();
  const [revoking, setRevoking] = useState<Invitation>();

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = (new FormData(form).get('email') as string).trim();
    const done = await action.run(
      async () => {
        const created = await api.request<Invitation>(PATH, { method: 'POST', body: { email } });
        return sendOutcome(created, `Invitación enviada a ${created.email}.`);
      },
      {
        400: 'Revisa el correo.',
        409: 'Ese correo ya tiene cuenta o una invitación abierta.',
      },
    );
    if (done) form.reset();
    invitations.reload();
  }

  async function resend({ id, email }: Invitation) {
    await action.run(
      async () => {
        const sent = await api.request<Invitation>(`${PATH}/${id}/resend`, { method: 'POST' });
        return sendOutcome(sent, `Enviamos un enlace nuevo a ${email}.`);
      },
      { 409: 'Esa invitación ya se aceptó o se revocó.' },
    );
    invitations.reload();
  }

  async function revoke({ id, email }: Invitation) {
    await action.run(
      async () => {
        await api.request(`${PATH}/${id}`, { method: 'DELETE' });
        return { notice: `Revocaste la invitación de ${email}.` };
      },
      { 409: 'Esa invitación ya se aceptó.' },
    );
    setRevoking(undefined);
    invitations.reload();
  }

  return (
    <section className="field">
      <h2>Invitaciones</h2>
      <form className="row end" onSubmit={(event) => void create(event)}>
        <label className="grow">
          Correo de la persona
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            placeholder="nombre@ejemplo.com"
          />
        </label>
        <button className="btn" disabled={action.pending}>
          Enviar invitación
        </button>
      </form>
      <Outcome {...action} />
      <ResourceView resource={invitations}>
        {(list) => (
          <InvitationList
            invitations={list}
            busy={action.pending}
            onResend={(invitation) => void resend(invitation)}
            onRevoke={setRevoking}
          />
        )}
      </ResourceView>
      {revoking && (
        <ConfirmDialog
          title="Revocar invitación"
          message={`El enlace enviado a ${revoking.email} dejará de funcionar.`}
          confirmLabel="Revocar"
          pending={action.pending}
          onConfirm={() => void revoke(revoking)}
          onCancel={() => setRevoking(undefined)}
        />
      )}
    </section>
  );
}
