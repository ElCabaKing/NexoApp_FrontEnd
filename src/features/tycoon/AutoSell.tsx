import { type SyntheticEvent, useState } from 'react';
import { plural } from '../../shared/format';
import { Dialog } from '../../shared/ui/Dialog';
import { Outcome } from '../../shared/ui/Outcome';
import { Tile } from './Art';
import { CHARACTER_LIST, VARIANT_LIST, VARIANTS } from './labels';
import type { AutoSellMode, TycoonState } from './types';

type AutoSell = TycoonState['autoSell'];

const MODES: Record<AutoSellMode, { name: string; text: string }> = {
  OFF: { name: 'Apagada', text: 'Todo lo que sale de las cajas se queda en tu guarida.' },
  REPEATED: {
    name: 'Vender repetidos',
    text: 'Se queda el primero de cada versión. Los siguientes se venden al salir.',
  },
  CHOSEN: {
    name: 'Elegir cuáles vender',
    text: 'Las versiones que marques se venden siempre al salir.',
  },
};

export function autoSellLabel({ mode, versions }: AutoSell) {
  if (mode === 'CHOSEN') return plural(versions.length, 'elegido', 'elegidos');
  return mode === 'REPEATED' ? 'repetidos' : 'apagada';
}

interface Props {
  current: AutoSell;
  discovered: string[];
  pending: boolean;
  error?: string;
  onSave: (autoSell: AutoSell) => void;
  onClose: () => void;
}

export function AutoSellDialog({ current, discovered, pending, error, onSave, onClose }: Props) {
  const [mode, setMode] = useState(current.mode);
  const [versions, setVersions] = useState(current.versions);

  function submit(event: SyntheticEvent) {
    event.preventDefault();
    onSave({ mode, versions });
  }

  return (
    <Dialog title="Venta automática" onClose={onClose}>
      <form className="auto-sell" onSubmit={submit}>
        <p className="mute">
          Solo afecta a las cajas que abras desde ahora, y paga lo mismo que una venta normal.
        </p>
        {(Object.keys(MODES) as AutoSellMode[]).map((key) => (
          <label key={key} className="mode">
            <input type="radio" name="mode" checked={mode === key} onChange={() => setMode(key)} />
            <span>
              {MODES[key].name}
              <small className="mute">{MODES[key].text}</small>
            </span>
          </label>
        ))}
        {mode === 'CHOSEN' &&
          CHARACTER_LIST.map((character) => (
            <fieldset key={character}>
              <legend>{character}</legend>
              {VARIANT_LIST.map((variant) => {
                const version = `${character}:${variant}`;
                const known = discovered.includes(version);
                return (
                  <label key={variant}>
                    <Tile character={character} variant={variant} hidden={!known} />
                    <input
                      type="checkbox"
                      aria-label={`${character} ${VARIANTS[variant]}${known ? '' : ', sin descubrir'}`}
                      disabled={!known}
                      checked={versions.includes(version)}
                      onChange={(event) =>
                        setVersions(
                          event.target.checked
                            ? [...versions, version]
                            : versions.filter((one) => one !== version),
                        )
                      }
                    />
                    <small>{VARIANTS[variant]}</small>
                  </label>
                );
              })}
            </fieldset>
          ))}
        <div className="save">
          <Outcome pending={pending} error={error} />
          <button className="btn" disabled={pending}>
            Guardar
          </button>
        </div>
      </form>
    </Dialog>
  );
}
