import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { isSiteClosed } from '../../shared/api/client';
import { describeError } from '../../shared/api/errors';
import { Loading, RetryState } from '../../shared/ui/feedback';
import { GateLayout } from './GateLayout';
import { LoginForm } from './LoginForm';
import { safeReturnPath } from './safePath';
import { useSession } from './session';

export function LoginPage() {
  const { status, login, restore } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  if (status.state === 'authenticated') {
    return <Navigate to={safeReturnPath(params.get('next'))} replace />;
  }

  async function submit(email: string, password: string) {
    setPending(true);
    setError(undefined);
    try {
      await login(email, password);
    } catch (cause) {
      if (isSiteClosed(cause)) return void navigate('/', { replace: true });
      setError(
        describeError(cause, {
          400: 'Revisa el correo y la contraseña.',
          401: 'Correo o contraseña incorrectos.',
        }),
      );
      setPending(false);
    }
  }

  return (
    <GateLayout title="NexoApp">
      <p>Un lugar privado para el grupo. Solo se entra con invitación.</p>
      {status.state === 'loading' && <Loading />}
      {status.state === 'unavailable' && <RetryState error={status.error} onRetry={restore} />}
      {/* Also while closed: it is how the admin gets back in. */}
      {(status.state === 'anonymous' || status.state === 'closed') && (
        <LoginForm
          pending={pending}
          error={error}
          onSubmit={(email, password) => void submit(email, password)}
        />
      )}
      <Link className="textlink" to="/terms">
        Términos y condiciones
      </Link>
    </GateLayout>
  );
}
