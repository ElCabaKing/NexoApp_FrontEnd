import { useState } from 'react';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { backdrop, characterColor, Face, Tile, tint } from './Art';
import { CHARACTERS, coins, fullName, income, RARITIES, VARIANTS } from './labels';
import type { TycoonState, Unit } from './types';

interface Props {
  game: TycoonState;
  pending: boolean;
  selectedId?: string;
  onSelect: (id: string) => void;
  onSell: (unit: Unit) => void;
}

/** One room per slot, the characters that earn the most first. */
export function Lair({ game, pending, selectedId, onSelect, onSell }: Props) {
  const units = [...game.units].sort((a, b) => b.income - a.income);
  const selected = units.find(({ id }) => id === selectedId);
  const free = Math.max(0, game.slots.total - units.length);
  return (
    <section aria-label="Tu guarida">
      <div className="house">
        <div className="cap">
          <b>Tu guarida</b>
          <b>
            {game.slots.used} de {game.slots.total} casillas
          </b>
        </div>
        {units.map((unit) => (
          <button
            key={unit.id}
            type="button"
            className={`room ${backdrop(unit.variant)}`}
            style={characterColor(unit.character)}
            aria-pressed={unit.id === selectedId}
            aria-label={`${fullName(unit.character, unit.variant)}, ${income(unit.income)} por segundo`}
            onClick={() => onSelect(unit.id)}
          >
            <b>{unit.character}</b>
            <span className={`sprite ${tint(unit.variant)}`}>
              <Face character={unit.character} />
            </span>
            <em>
              {unit.variant === 'NORMAL' ? `${income(unit.income)}/s` : VARIANTS[unit.variant]}
            </em>
          </button>
        ))}
        {Array.from({ length: free }, (_, index) => (
          <div key={index} className="room free">
            Libre
          </div>
        ))}
      </div>
      {selected && (
        <Detail
          key={selected.id}
          unit={selected}
          copies={units.filter((unit) => sameVersion(unit, selected)).length}
          pending={pending}
          onSell={() => onSell(selected)}
        />
      )}
    </section>
  );
}

const sameVersion = (a: Unit, b: Unit) => a.character === b.character && a.variant === b.variant;

interface DetailProps {
  unit: Unit;
  copies: number;
  pending: boolean;
  onSell: () => void;
}

function Detail({ unit, copies, pending, onSell }: DetailProps) {
  const [asking, setAsking] = useState(false);
  const name = fullName(unit.character, unit.variant);
  const { rarity } = CHARACTERS[unit.character];
  const replaceable = rarity === 'COMMON' && unit.variant === 'NORMAL';
  return (
    <div className="detail">
      <Tile character={unit.character} variant={unit.variant} />
      <div>
        <h2>{name}</h2>
        <p className="mute">
          {RARITIES[rarity]}. Tienes {copies}.
        </p>
        <p>
          Genera <b>{income(unit.income)}</b> por segundo.
        </p>
      </div>
      <button
        type="button"
        className="btn ghost"
        disabled={pending}
        onClick={() => (replaceable ? onSell() : setAsking(true))}
      >
        Vender por {coins(unit.saleValue)}
      </button>
      {asking && (
        <ConfirmDialog
          title="¿Vender?"
          message={`Vas a vender a ${name} por ${coins(unit.saleValue)} monedas. No se puede deshacer.`}
          confirmLabel="Vender"
          pending={pending}
          onConfirm={() => {
            setAsking(false);
            onSell();
          }}
          onCancel={() => setAsking(false)}
        />
      )}
    </div>
  );
}
