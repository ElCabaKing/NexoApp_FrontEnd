import { BOONS } from './content.js';
import { decide, isOver, newRun, type Run, type Setup, towerOf } from './run.js';

/** Plays alone, only for the tests here and in the web app. */

const worth = (run: Run) =>
  run.phase === 'LOST'
    ? -10_000
    : run.heroes.reduce((sum, { hp }) => sum + hp + (hp > 0 ? 25 : 0), 0) -
      run.foes.reduce((sum, { hp }) => sum + hp, 0) +
      run.valor * 4;

/** The best action looking one turn ahead. */
function bestMove(run: Run): string {
  const moves = ['guard', ...run.heroes.map((_, index) => `swap:${index}`)];
  run.foes.forEach((_, index) => moves.push(`attack:${index}`, `skill:${index}`));
  let best = { value: -Infinity, move: '' };
  for (const move of moves) {
    const copy = structuredClone(run);
    try {
      decide(copy, move);
    } catch {
      continue;
    }
    if (worth(copy) > best.value) best = { value: worth(copy), move };
  }
  return best.move;
}

function nextDecision(run: Run): string {
  switch (run.phase) {
    case 'PATH': {
      const paths = towerOf(run.setup.week)[run.floor];
      const hurt = run.heroes.some(({ hp, maxHp }) => hp < maxHp / 2);
      const rest = paths.findIndex(({ kind }) => kind === 'REST');
      return `path:${hurt && rest >= 0 ? rest : 0}`;
    }
    case 'FIGHT':
      return bestMove(run);
    case 'REWARD':
      return run.offers.length > 0 ? 'take:0' : 'skip';
    case 'SHOP':
      return 'leave';
    case 'REST':
      return 'heal';
    default:
      return 'choose:0';
  }
}

/** A run that beats the boss, with every upgrade so that it is soon found. */
export function winningRun(week: number): { setup: Setup; decisions: string[] } {
  for (let seed = 1; seed < 500; seed++) {
    const setup: Setup = {
      week,
      seed,
      team: (['BRYESTER', 'GHOST', 'PACMIN'] as const).map((character) => ({
        character,
        variant: 'LUCKY',
      })),
      boons: [...BOONS],
    };
    const run = newRun(setup);
    const decisions: string[] = [];
    while (!isOver(run)) {
      const decision = nextDecision(run);
      decide(run, decision);
      decisions.push(decision);
    }
    if (run.phase === 'WON') return { setup, decisions };
  }
  throw new Error('No winning run found');
}
