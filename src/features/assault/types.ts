import type { Member } from '../../shared/api/types';
import type { Character, Variant } from '../tycoon/types';

/** Shapes of the /assault routes (see the backend README). */
export const TEAM_SIZE = 3;

export interface Version {
  character: Character;
  variant: Variant;
}
export interface Fighter extends Version {
  hp: number;
  attack: number;
  /** The faster of the two in front hits first. */
  speed: number;
}
export interface Rival extends Member {
  /** Today, by the current person. */
  beaten: boolean;
  /** Not in the order they fight. */
  defenders: Version[];
}
export interface BattleSummary {
  id: string;
  attacker: Member;
  defender: Member;
  /** By the attacker. */
  won: boolean;
  createdAt: string;
}
export type Side = 'attacker' | 'defender';
export interface Turn {
  by: Side;
  kind: 'HIT' | 'DODGE' | 'SLEEP' | 'REVENGE';
  damage: number;
  heal: number;
  /** Who is in front afterwards, and their health. */
  attacker: { index: number; hp: number };
  defender: { index: number; hp: number };
}
export interface Battle {
  id: string;
  attackerId: string;
  defenderId: string;
  won: boolean;
  createdAt: string;
  attackers: Fighter[];
  defenders: Fighter[];
  turns: Turn[];
}
export interface AssaultState {
  attacksLeft: number;
  attacksPerDay: number;
  renewsAt: string;
  /** Characters ever obtained, in their best version. */
  roster: Fighter[];
  defense: Character[] | null;
  rivals: Rival[];
  /** This week, the best first. */
  ranking: (Member & { points: number; wins: number; holds: number })[];
  /** Last week's best. */
  champions: Member[];
  battles: BattleSummary[];
}
