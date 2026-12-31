import {
  BOONS,
  type BoonKey,
  type Character,
  type Choice,
  type Effects,
  type EventKey,
  EVENTS,
  FLOOR_STEP,
  FLOORS,
  type FoeData,
  type FoeKey,
  FOES,
  HEROES,
  keysOf,
  type Move,
  MOVES,
  PATIENCE,
  PRICES,
  type RelicKey,
  RELICS,
  SEASON_WEEKS,
  SHADOW_GROWTH,
  type Tier,
  type Trait,
  VALOR,
  type Variant,
  VARIANT_STEP,
  VARIANTS,
  WEEKS,
} from './content.js';

/**
 * The rules of a run. Pure and seeded: the same setup and decisions always give
 * the same result, here and on the server.
 */

export interface Setup {
  /** Counted from the first season. */
  week: number;
  seed: number;
  team: { character: Character; variant: Variant }[];
  boons: BoonKey[];
}

export interface Hero {
  character: Character;
  variant: Variant;
  hp: number;
  maxHp: number;
  attack: number;
  /** Damage at the end of each turn; one less every time. */
  burn: number;
  /** GOYO slept: the next blow is far stronger. */
  rested: boolean;
}
export interface Foe {
  key: FoeKey;
  hp: number;
  maxHp: number;
  attack: number;
  block: number;
  burn: number;
  /** Turns left hitting less. */
  weak: number;
  stunned: boolean;
  /** In its second half, or without its partner. */
  raging: boolean;
  returned: boolean;
  /** What it will do after the next action. */
  move: Move;
}

export type Node =
  | { kind: 'FIGHT' | 'ELITE' | 'BOSS'; foes: readonly FoeKey[] }
  | { kind: 'SHOP' | 'REST' }
  | { kind: 'EVENT'; event: EventKey };

export type Phase = 'PATH' | 'FIGHT' | 'REWARD' | 'SHOP' | 'REST' | 'EVENT' | 'WON' | 'LOST';

/** What the last decision caused, in order, to show it. */
export type Happening =
  | {
      kind: 'FOE_HIT' | 'HERO_HIT' | 'HERO_BURN' | 'FOE_BURN' | 'HEAL';
      index: number;
      amount: number;
    }
  | { kind: 'FOE_MOVE'; index: number; move: Move }
  | {
      kind: 'EVADE' | 'SLEEP' | 'FALL' | 'RESCUE' | 'SLAIN' | 'RETURN' | 'RAGE' | 'STUNNED';
      index: number;
    }
  | { kind: 'RELIC'; relic: RelicKey }
  | { kind: 'GOLD'; amount: number };

export interface Run {
  setup: Setup;
  phase: Phase;
  /** Floors already cleared. */
  floor: number;
  node: Node | null;
  heroes: Hero[];
  front: number;
  gold: number;
  relics: RelicKey[];
  /** To take after a fight, or to buy. */
  offers: RelicKey[];
  foes: Foe[];
  valor: number;
  /** Absorbs damage until the next turn. */
  block: number;
  /** Hits that will miss this turn. */
  evade: number;
  /** Attacks made in this fight. */
  attacks: number;
  swapped: boolean;
  /** Turns of this fight. */
  fightTurns: number;
  eaglesCame: boolean;
  elites: number;
  turns: number;
  rng: number;
  happened: Happening[];
}

export class IllegalAction extends Error {}
const illegal = (): never => {
  throw new IllegalAction();
};

// --- Chance

function step(state: number): [number, number] {
  const next = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [next, ((t ^ (t >>> 14)) >>> 0) / 2 ** 32];
}
interface Chance {
  rng: number;
}
/** From 0 up to, but not including, 1. */
function roll(chance: Chance): number {
  const [state, value] = step(chance.rng);
  chance.rng = state;
  return value;
}
const pick = <T>(chance: Chance, list: readonly T[]): T =>
  list[Math.floor(roll(chance) * list.length)];
function shuffled<T>(chance: Chance, list: readonly T[]): T[] {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(roll(chance) * left.length), 1)[0]);
}

// --- The tower

/** From 0 to 3. */
export const seasonWeek = (week: number) => ((week % SEASON_WEEKS) + SEASON_WEEKS) % SEASON_WEEKS;
export const seasonOf = (week: number) => Math.floor(week / SEASON_WEEKS);

/** The paths of every floor: the same for everybody during a week. */
export function towerOf(week: number): Node[][] {
  const chance = { rng: Math.imul(week + 1, 0x9e3779b1) | 0 };
  const { common, elite, boss } = WEEKS[seasonWeek(week)];
  const events = shuffled(chance, keysOf(EVENTS));
  const fight = (floor: number): Node => {
    const first = pick(chance, common);
    const pair = floor > 1 && roll(chance) < 0.35;
    return { kind: 'FIGHT', foes: pair ? [first, pick(chance, common)] : [first] };
  };
  const other = (floor: number): Node => {
    const value = roll(chance);
    if (floor >= 3 && value < 0.35) return { kind: 'ELITE', foes: [pick(chance, elite)] };
    if (value < 0.55) return { kind: 'SHOP' };
    if (value < 0.68 && floor >= 3) return { kind: 'REST' };
    const event = events.pop();
    return event ? { kind: 'EVENT', event } : { kind: 'SHOP' };
  };
  return Array.from({ length: FLOORS }, (_, floor): Node[] => {
    if (floor === FLOORS - 1) return [{ kind: 'BOSS', foes: boss }];
    if (floor === FLOORS - 2) return [{ kind: 'REST' }, { kind: 'SHOP' }];
    if (floor === 0) return [fight(0), fight(0)];
    // Always some way to fight for a relic, and one elite halfway for the brave.
    if (floor === 4) return [fight(4), { kind: 'ELITE', foes: [pick(chance, elite)] }];
    return roll(chance) < 0.5
      ? [fight(floor), other(floor)]
      : [fight(floor), other(floor), fight(floor)];
  });
}

/** Three upgrades to choose from after beating the boss of `week`. */
export function boonOffer(week: number, owned: readonly BoonKey[]): BoonKey[] {
  const chance = { rng: Math.imul(week + 7, 0x85ebca6b) | 0 };
  return shuffled(chance, BOONS)
    .filter((boon) => !owned.includes(boon))
    .slice(0, 3);
}

// --- Starting and deciding

const has = (run: Run, key: RelicKey | BoonKey) =>
  (run.relics as string[]).includes(key) || (run.setup.boons as string[]).includes(key);

export function heroStats(character: Character, variant: Variant) {
  const bonus = 1 + VARIANT_STEP * VARIANTS.indexOf(variant);
  const { hp, attack } = HEROES[character];
  return { hp: Math.round(hp * bonus), attack: Math.round(attack * bonus * 10) / 10 };
}

export function newRun(setup: Setup): Run {
  const boons = setup.boons as string[];
  const run: Run = {
    setup,
    phase: 'PATH',
    floor: 0,
    node: null,
    heroes: setup.team.map(({ character, variant }) => {
      const stats = heroStats(character, variant);
      const hp = Math.round(stats.hp * (boons.includes('GALADRIEL_BLESSING') ? 1.15 : 1));
      const attack = stats.attack * (boons.includes('NARSIL_EDGE') ? 1.12 : 1);
      return { character, variant, hp, maxHp: hp, attack, burn: 0, rested: false };
    }),
    front: 0,
    gold: boons.includes('SMAUG_TREASURE') ? 120 : 20,
    relics: [],
    offers: [],
    foes: [],
    valor: 0,
    block: 0,
    evade: 0,
    attacks: 0,
    swapped: false,
    fightTurns: 0,
    eaglesCame: false,
    elites: 0,
    turns: 0,
    rng: setup.seed | 0,
    happened: [],
  };
  if (has(run, 'GANDALF_WISDOM')) gainRelic(run, 'COMMON');
  return run;
}

/** Plays every decision in order. Throws IllegalAction if one was not possible. */
export function replay(setup: Setup, decisions: readonly string[]): Run {
  const run = newRun(setup);
  for (const decision of decisions) decide(run, decision);
  return run;
}

/** Decisions are words with an optional position, like "attack:1". Changes `run`. */
export function decide(run: Run, decision: string): void {
  const [word, position] = decision.split(':');
  const index = position === undefined ? 0 : Number(position);
  if (!Number.isInteger(index) || index < 0) illegal();
  run.happened = [];
  switch (run.phase) {
    case 'PATH':
      return word === 'path' ? enter(run, index) : illegal();
    case 'FIGHT':
      return fightTurn(run, word, index);
    case 'REWARD':
      if (word === 'skip') heal(run, 0.08);
      else if (word === 'take' && run.offers[index]) addRelic(run, run.offers[index]);
      else illegal();
      return leave(run);
    case 'SHOP':
      return shop(run, word, index);
    case 'REST':
      return rest(run, word, index);
    case 'EVENT':
      return word === 'choose' ? answer(run, index) : illegal();
    default:
      illegal();
  }
}

function enter(run: Run, index: number): void {
  const node = towerOf(run.setup.week)[run.floor][index] ?? illegal();
  run.node = node;
  if (node.kind === 'SHOP') {
    run.phase = 'SHOP';
    run.offers = drawRelics(run, 3, () => (roll(run) < 0.35 ? 'RARE' : 'COMMON'));
  } else if ('foes' in node) {
    startFight(run, node.foes, node.kind === 'BOSS');
  } else {
    run.phase = node.kind;
  }
}

function leave(run: Run): void {
  run.offers = [];
  run.node = null;
  run.floor++;
  run.phase = 'PATH';
}

function shop(run: Run, word: string, index: number): void {
  if (word === 'leave') return leave(run);
  if (word === 'potion') {
    pay(run, PRICES.potion);
    return heal(run, 0.3);
  }
  const relic = run.offers[index];
  if (word !== 'buy' || !relic) return illegal();
  pay(run, PRICES[RELICS[relic]]);
  run.offers.splice(index, 1);
  addRelic(run, relic);
}

function rest(run: Run, word: string, index: number): void {
  if (word === 'heal') heal(run, restHealing(run));
  else if (word === 'train') run.heroes.forEach((hero) => (hero.attack += 2));
  else if (word === 'revive') {
    const hero = run.heroes[index];
    if (!hero || hero.hp > 0) return illegal();
    hero.hp = Math.round(hero.maxHp / 2);
    if (run.heroes[run.front].hp === 0) run.front = index;
  } else illegal();
  leave(run);
}
/** The part of the health recovered by resting. */
export const restHealing = (run: Run) =>
  0.35 + (has(run, 'ATHELAS') ? 0.15 : 0) + (has(run, 'ELROND_COUNSEL') ? 0.2 : 0);

export const canAfford = (run: Run, choice: Choice) => run.gold + (choice.gold ?? 0) >= 0;

function answer(run: Run, index: number): void {
  if (run.node?.kind !== 'EVENT') return illegal();
  const choices: readonly Choice[] = EVENTS[run.node.event];
  const choice = choices[index];
  if (!choice || !canAfford(run, choice)) return illegal();
  apply(run, choice);
  if (choice.chance !== undefined) {
    apply(run, (roll(run) < choice.chance ? choice.lucky : choice.unlucky) ?? {});
  }
  leave(run);
}

function apply(run: Run, effects: Effects): void {
  if (effects.gold) addGold(run, Math.max(-run.gold, effects.gold));
  if (effects.attack) for (const hero of run.heroes) hero.attack += effects.attack;
  if (effects.maxHp) {
    for (const hero of run.heroes) {
      hero.maxHp += effects.maxHp;
      if (hero.hp > 0) hero.hp += effects.maxHp;
    }
  }
  if (effects.hurt) {
    const part = effects.hurt;
    // Never deadly.
    run.heroes.forEach((hero, index) => {
      const amount = Math.min(hero.hp - 1, Math.round(hero.maxHp * part));
      if (hero.hp <= 0 || amount <= 0) return;
      hero.hp -= amount;
      run.happened.push({ kind: 'HERO_HIT', index, amount });
    });
  }
  if (effects.heal) heal(run, effects.heal);
  if (effects.relic) gainRelic(run, effects.relic);
}

// --- Belongings

function pay(run: Run, price: number): void {
  if (run.gold < price) illegal();
  run.gold -= price;
}
function addGold(run: Run, amount: number): void {
  run.gold += amount;
  run.happened.push({ kind: 'GOLD', amount });
}
function addRelic(run: Run, relic: RelicKey): void {
  run.relics.push(relic);
  run.happened.push({ kind: 'RELIC', relic });
}
/** Different ones, not owned yet; of the other tier if there are none left. */
function drawRelics(run: Run, count: number, tier: () => Tier): RelicKey[] {
  const left = keysOf(RELICS).filter((relic) => !run.relics.includes(relic));
  const drawn: RelicKey[] = [];
  while (drawn.length < count && left.length > 0) {
    const wanted = tier();
    const matching = left.filter((relic) => RELICS[relic] === wanted);
    const relic = pick(run, matching.length > 0 ? matching : left);
    left.splice(left.indexOf(relic), 1);
    drawn.push(relic);
  }
  return drawn;
}
function gainRelic(run: Run, tier: Tier): void {
  for (const relic of drawRelics(run, 1, () => tier)) addRelic(run, relic);
}
function healHero(run: Run, index: number, amount: number): void {
  const hero = run.heroes[index];
  const healed = Math.min(hero.maxHp - hero.hp, Math.round(amount));
  if (hero.hp <= 0 || healed <= 0) return;
  hero.hp += healed;
  run.happened.push({ kind: 'HEAL', index, amount: healed });
}
/** A part of the full health, for everybody standing. */
function heal(run: Run, part: number): void {
  run.heroes.forEach((hero, index) => healHero(run, index, hero.maxHp * part));
}

// --- Fights

const traitOf = (foe: Foe): Trait | undefined => {
  const data: FoeData = FOES[foe.key];
  return data.trait;
};
const alive = (list: { hp: number }[]) => list.some(({ hp }) => hp > 0);
export const skillCost = (run: Run) => VALOR.skill - (has(run, 'PALANTIR') ? 1 : 0);
const maxValor = (run: Run) => VALOR.max + (has(run, 'VILYA') ? 2 : 0);

function startFight(run: Run, keys: readonly FoeKey[], boss: boolean): void {
  const strength = WEEKS[seasonWeek(run.setup.week)].strength * (1 + FLOOR_STEP * run.floor);
  // Two at once are weaker, or paths with pairs would never be worth it.
  const share = !boss && keys.length > 1 ? 0.68 : 1;
  run.phase = 'FIGHT';
  run.foes = keys.map((key) => {
    const { hp, attack, moves } = FOES[key];
    const scale = boss ? 1 : strength * share;
    const health = Math.round(hp * scale);
    return {
      key,
      hp: health,
      maxHp: health,
      attack: Math.round(attack * scale * 10) / 10,
      block: 0,
      burn: 0,
      weak: has(run, 'GALADRIEL_PHIAL') ? 2 : 0,
      stunned: false,
      raging: false,
      returned: false,
      move: pick(run, moves),
    };
  });
  const extra = (has(run, 'HORN_OF_GONDOR') ? 2 : 0) + (has(run, 'ROHIRRIM_VALOR') ? 1 : 0);
  run.valor = VALOR.start + extra + (has(run, 'VILYA') ? 1 : 0);
  run.attacks = 0;
  run.fightTurns = 0;
  run.swapped = false;
  run.evade = 0;
  run.block = has(run, 'NENYA') ? 3 : 0;
  for (const hero of run.heroes) {
    hero.burn = 0;
    hero.rested = false;
  }
}

/** What a plain blow of the one in front does, before the defences of the foe. */
function power(run: Run): number {
  const hero = run.heroes[run.front];
  const standing = run.heroes.filter(({ hp }) => hp > 0).length;
  let factor = 1;
  if (has(run, 'ANDURIL')) factor += 0.2;
  if (has(run, 'ONE_RING')) factor += 0.4;
  if (has(run, 'KINGS_BANNER')) factor += 0.08 * standing;
  return hero.attack * factor;
}

/** What the announced move of a foe will take from each hit. */
export function threat(run: Run, foe: Foe): number {
  let amount = foe.attack * MOVES[foe.move];
  if (amount === 0) return 0;
  if (foe.weak > 0) amount *= 0.75;
  if (traitOf(foe) === 'RETURNS' && has(run, 'ONE_RING')) amount *= 1.15;
  const armor = (has(run, 'MITHRIL') ? 2 : 0) + (has(run, 'GONDOR_WALL') ? 1.5 : 0);
  return Math.max(1, Math.round(amount - armor));
}

function fightTurn(run: Run, word: string, index: number): void {
  const hero = run.heroes[run.front];
  let guarding = false;
  switch (word) {
    case 'attack': {
      strike(run, targetOf(run, index), blow(run, index), false);
      run.attacks++;
      hero.rested = false;
      if (has(run, 'GALADHRIM_BOW')) {
        const others = run.foes.findIndex((foe, at) => at !== index && foe.hp > 0);
        const next = others >= 0 ? others : index;
        if (run.foes[next].hp > 0) strike(run, next, power(run) * 0.25, false);
      }
      break;
    }
    case 'guard':
      guarding = true;
      gainValor(run, 1);
      break;
    case 'skill':
      if (run.valor < skillCost(run)) return illegal();
      run.valor -= skillCost(run);
      skill(run, targetOf(run, index));
      break;
    case 'swap': {
      const next = run.heroes[index];
      if (!next || next.hp <= 0 || index === run.front) return illegal();
      run.front = index;
      run.block += 5;
      if (has(run, 'LORIEN_CLOAK')) run.evade++;
      if (has(run, 'SHADOWFAX') && !run.swapped) {
        run.swapped = true;
        return;
      }
      break;
    }
    default:
      return illegal();
  }
  if (alive(run.foes)) foesTurn(run, guarding);
  if (!alive(run.heroes)) {
    run.phase = 'LOST';
  } else if (!alive(run.foes)) {
    winFight(run);
  } else {
    endTurn(run);
  }
}

function targetOf(run: Run, index: number): number {
  return run.foes[index]?.hp > 0 ? index : illegal();
}

/** A plain attack on that foe, with everything that strengthens it. */
function blow(run: Run, index: number): number {
  const hero = run.heroes[run.front];
  const foe = run.foes[index];
  const { family } = FOES[foe.key];
  let amount = power(run);
  if (hero.rested) amount *= 3.2;
  if (run.attacks === 0 && has(run, 'GLAMDRING')) amount *= 2;
  if (has(run, 'STING') && (family === 'ORC' || family === 'SPIDER')) amount *= 1.3;
  if (has(run, 'GIMLI_AXE') && foe.hp > foe.maxHp / 2) amount *= 1.25;
  return amount;
}

/** What attacking that foe will take, to show it before deciding. */
export function attackDamage(run: Run, index: number): number {
  return afterDefences(run.foes[index], blow(run, index), false);
}
const afterDefences = (foe: Foe, amount: number, bySkill: boolean) =>
  Math.round(traitOf(foe) === 'NO_MAN' && !bySkill ? amount * 0.75 : amount);

/** Answers the health taken. */
function strike(run: Run, index: number, amount: number, bySkill: boolean): number {
  const foe = run.foes[index];
  const hit = afterDefences(foe, amount, bySkill);
  const absorbed = Math.min(foe.block, hit);
  foe.block -= absorbed;
  const taken = Math.min(foe.hp, hit - absorbed);
  if (has(run, 'NARYA')) foe.burn += 2;
  run.happened.push({ kind: 'FOE_HIT', index, amount: taken });
  hurtFoe(run, index, taken);
  return taken;
}

function hurtFoe(run: Run, index: number, amount: number): void {
  const foe = run.foes[index];
  foe.hp -= amount;
  const trait = traitOf(foe);
  if (foe.hp <= 0) {
    if (trait === 'RETURNS' && !foe.returned) {
      foe.returned = true;
      foe.hp = Math.round(foe.maxHp * 0.3);
      foe.burn = 0;
      run.happened.push({ kind: 'RETURN', index });
      return;
    }
    run.happened.push({ kind: 'SLAIN', index });
    const partner = run.foes.findIndex((other) => other.hp > 0);
    if (trait === 'PACT' && partner >= 0) rage(run, partner);
  } else if (trait && trait !== 'PACT' && foe.hp <= foe.maxHp / 2) {
    rage(run, index);
  }
}
function rage(run: Run, index: number): void {
  const foe = run.foes[index];
  if (foe.raging) return;
  foe.raging = true;
  foe.attack *= 1.2;
  run.happened.push({ kind: 'RAGE', index });
}

const gainValor = (run: Run, amount: number) => {
  run.valor = Math.max(0, Math.min(maxValor(run), run.valor + amount));
};

/** One for each character; the texts are in the web app. */
function skill(run: Run, index: number): void {
  const hero = run.heroes[run.front];
  const foe = run.foes[index];
  const hit = (factor: number) => strike(run, index, power(run) * factor, true);
  switch (hero.character) {
    case 'ECL':
      hit(2.6);
      break;
    case 'XX':
      // From 1.8 unhurt to 3.8 about to fall.
      hit(1.8 + 2 * (1 - hero.hp / hero.maxHp));
      break;
    case 'BRYESTER':
      run.block += Math.round(hero.maxHp * 0.25);
      foe.weak += 2;
      hit(1.2);
      break;
    case 'GHOST':
      run.evade += 9;
      hit(1.6);
      break;
    case 'EMAFAKE': {
      const copied = foe.attack * MOVES[foe.move] * 1.8;
      strike(run, index, Math.max(copied, power(run) * 2), true);
      break;
    }
    case 'LEINIUS':
      run.heroes.forEach((_, at) => healHero(run, at, 9));
      hit(1.3);
      break;
    case 'PACMIN':
      healHero(run, run.front, hit(1.8) * 0.65);
      break;
    case 'GOYO':
      hero.rested = true;
      healHero(run, run.front, hero.maxHp * 0.12);
      run.happened.push({ kind: 'SLEEP', index: run.front });
      break;
  }
}

function foesTurn(run: Run, guarding: boolean): void {
  run.foes.forEach((foe, index) => {
    if (foe.hp <= 0 || !alive(run.heroes)) return;
    foe.block = 0;
    const { move } = foe;
    run.happened.push({ kind: 'FOE_MOVE', index, move });
    const hits = move === 'DOUBLE' ? 2 : MOVES[move] > 0 ? 1 : 0;
    let taken = 0;
    for (let i = 0; i < hits && alive(run.heroes); i++) taken += hurtFront(run, foe, guarding);
    if (guarding && hits > 0 && has(run, 'BOROMIR_SHIELD'))
      strike(run, index, power(run) * 0.6, false);
    if (move === 'RAGE') foe.attack *= 1.15;
    if (move === 'GUARD') foe.block = Math.round(foe.maxHp * 0.12);
    if (move === 'DRAIN' && foe.hp > 0) foe.hp = Math.min(foe.maxHp, foe.hp + taken);
    if (move === 'FEAR') gainValor(run, -1);
    if (move === 'POISON' && taken > 0) burnFront(run, 4);
    if (foe.raging && traitOf(foe) === 'FIRE') burnFront(run, 2);
    if (foe.weak > 0) foe.weak--;
  });
}

function burnFront(run: Run, amount: number): void {
  if (!has(run, 'ATHELAS')) run.heroes[run.front].burn += amount;
}

/** One hit of a foe on the one in front. Answers the health taken. */
function hurtFront(run: Run, foe: Foe, guarding: boolean): number {
  const index = run.front;
  if (run.evade > 0) {
    run.evade--;
    run.happened.push({ kind: 'EVADE', index });
    return 0;
  }
  const hit = Math.round(threat(run, foe) * (guarding ? 0.35 : 1));
  const absorbed = Math.min(run.block, hit);
  run.block -= absorbed;
  const taken = Math.min(run.heroes[index].hp, hit - absorbed);
  run.happened.push({ kind: 'HERO_HIT', index, amount: taken });
  hurtHero(run, index, taken);
  return taken;
}

function hurtHero(run: Run, index: number, amount: number): void {
  const hero = run.heroes[index];
  hero.hp -= amount;
  if (hero.hp > 0) return;
  hero.burn = 0;
  hero.rested = false;
  if (has(run, 'EAGLES') && !run.eaglesCame) {
    run.eaglesCame = true;
    hero.hp = Math.round(hero.maxHp / 2);
    run.happened.push({ kind: 'RESCUE', index });
    return;
  }
  run.happened.push({ kind: 'FALL', index });
  if (alive(run.heroes)) run.front = run.heroes.findIndex(({ hp }) => hp > 0);
}

function endTurn(run: Run): void {
  run.turns++;
  run.foes.forEach((foe, index) => {
    if (foe.hp <= 0 || foe.burn <= 0) return;
    const amount = Math.min(foe.hp, foe.burn--);
    run.happened.push({ kind: 'FOE_BURN', index, amount });
    hurtFoe(run, index, amount);
  });
  run.heroes.forEach((hero, index) => {
    if (hero.hp <= 0 || hero.burn <= 0) return;
    const amount = Math.min(hero.hp, hero.burn--);
    run.happened.push({ kind: 'HERO_BURN', index, amount });
    hurtHero(run, index, amount);
  });
  // The Ring wears its bearer down, but never kills.
  const bearer = run.heroes[run.front];
  if (has(run, 'ONE_RING') && bearer.hp > 1) bearer.hp -= Math.min(2, bearer.hp - 1);
  if (!alive(run.heroes)) {
    run.phase = 'LOST';
    return;
  }
  if (!alive(run.foes)) return winFight(run);
  gainValor(run, 1);
  run.fightTurns++;
  run.evade = 0;
  run.block = has(run, 'NENYA') ? 3 : 0;
  run.swapped = false;
  for (const foe of run.foes) {
    if (run.fightTurns >= PATIENCE) foe.attack *= SHADOW_GROWTH;
    // Never the same twice in a row, unless it knows nothing else.
    const { moves }: { moves: readonly Move[] } = FOES[foe.key];
    const others = moves.filter((move) => move !== foe.move);
    foe.move = pick(run, others.length > 0 ? others : moves);
  }
}

function winFight(run: Run): void {
  run.turns++;
  const kind = run.node?.kind;
  run.foes = [];
  if (kind === 'BOSS') {
    run.floor++;
    run.phase = 'WON';
    return;
  }
  const elite = kind === 'ELITE';
  if (elite) run.elites++;
  const found = (elite ? 45 : 20) + Math.floor(roll(run) * 11);
  addGold(run, has(run, 'SHIRE_PIPE') ? Math.round(found * 1.6) : found);
  const care = (has(run, 'LEMBAS') ? 6 : 0) + (has(run, 'KINGS_HANDS') ? 5 : 0);
  if (care > 0) run.heroes.forEach((_, index) => healHero(run, index, care));
  run.offers = drawRelics(run, has(run, 'BILBO_LUCK') ? 4 : 3, () =>
    elite || roll(run) < 0.15 ? 'RARE' : 'COMMON',
  );
  run.phase = 'REWARD';
}

// --- Result

export const isOver = (run: Run) => run.phase === 'WON' || run.phase === 'LOST';

/** Floors first; then the boss, the elites, and how well and how fast it was done. */
export function scoreOf(run: Run): number {
  const climbed = run.floor * 100 + run.elites * 75;
  if (run.phase !== 'WON') return climbed;
  const health = run.heroes.reduce((sum, { hp }) => sum + hp, 0);
  const full = run.heroes.reduce((sum, { maxHp }) => sum + maxHp, 0);
  return climbed + 1000 + Math.round((500 * health) / full) + Math.max(0, 300 - 2 * run.turns);
}
