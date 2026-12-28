import type { TemplateContent } from '../../../shared/api/types';

export function TemplatePreview({ rendered }: { rendered?: TemplateContent }) {
  return (
    <div className="preview">
      <h3>Vista previa</h3>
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
