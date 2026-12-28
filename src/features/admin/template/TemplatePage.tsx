import { useCallback, useState } from 'react';
import { useBlocker } from 'react-router';
import type { EmailTemplate, TemplateContent } from '../../../shared/api/types';
import { useUnsavedChanges } from '../../../shared/hooks/unsaved';
import { useAction } from '../../../shared/hooks/useAction';
import { useResource } from '../../../shared/hooks/useResource';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { ResourceView } from '../../../shared/ui/feedback';
import { Outcome } from '../../../shared/ui/Outcome';
import { useApi, useSession } from '../../auth/session';
import { TemplateEditor } from './TemplateEditor';
import { templateErrors } from './templateErrors';
import { TemplatePreview } from './TemplatePreview';
import { useTemplatePreview } from './useTemplatePreview';

const PATH = '/admin/email-templates/invitation';

// Textareas only produce \n, so compare the stored text the same way.
const content = ({ subject, html, text }: TemplateContent): TemplateContent => ({
  subject,
  html: html.replaceAll('\r\n', '\n'),
  text: text.replaceAll('\r\n', '\n'),
});

export function TemplatePage() {
  const api = useApi();
  const template = useResource(useCallback(() => api.request<EmailTemplate>(PATH), [api]));
  return (
    <section>
      <h2>Correo de invitación</h2>
      <ResourceView resource={template}>{(data) => <Editing template={data} />}</ResourceView>
    </section>
  );
}

function Editing({ template }: { template: EmailTemplate }) {
  const api = useApi();
  const [saved, setSaved] = useState(() => content(template));
  const [draft, setDraft] = useState(saved);
  // The draft the server refused; the reasons do not apply to later ones.
  const [refused, setRefused] = useState<{ draft: TemplateContent; errors: string[] }>();
  const action = useAction();
  const preview = useTemplatePreview(PATH, draft);
  const dirty =
    draft.subject !== saved.subject || draft.html !== saved.html || draft.text !== saved.text;

  useUnsavedChanges(dirty);
  const { status } = useSession();
  // An ended session must always be able to reach the login page.
  const blocker = useBlocker(dirty && status.state === 'authenticated');

  function save() {
    void action.run(async () => {
      try {
        const stored = await api.request<EmailTemplate>(PATH, { method: 'PUT', body: draft });
        setSaved(content(stored));
        // The person may have kept typing meanwhile.
        setDraft((current) => (current === draft ? content(stored) : current));
        return { notice: 'Plantilla guardada.' };
      } catch (error) {
        const errors = templateErrors(error);
        if (errors.length === 0) throw error;
        setRefused({ draft, errors });
        return {};
      }
    });
  }

  function test() {
    void action.run(async () => {
      const { to, delivery } = await api.request<{ to: string; delivery: 'sent' | 'failed' }>(
        `${PATH}/test`,
        { method: 'POST' },
      );
      return delivery === 'sent'
        ? { notice: `Enviamos una prueba a ${to}.` }
        : { error: 'No se pudo enviar la prueba. Revisa la configuración de correo.' };
    });
  }

  return (
    <div className="two">
      <div>
        <TemplateEditor
          template={template}
          draft={draft}
          errors={refused?.draft === draft ? refused.errors : preview.errors}
          dirty={dirty}
          pending={action.pending}
          onChange={setDraft}
          onSave={save}
          onTest={test}
        />
        <Outcome {...action} />
      </div>
      <TemplatePreview
        rendered={preview.rendered}
        failure={preview.failure}
        onRetry={preview.retry}
      />
      {blocker.state === 'blocked' && (
        <ConfirmDialog
          title="Cambios sin guardar"
          message="Si sales ahora, perderás los cambios de la plantilla."
          cancelLabel="Seguir editando"
          confirmLabel="Salir sin guardar"
          onConfirm={() => blocker.proceed()}
          onCancel={() => blocker.reset()}
        />
      )}
    </div>
  );
}
