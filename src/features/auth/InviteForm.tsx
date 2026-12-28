import { useState, type FormEvent } from 'react';
import { ErrorText, WakingNotice } from '../../shared/ui/feedback';

// These and the name length must match the backend's AcceptInvitationDto:
// InvitePage takes a refusal there as an unusable link.
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

interface Props {
  email: string;
  pending: boolean;
  error?: string;
  onSubmit: (displayName: string, password: string) => void;
}

export function InviteForm({ email, pending, error, onSubmit }: Props) {
  const [problem, setProblem] = useState<string>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const displayName = (data.get('displayName') as string).trim();
    const password = data.get('password') as string;
    if (!displayName) return setProblem('Escribe tu nombre.');
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      return setProblem(
        `La contraseña debe tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`,
      );
    }
    if (!data.has('terms')) return setProblem('Para entrar debes aceptar los términos.');
    setProblem(undefined);
    onSubmit(displayName, password);
  }

  return (
    <form onSubmit={submit} noValidate>
      <p>
        Invitación para <strong className="break">{email}</strong>
      </p>
      {/* Lets password managers file the new password under the right account. */}
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <label>
        Tu nombre
        <input name="displayName" autoComplete="nickname" maxLength={80} required />
      </label>
      <label>
        Contraseña
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          aria-describedby="password-hint"
          required
        />
      </label>
      <small id="password-hint">
        Entre {PASSWORD_MIN} y {PASSWORD_MAX} caracteres.
      </small>
      <label className="check">
        <input type="checkbox" name="terms" required />
        <span>
          Acepto los{' '}
          <a className="textlink" href="/terms" target="_blank" rel="noopener">
            términos y condiciones
          </a>
        </span>
      </label>
      <ErrorText>{problem ?? error}</ErrorText>
      <button className="btn sun" disabled={pending}>
        {pending ? 'Creando…' : 'Crear mi cuenta'}
      </button>
      <WakingNotice pending={pending} />
    </form>
  );
}
