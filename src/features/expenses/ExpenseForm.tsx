import { type SyntheticEvent, useCallback, useState } from 'react';
import type { Member } from '../../shared/api/types';
import { parseCents } from '../../shared/format';
import { useResource } from '../../shared/hooks/useResource';
import { Dialog } from '../../shared/ui/Dialog';
import { ResourceView } from '../../shared/ui/feedback';
import { Outcome } from '../../shared/ui/Outcome';
import { useApi } from '../auth/session';
import type { NewExpense } from './useLedger';

interface Props {
  currentId: string;
  pending: boolean;
  error?: string;
  /** Answers whether it was added. */
  onAdd: (expense: NewExpense) => Promise<boolean>;
  onClose: () => void;
}

export function ExpenseForm(props: Props) {
  const api = useApi();
  const members = useResource(useCallback(() => api.request<Member[]>('/members'), [api]));
  return (
    <Dialog title="Agregar gasto" onClose={props.onClose}>
      <ResourceView resource={members}>
        {(list) => <Fields {...props} members={list} />}
      </ResourceView>
    </Dialog>
  );
}

function Fields({
  members,
  currentId,
  pending,
  error,
  onAdd,
  onClose,
}: Props & { members: Member[] }) {
  // The same id in every attempt: a lost answer never adds the expense twice.
  const [id] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidById, setPaidById] = useState(currentId);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [problem, setProblem] = useState<string>();

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const cents = parseCents(amount);
    const sharedWith = members.map((member) => member.id).filter((one) => !excluded.includes(one));
    if (cents === null) {
      setProblem('Escribe un monto válido, por ejemplo 12,50.');
    } else if (sharedWith.length === 0) {
      setProblem('Elige al menos a una persona.');
    } else {
      setProblem(undefined);
      if (await onAdd({ id, title, cents, paidById, sharedWith })) onClose();
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <label>
        ¿En qué se gastó?
        <input
          required
          pattern=".*\S.*"
          maxLength={80}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <label>
        Monto en dólares
        <input
          required
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </label>
      <label>
        ¿Quién pagó?
        <select value={paidById} onChange={(event) => setPaidById(event.target.value)}>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.displayName}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="checks">
        <legend>Se divide entre</legend>
        {members.map((member) => (
          <label key={member.id}>
            <input
              type="checkbox"
              checked={!excluded.includes(member.id)}
              onChange={(event) =>
                setExcluded(
                  event.target.checked
                    ? excluded.filter((one) => one !== member.id)
                    : [...excluded, member.id],
                )
              }
            />
            {member.displayName}
          </label>
        ))}
      </fieldset>
      <Outcome pending={pending} error={problem ?? error} />
      <button className="btn" disabled={pending}>
        Agregar gasto
      </button>
    </form>
  );
}
