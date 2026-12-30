import { useCallback, useState } from 'react';
import { useAction } from '../../../shared/hooks/useAction';
import { useResource } from '../../../shared/hooks/useResource';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { ResourceView } from '../../../shared/ui/feedback';
import { Outcome } from '../../../shared/ui/Outcome';
import { useApi } from '../../auth/session';

const PATH = '/admin/site';

interface Site {
  closed: boolean;
}

export function SitePage() {
  const api = useApi();
  const site = useResource(useCallback(() => api.request<Site>(PATH), [api]));
  const action = useAction();
  const [asking, setAsking] = useState(false);

  async function change(closed: boolean) {
    await action.run(async () => {
      site.replace(await api.request<Site>(PATH, { method: 'PUT', body: { closed } }));
      return { notice: closed ? 'Deshabilitaste la página.' : 'Habilitaste la página.' };
    });
    setAsking(false);
  }

  return (
    <section className="field">
      <h2>Página</h2>
      <ResourceView resource={site}>
        {({ closed }) => (
          <>
            <p>
              <span className={`tag ${closed ? 'no' : 'ok'}`}>
                {closed ? 'Deshabilitada' : 'Habilitada'}
              </span>
            </p>
            <p>
              {closed
                ? 'Nadie más puede entrar: solo ven a GOYO triste. Si sales de tu cuenta, vuelve a entrar desde /login.'
                : 'Si la deshabilitas, los demás solo verán a GOYO triste con el aviso de que ya no está disponible. Tú podrás seguir entrando.'}
            </p>
            <div className="row">
              <button
                type="button"
                className="btn"
                disabled={action.pending}
                onClick={() => (closed ? void change(false) : setAsking(true))}
              >
                {closed ? 'Habilitar la página' : 'Deshabilitar la página'}
              </button>
            </div>
          </>
        )}
      </ResourceView>
      <Outcome {...action} />
      {asking && (
        <ConfirmDialog
          title="Deshabilitar la página"
          message="Todos los integrantes dejarán de poder usarla hasta que la habilites otra vez. No se borra nada."
          confirmLabel="Deshabilitar"
          pending={action.pending}
          onConfirm={() => void change(true)}
          onCancel={() => setAsking(false)}
        />
      )}
    </section>
  );
}
