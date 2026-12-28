import type { FormEvent } from 'react';
import type { EmailTemplate, TemplateContent } from '../../../shared/api/types';

interface Props {
  template: EmailTemplate;
  draft: TemplateContent;
  errors: string[];
  dirty: boolean;
  pending: boolean;
  onChange: (draft: TemplateContent) => void;
  onSave: () => void;
  onTest: () => void;
}

export function TemplateEditor(props: Props) {
  const { template, draft, errors, dirty, pending, onChange } = props;
  const set = (field: keyof TemplateContent) => (event: { target: { value: string } }) =>
    onChange({ ...draft, [field]: event.target.value });

  function submit(event: FormEvent) {
    event.preventDefault();
    props.onSave();
  }

  return (
    <form onSubmit={submit}>
      <p className="mute">
        Variables:{' '}
        {template.placeholders.map((name) => (
          <code key={name}>{`{{${name}}}`} </code>
        ))}
      </p>
      <label>
        Asunto
        <input value={draft.subject} onChange={set('subject')} maxLength={200} />
      </label>
      <label>
        Contenido HTML
        <textarea value={draft.html} onChange={set('html')} spellCheck={false} />
      </label>
      <label>
        Texto plano
        <textarea value={draft.text} onChange={set('text')} />
      </label>
      {errors.length > 0 && (
        <ul className="err" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      <div className="row">
        <button className="btn" disabled={pending || !dirty || errors.length > 0}>
          Guardar plantilla
        </button>
        <button
          type="button"
          className="btn ghost"
          disabled={pending || dirty}
          onClick={props.onTest}
        >
          Enviarme una prueba
        </button>
      </div>
      <small className="mute">
        {dirty
          ? 'Tienes cambios sin guardar. La prueba usa la versión guardada.'
          : 'Los cambios guardados se aplican desde el próximo envío.'}
      </small>
    </form>
  );
}
