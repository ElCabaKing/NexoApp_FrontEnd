import { useEffect, useState } from 'react';
import { Dialog } from '../../shared/ui/Dialog';
import { useUser } from '../auth/session';
import { Tile } from '../tycoon/Art';
import { turnText } from './labels';
import { Team } from './Team';
import type { Battle, Fighter, Side } from './types';

const TURN_MS = 800;

interface Props {
  battle: Battle;
  names: Record<Side, string>;
  onClose: () => void;
}

/** Plays the turns one by one; the server has already decided everything. */
export function BattleDialog({ battle, names, onClose }: Props) {
  const { id } = useUser();
  const { turns } = battle;
  const [shown, setShown] = useState(0);
  const finished = shown >= turns.length;
  useEffect(() => {
    if (finished) return;
    const timer = setTimeout(() => setShown((old) => old + 1), TURN_MS);
    return () => clearTimeout(timer);
  }, [shown, finished]);

  const turn = shown > 0 ? turns[shown - 1] : undefined;
  const attacking = battle.attackerId === id;
  return (
    <Dialog title={`${names.attacker} contra ${names.defender}`} onClose={onClose}>
      <div className="arena">
        <Corner
          key="attacker"
          name={names.attacker}
          fighters={battle.attackers}
          front={turn?.attacker}
          hitting={turn?.by === 'attacker'}
          shown={shown}
        />
        <Corner
          key="defender"
          name={names.defender}
          fighters={battle.defenders}
          front={turn?.defender}
          hitting={turn?.by === 'defender'}
          shown={shown}
        />
      </div>
      <p className="told">
        {turn ? turnText(turn, battle, names) : 'Los dos equipos están listos.'}
      </p>
      <p role="status" className="notice verdict">
        {finished && verdict(attacking, battle.won)}
      </p>
      {!finished && (
        <button type="button" className="btn" onClick={() => setShown(turns.length)}>
          Ver el resultado
        </button>
      )}
    </Dialog>
  );
}

function verdict(attacking: boolean, won: boolean): string {
  if (attacking) return won ? '¡Ganaste el asalto!' : 'La defensa aguantó. Prueba otro orden.';
  return won ? 'Vencieron a tu defensa.' : '¡Tu defensa aguantó!';
}

interface CornerProps {
  name: string;
  fighters: Fighter[];
  front?: { index: number; hp: number };
  hitting: boolean;
  shown: number;
}

function Corner({ name, fighters, front, hitting, shown }: CornerProps) {
  const index = front?.index ?? 0;
  const fighter = fighters[index];
  const hp = front?.hp ?? fighter.hp;
  return (
    <div className="corner">
      <b>{name}</b>
      {/* A new key restarts the movement on every blow. */}
      <span key={hitting ? shown : 'still'} className={hitting ? 'hop' : undefined}>
        <Tile character={fighter.character} variant={fighter.variant} />
      </span>
      <b>{fighter.character}</b>
      <span className="health" aria-hidden="true">
        <i style={{ width: `${(hp / fighter.hp) * 100}%` }} />
      </span>
      <small>
        {hp} de {fighter.hp}
      </small>
      <Team fighters={fighters} down={hp === 0 ? index + 1 : index} />
    </div>
  );
}
