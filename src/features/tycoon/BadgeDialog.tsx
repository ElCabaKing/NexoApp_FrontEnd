import { type SyntheticEvent, useState } from 'react';
import { Dialog } from '../../shared/ui/Dialog';
import { Outcome } from '../../shared/ui/Outcome';
import { badgeName } from './labels';
import type { TycoonState } from './types';

export type Choice = TycoonState['badges']['earned'][number]['key'] | 'NONE';

interface Props {
  badges: TycoonState['badges'];
  pending: boolean;
  error?: string;
  onSave: (choice: Choice) => void;
  onClose: () => void;
}

export function BadgeDialog({ badges: { shown, earned }, pending, error, onSave, onClose }: Props) {
  const [choice, setChoice] = useState<Choice>(shown ?? 'NONE');
  const options: { key: Choice; name: string }[] = [
    ...earned.map((badge) => ({ key: badge.key, name: badgeName(badge) })),
    { key: 'NONE', name: 'Sin marco' },
  ];

  function submit(event: SyntheticEvent) {
    event.preventDefault();
    onSave(choice);
  }

  return (
    <Dialog title="Tu marco" onClose={onClose}>
      <form className="choices" onSubmit={submit}>
        <p className="mute">Todo el grupo lo ve en tu avatar.</p>
        {options.map(({ key, name }) => (
          <label key={key} className="mode">
            <input
              type="radio"
              name="badge"
              checked={choice === key}
              onChange={() => setChoice(key)}
            />
            {name}
          </label>
        ))}
        <Outcome pending={pending} error={error} />
        <button className="btn" disabled={pending}>
          Guardar
        </button>
      </form>
    </Dialog>
  );
}
