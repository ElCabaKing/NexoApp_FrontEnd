/**
 * Everything tunable about La Torre Oscura. The files of this folder are copied
 * unchanged to the web app: raise RULES whenever anything here changes.
 */
export const RULES = 1;

export const TEAM_SIZE = 3;
/** The boss waits on the last one. */
export const FLOORS = 10;
export const SEASON_WEEKS = 4;

export const VARIANTS = ['NORMAL', 'GOLD', 'GEM', 'GALACTIC', 'INFINITE', 'LUCKY'] as const;
export type Variant = (typeof VARIANTS)[number];
/** Each step of the variant adds this to health and attack. */
export const VARIANT_STEP = 0.02;

export const HEROES = {
  ECL: { hp: 72, attack: 14 },
  XX: { hp: 80, attack: 13 },
  BRYESTER: { hp: 96, attack: 10 },
  GHOST: { hp: 61, attack: 14 },
  EMAFAKE: { hp: 80, attack: 12 },
  LEINIUS: { hp: 78, attack: 11 },
  PACMIN: { hp: 80, attack: 11 },
  GOYO: { hp: 90, attack: 12 },
} as const;
export type Character = keyof typeof HEROES;

export const VALOR = { start: 1, max: 5, skill: 3 } as const;

/** A fight cannot last forever: after these turns the foes grow stronger on each one. */
export const PATIENCE = 12;
export const SHADOW_GROWTH = 1.08;

/** Announced one turn before. The numbers multiply the attack of the foe. */
export const MOVES = {
  ATTACK: 1,
  HEAVY: 1.9,
  DOUBLE: 0.6,
  POISON: 0.5,
  DRAIN: 0.7,
  FEAR: 0.5,
  RAGE: 0,
  GUARD: 0,
} as const;
export type Move = keyof typeof MOVES;

export type Family =
  | 'ORC'
  | 'TROLL'
  | 'KRAKEN'
  | 'WOLF'
  | 'WRAITH'
  | 'BEAST'
  | 'ELEPHANT'
  | 'MAN'
  | 'SPIDER'
  | 'DRAGON'
  | 'BALROG'
  | 'WITCH_KING'
  | 'SAURON'
  | 'MORGOTH';

/**
 * NO_MAN: only skills hurt it fully. RETURNS: rises once after falling, and
 * hits harder whoever carries the Ring. PACT: rages when its partner falls.
 * FIRE: burns those in front in its second half.
 */
export type Trait = 'NO_MAN' | 'RETURNS' | 'PACT' | 'FIRE';
export interface FoeData {
  family: Family;
  hp: number;
  attack: number;
  moves: readonly Move[];
  trait?: Trait;
}

export const FOES = {
  // Week 1: Moria
  GOBLIN: { family: 'ORC', hp: 30, attack: 7, moves: ['ATTACK', 'DOUBLE', 'ATTACK'] },
  MORIA_ORC: { family: 'ORC', hp: 46, attack: 9, moves: ['ATTACK', 'HEAVY', 'GUARD'] },
  WARG: { family: 'WOLF', hp: 42, attack: 10, moves: ['ATTACK', 'DOUBLE', 'RAGE'] },
  CAVE_TROLL: { family: 'TROLL', hp: 100, attack: 13, moves: ['ATTACK', 'HEAVY', 'RAGE'] },
  WATCHER: { family: 'KRAKEN', hp: 88, attack: 12, moves: ['DOUBLE', 'POISON', 'DRAIN'] },
  // Week 2: Angmar
  WIGHT: { family: 'WRAITH', hp: 44, attack: 9, moves: ['ATTACK', 'FEAR', 'DRAIN'] },
  MORGUL_ORC: { family: 'ORC', hp: 48, attack: 9, moves: ['ATTACK', 'HEAVY', 'POISON'] },
  WHITE_WOLF: { family: 'WOLF', hp: 40, attack: 11, moves: ['ATTACK', 'DOUBLE', 'DOUBLE'] },
  NAZGUL: { family: 'WRAITH', hp: 92, attack: 13, moves: ['ATTACK', 'FEAR', 'HEAVY'] },
  FELL_BEAST: { family: 'BEAST', hp: 104, attack: 12, moves: ['HEAVY', 'DOUBLE', 'RAGE'] },
  // Week 3: Mordor
  URUK_HAI: { family: 'ORC', hp: 52, attack: 10, moves: ['ATTACK', 'HEAVY', 'GUARD'] },
  HARADRIM: { family: 'MAN', hp: 42, attack: 11, moves: ['ATTACK', 'POISON', 'DOUBLE'] },
  SPIDERLING: { family: 'SPIDER', hp: 36, attack: 9, moves: ['POISON', 'ATTACK', 'DRAIN'] },
  SHELOB: { family: 'SPIDER', hp: 100, attack: 13, moves: ['POISON', 'HEAVY', 'DRAIN'] },
  MUMAK: { family: 'ELEPHANT', hp: 125, attack: 12, moves: ['HEAVY', 'ATTACK', 'GUARD'] },
  // Week 4: Angband
  ANGBAND_ORC: { family: 'ORC', hp: 52, attack: 10, moves: ['ATTACK', 'HEAVY', 'RAGE'] },
  WEREWOLF: { family: 'WOLF', hp: 48, attack: 11, moves: ['ATTACK', 'DRAIN', 'DOUBLE'] },
  DARK_SPIDER: { family: 'SPIDER', hp: 42, attack: 10, moves: ['POISON', 'FEAR', 'ATTACK'] },
  CARCHAROTH: { family: 'WOLF', hp: 104, attack: 14, moves: ['HEAVY', 'DOUBLE', 'RAGE'] },
  GLAURUNG: { family: 'DRAGON', hp: 118, attack: 13, moves: ['POISON', 'HEAVY', 'FEAR'] },
  // Bosses
  BALROG: {
    family: 'BALROG',
    hp: 350,
    attack: 20,
    moves: ['ATTACK', 'HEAVY', 'POISON'],
    trait: 'FIRE',
  },
  WITCH_KING: {
    family: 'WITCH_KING',
    hp: 338,
    attack: 20,
    moves: ['ATTACK', 'FEAR', 'HEAVY', 'DRAIN'],
    trait: 'NO_MAN',
  },
  SAURON: {
    family: 'SAURON',
    hp: 310,
    attack: 19,
    moves: ['ATTACK', 'HEAVY', 'GUARD', 'FEAR'],
    trait: 'RETURNS',
  },
  MORGOTH: {
    family: 'MORGOTH',
    hp: 276,
    attack: 15,
    moves: ['HEAVY', 'ATTACK', 'RAGE', 'GUARD'],
    trait: 'PACT',
  },
  UNGOLIANT: {
    family: 'SPIDER',
    hp: 195,
    attack: 10,
    moves: ['DRAIN', 'POISON', 'ATTACK'],
    trait: 'PACT',
  },
} as const satisfies Record<string, FoeData>;
export type FoeKey = keyof typeof FOES;

/** What lives in the tower each week of the season. */
export const WEEKS: readonly {
  common: readonly FoeKey[];
  elite: readonly FoeKey[];
  boss: readonly FoeKey[];
  /** Multiplies the health and attack of everything but the boss. */
  strength: number;
}[] = [
  {
    common: ['GOBLIN', 'MORIA_ORC', 'WARG'],
    elite: ['CAVE_TROLL', 'WATCHER'],
    boss: ['BALROG'],
    strength: 1.1,
  },
  {
    common: ['WIGHT', 'MORGUL_ORC', 'WHITE_WOLF'],
    elite: ['NAZGUL', 'FELL_BEAST'],
    boss: ['WITCH_KING'],
    strength: 1.17,
  },
  {
    common: ['URUK_HAI', 'HARADRIM', 'SPIDERLING'],
    elite: ['SHELOB', 'MUMAK'],
    boss: ['SAURON'],
    strength: 1.24,
  },
  {
    common: ['ANGBAND_ORC', 'WEREWOLF', 'DARK_SPIDER'],
    elite: ['CARCHAROTH', 'GLAURUNG'],
    boss: ['MORGOTH', 'UNGOLIANT'],
    strength: 1.31,
  },
];
/** Added to the strength of the foes on every floor. */
export const FLOOR_STEP = 0.07;

export type Tier = 'COMMON' | 'RARE';
/** Kept until the end of the run; what each one does is in run.ts. */
export const RELICS = {
  STING: 'COMMON',
  GLAMDRING: 'COMMON',
  LEMBAS: 'COMMON',
  GALADRIEL_PHIAL: 'COMMON',
  HORN_OF_GONDOR: 'COMMON',
  LORIEN_CLOAK: 'COMMON',
  GALADHRIM_BOW: 'COMMON',
  GIMLI_AXE: 'COMMON',
  BOROMIR_SHIELD: 'COMMON',
  ATHELAS: 'COMMON',
  SHIRE_PIPE: 'COMMON',
  NARYA: 'COMMON',
  NENYA: 'COMMON',
  MITHRIL: 'RARE',
  ANDURIL: 'RARE',
  ONE_RING: 'RARE',
  PALANTIR: 'RARE',
  SHADOWFAX: 'RARE',
  KINGS_BANNER: 'RARE',
  VILYA: 'RARE',
} as const satisfies Record<string, Tier>;
export type RelicKey = keyof typeof RELICS;

/** Chosen after beating a weekly boss, for the rest of the season. */
export const BOONS = [
  'GALADRIEL_BLESSING',
  'NARSIL_EDGE',
  'GANDALF_WISDOM',
  'SMAUG_TREASURE',
  'ROHIRRIM_VALOR',
  'GONDOR_WALL',
  'ELROND_COUNSEL',
  'BILBO_LUCK',
  'KINGS_HANDS',
  'EAGLES',
] as const;
export type BoonKey = (typeof BOONS)[number];

export interface Effects {
  gold?: number;
  /** Parts of the full health, for everybody standing. */
  heal?: number;
  hurt?: number;
  attack?: number;
  maxHp?: number;
  relic?: Tier;
}
export interface Choice extends Effects {
  /** With this chance `lucky` happens, or else `unlucky`. */
  chance?: number;
  lucky?: Effects;
  unlucky?: Effects;
}
export const EVENTS = {
  TOM_BOMBADIL: [{ heal: 0.3 }, { maxHp: 8 }],
  GOLLUM: [{ chance: 0.6, lucky: { relic: 'RARE' }, unlucky: { hurt: 0.2 } }, { gold: 25 }],
  ENTS: [{ heal: 0.2 }, { attack: 1, hurt: 0.08 }],
  BARROW: [{ relic: 'COMMON', hurt: 0.15 }, {}],
  GREY_PILGRIM: [{ attack: 2 }, { heal: 0.25 }],
  PRANCING_PONY: [
    { gold: -30, heal: 0.35 },
    { chance: 0.5, lucky: { gold: 60 }, unlucky: { gold: -20 } },
    {},
  ],
} as const satisfies Record<string, readonly Choice[]>;
export type EventKey = keyof typeof EVENTS;

export const PRICES = { COMMON: 60, RARE: 105, potion: 35 } as const;

export const keysOf = <K extends string>(record: Record<K, unknown>) => Object.keys(record) as K[];
