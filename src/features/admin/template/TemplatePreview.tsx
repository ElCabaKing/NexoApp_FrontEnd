import type { TemplateContent } from '../../../shared/api/types';
import { RetryState } from '../../../shared/ui/feedback';

interface Props {
  rendered?: TemplateContent;
  failure?: unknown;
  onRetry: () => void;
}

export function TemplatePreview({ rendered, failure, onRetry }: Props) {
  return (
    <div className="preview">
      <h3>Vista previa</h3>
      {failure !== undefined && (
        <RetryState error={failure} onRetry={onRetry} context="No se pudo actualizar." />
      )}
      <p>
        Asunto: <b>{rendered?.subject}</b>
      </p>
      {/* An empty sandbox: no scripts, forms, popups or access to the app. */}
      <iframe title="Vista previa del correo" sandbox="" srcDoc={rendered?.html ?? ''} />
      <details>
        <summary>Ver el texto plano</summary>
        <pre>{rendered?.text}</pre>
      </details>
    </div>
  );
}
