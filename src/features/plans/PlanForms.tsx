import { type SyntheticEvent, useState } from 'react';
import { Dialog } from '../../shared/ui/Dialog';
import { Outcome } from '../../shared/ui/Outcome';
import type { NewEvent, NewPoll } from './usePlans';

const MAX_OPTIONS = 6;

interface Props<T> {
  pending: boolean;
  error?: string;
  /** Answers whether it was created. */
  onCreate: (created: T) => Promise<boolean>;
  onClose: () => void;
}

/** The value a datetime-local input uses, in the time of this device. */
const localTime = (time: Date) =>
  new Date(time.getTime() - time.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function EventForm({ pending, error, onCreate, onClose }: Props<NewEvent>) {
  // The same id in every attempt: a lost answer never creates the plan twice.
  const [id] = useState(() => crypto.randomUUID());
  const [min] = useState(() => localTime(new Date()));
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState('');
  const [place, setPlace] = useState('');

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const startsAt = new Date(when).toISOString();
    if (await onCreate({ id, title, place, startsAt })) onClose();
  }

  return (
    <Dialog title="Crear plan" onClose={onClose}>
      <form onSubmit={(event) => void submit(event)}>
        <label>
          Nombre
          <input
            required
            pattern=".*\S.*"
            maxLength={80}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          Fecha y hora
          <input
            type="datetime-local"
            required
            min={min}
            value={when}
            onChange={(event) => setWhen(event.target.value)}
          />
        </label>
        <label>
          Lugar
          <input
            required
            pattern=".*\S.*"
            maxLength={80}
            value={place}
            onChange={(event) => setPlace(event.target.value)}
          />
        </label>
        <Outcome pending={pending} error={error} />
        <button className="btn" disabled={pending}>
          Crear plan
        </button>
      </form>
    </Dialog>
  );
}

export function PollForm({ pending, error, onCreate, onClose }: Props<NewPoll>) {
  const [id] = useState(() => crypto.randomUUID());
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '', '']);
  const [problem, setProblem] = useState<string>();

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const filled = options.map((text) => text.trim()).filter(Boolean);
    if (new Set(filled.map((text) => text.toLowerCase())).size < filled.length) {
      setProblem('Hay opciones repetidas.');
      return;
    }
    setProblem(undefined);
    if (await onCreate({ id, question, options: filled })) onClose();
  }

  return (
    <Dialog title="Crear votación" onClose={onClose}>
      <form onSubmit={(event) => void submit(event)}>
        <label>
          Pregunta
          <input
            required
            pattern=".*\S.*"
            maxLength={120}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
        </label>
        {options.map((text, index) => (
          <label key={index}>
            Opción {index + 1}
            <input
              required={index < 2}
              pattern=".*\S.*"
              maxLength={80}
              value={text}
              onChange={(event) =>
                setOptions(options.map((old, at) => (at === index ? event.target.value : old)))
              }
            />
          </label>
        ))}
        <small className="mute">Las opciones vacías no se guardan.</small>
        {options.length < MAX_OPTIONS && (
          <button
            type="button"
            className="btn ghost start"
            onClick={() => setOptions([...options, ''])}
          >
            Otra opción
          </button>
        )}
        <Outcome pending={pending} error={problem ?? error} />
        <button className="btn" disabled={pending}>
          Crear votación
        </button>
      </form>
    </Dialog>
  );
}
