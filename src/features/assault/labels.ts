import type { Character } from '../tycoon/types';
import type { Battle, Turn } from './types';

/** The numbers live in the backend, in src/assault/fight.ts. */
export const ABILITIES: Record<Character, string> = {
  ECL: 'Su primer golpe hace el doble de daño.',
  XX: 'Al caer, le quita 20 de vida a quien lo venció.',
  BRYESTER: 'Recibe un 30 % menos de daño.',
  GHOST: 'Esquiva el primer golpe.',
  EMAFAKE: 'Copia el ataque de su rival si es más fuerte.',
  LEINIUS: 'Al caer, el siguiente de su equipo gana 5 de ataque.',
  PACMIN: 'Recupera el 30 % del daño que hace.',
  GOYO: 'Duerme su primer turno y después golpea con el triple de fuerza.',
};

/** What happened in a turn. */
export function turnText(
  turn: Turn,
  battle: Battle,
  names: { attacker: string; defender: string },
) {
  const attacker = `${battle.attackers[turn.attacker.index].character} de ${names.attacker}`;
  const defender = `${battle.defenders[turn.defender.index].character} de ${names.defender}`;
  const [who, rival] = turn.by === 'attacker' ? [attacker, defender] : [defender, attacker];
  switch (turn.kind) {
    case 'SLEEP':
      return `${who} se queda durmiendo.`;
    case 'DODGE':
      return `${rival} esquiva el golpe de ${who}.`;
    case 'REVENGE':
      return `${who} cae, pero le quita ${turn.damage} a ${rival}.`;
    case 'HIT': {
      const healed = turn.heal > 0 ? ` y recupera ${turn.heal}` : '';
      return `${who} le quita ${turn.damage} a ${rival}${healed}.`;
    }
  }
}
