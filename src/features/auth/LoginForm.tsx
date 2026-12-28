import type { FormEvent } from 'react';
import { ErrorText, WakingNotice } from '../../shared/ui/feedback';

interface Props {
  pending: boolean;
  error?: string;
  onSubmit: (email: string, password: string) => void;
}

export function LoginForm({ pending, error, onSubmit }: Props) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSubmit(data.get('email') as string, data.get('password') as string);
  }

  return (
    <form onSubmit={submit}>
      <label>
        Correo
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Contraseña
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <ErrorText>{error}</ErrorText>
      <button className="btn sun" disabled={pending}>
        {pending ? 'Entrando…' : 'Entrar'}
      </button>
      <WakingNotice pending={pending} />
    </form>
  );
}
