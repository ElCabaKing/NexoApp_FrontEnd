import { useCallback, useLayoutEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { openLatest } from '../../pwa/openLatest';
import { ApiError } from '../../shared/api/client';
import { describeError } from '../../shared/api/errors';
import { useResource } from '../../shared/hooks/useResource';
import { ErrorText, Loading, RetryState } from '../../shared/ui/feedback';
import { TERMS_VERSION } from '../terms/terms';
import { GateLayout } from './GateLayout';
import { InviteForm } from './InviteForm';
import { useApi, useSession } from './session';

const INVALID =
  'La invitación no es válida, ya se usó o venció. Si ya creaste tu cuenta, inicia sesión. Si no, pide una nueva.';

/** Reads the token from the fragment and removes it from the address at once. */
function useFragmentToken(): string | null {
  const location = useLocation();
  const navigate = useNavigate();
  const inAddress = new URLSearchParams(location.hash.slice(1)).get('token');
  const [token, setToken] = useState(inAddress);
  if (inAddress && inAddress !== token) setToken(inAddress);

  useLayoutEffect(() => {
    if (location.hash) {
      void navigate({ pathname: location.pathname, search: location.search }, { replace: true });
    }
  }, [location, navigate]);

  return token;
}

export function InvitePage() {
  const token = useFragmentToken();
  return (
    <GateLayout title="Ya casi estás dentro">
      {token ? (
        <Invitation key={token} token={token} />
      ) : (
        <>
          <ErrorText>Abre de nuevo el enlace de tu correo de invitación.</ErrorText>
          <Link className="textlink" to="/login">
            Ya tengo cuenta
          </Link>
        </>
      )}
    </GateLayout>
  );
}

function Invitation({ token }: { token: string }) {
  const api = useApi();
  const { acceptInvitation } = useSession();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [rejected, setRejected] = useState(false);
  const [outdated, setOutdated] = useState(false);

  const load = useCallback(
    () =>
      api.requestPublic<{ email: string }>('/auth/invitation-info', {
        method: 'POST',
        body: { token },
      }),
    [api, token],
  );
  const info = useResource(load);
  const invalid = rejected || (info.error instanceof ApiError && info.error.status === 400);

  async function accept(displayName: string, password: string) {
    setPending(true);
    setError(undefined);
    try {
      await acceptInvitation({ token, displayName, password, termsVersion: TERMS_VERSION });
      await navigate('/', { replace: true });
    } catch (cause) {
      // The form already checks its fields, so a 400 means the link itself.
      if (cause instanceof ApiError && cause.status === 400) setRejected(true);
      else if (cause instanceof ApiError && cause.code === 'TERMS_OUTDATED') setOutdated(true);
      else setError(describeError(cause));
      setPending(false);
    }
  }

  if (invalid) {
    return (
      <>
        <ErrorText>{INVALID}</ErrorText>
        <Link className="textlink" to="/login">
          Ya tengo cuenta
        </Link>
      </>
    );
  }
  if (outdated) {
    return (
      <>
        <ErrorText>
          Los términos cambiaron. Carga la nueva versión para leerlos y aceptarlos.
        </ErrorText>
        <button
          type="button"
          className="btn sun"
          onClick={() => void openLatest(`/invite#token=${token}`)}
        >
          Cargar la nueva versión
        </button>
      </>
    );
  }
  if (!info.data) {
    if (info.loading) return <Loading />;
    return <RetryState error={info.error} onRetry={info.reload} />;
  }
  return (
    <>
      <p>Elige cómo te verá el grupo y crea tu contraseña.</p>
      <InviteForm
        email={info.data.email}
        pending={pending}
        error={error}
        onSubmit={(name, password) => void accept(name, password)}
      />
    </>
  );
}
