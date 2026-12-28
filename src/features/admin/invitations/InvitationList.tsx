import type { Invitation } from '../../../shared/api/types';

const STATUS: Record<Invitation['status'], { label: string; tone: string }> = {
  pending: { label: 'Pendiente', tone: 'wait' },
  accepted: { label: 'Aceptada', tone: 'ok' },
  revoked: { label: 'Revocada', tone: 'no' },
  expired: { label: 'Vencida', tone: 'no' },
};

const date = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });

interface Props {
  invitations: Invitation[];
  busy: boolean;
  onResend: (invitation: Invitation) => void;
  onRevoke: (invitation: Invitation) => void;
}

export function InvitationList({ invitations, busy, onResend, onRevoke }: Props) {
  if (invitations.length === 0) return <p>Todavía no has invitado a nadie.</p>;
  return (
    <ul className="list">
      {invitations.map((invitation) => {
        const open = invitation.status === 'pending' || invitation.status === 'expired';
        const { label, tone } = STATUS[invitation.status];
        return (
          <li key={invitation.id}>
            <div className="g">
              <span className="break">{invitation.email}</span>
              {invitation.status === 'pending' && (
                <>
                  <br />
                  <small className="mute">
                    Vence el {date.format(new Date(invitation.expiresAt))}
                  </small>
                </>
              )}
            </div>
            <span className={`tag ${tone}`}>{label}</span>
            {open && invitation.delivery.status === 'failed' && (
              <span className="tag no">Falló el envío</span>
            )}
            {open && (
              <div className="row">
                <button
                  type="button"
                  className="btn ghost"
                  disabled={busy}
                  onClick={() => onResend(invitation)}
                >
                  Reenviar
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  disabled={busy}
                  onClick={() => onRevoke(invitation)}
                >
                  Revocar
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
