import type { CSSProperties } from 'react';
import { FAMILY_ART, FOE_COLORS, RELIC_ART, ROOM_ART } from './drawings';
import { FOES, type FoeKey, type RelicKey } from './engine/content';
import type { Node } from './engine/run';

/** `inner` is always one of our own constants, never data. */
const Drawing = ({ size, inner }: { size: number; inner: string }) => (
  <svg
    viewBox={`0 0 ${size} ${size}`}
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: inner }}
  />
);

export const FoeArt = ({ foe }: { foe: FoeKey }) => (
  <span className="foe-art" style={{ '--f': FOE_COLORS[foe] } as CSSProperties}>
    <Drawing size={100} inner={FAMILY_ART[FOES[foe].family]} />
  </span>
);
export const RelicArt = ({ relic }: { relic: RelicKey }) => (
  <span className="rune">
    <Drawing size={24} inner={RELIC_ART[relic]} />
  </span>
);
export const RoomArt = ({ kind }: { kind: Node['kind'] }) => (
  <span className="rune">
    <Drawing size={24} inner={ROOM_ART[kind]} />
  </span>
);
