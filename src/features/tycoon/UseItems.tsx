import { type SyntheticEvent, useState } from 'react';
import { Dialog } from '../../shared/ui/Dialog';
import { Outcome } from '../../shared/ui/Outcome';
import { coins, ITEMS } from './labels';
import type { BagItem } from './types';

const HOURS_SECONDS = 2 * 3600;
const DOUBLE_MINUTES = 15;

function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours} h`, rest > 0 && `${rest} min`].filter(Boolean).join(' ');
}

interface Props {
  item: BagItem;
  owned: number;
  incomePerSecond: number;
  pending: boolean;
  error?: string;
  onUse: (count: number) => void;
  onClose: () => void;
}

/** Asks how many to use; only for who has several. */
export function UseItemsDialog(props: Props) {
  const { item, owned, incomePerSecond, pending, error, onUse, onClose } = props;
  const [text, setText] = useState('1');
  const count = Number(text);
  const valid = Number.isInteger(count) && count >= 1 && count <= owned;

  function submit(event: SyntheticEvent) {
    event.preventDefault();
    if (valid) onUse(count);
  }

  return (
    <Dialog title={`Usar ${ITEMS[item].name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="row end">
          <label className="grow">
            ¿Cuántos? Tienes {owned}
            <input
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={owned}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </label>
          <button type="button" className="btn ghost" onClick={() => setText(String(owned))}>
            Todos
          </button>
        </div>
        <p>
          {!valid
            ? `Elige un número entre 1 y ${owned}.`
            : item === 'HOURS'
              ? `Recibirás ${coins(incomePerSecond * HOURS_SECONDS * count)} monedas.`
              : `Suma ${duration(DOUBLE_MINUTES * count)} de ingresos dobles.`}
        </p>
        <Outcome pending={pending} error={error} />
        <button className="btn" disabled={pending || !valid}>
          Usar {valid && count}
        </button>
      </form>
    </Dialog>
  );
}
