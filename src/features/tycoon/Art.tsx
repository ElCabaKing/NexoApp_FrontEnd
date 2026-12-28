import type { CSSProperties } from 'react';
import { CRATE, FACES, ITEM_ART } from './drawings';
import { CHARACTERS, fullName } from './labels';
import type { Character, Item, Variant } from './types';

/** `inner` is always one of our own constants, never data. */
const Drawing = ({ viewBox, inner }: { viewBox: string; inner: string }) => (
  <svg viewBox={viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: inner }} />
);

export const Face = ({ character }: { character: Character }) => (
  <Drawing viewBox="0 0 100 100" inner={FACES[character]} />
);
export const ItemArt = ({ item }: { item: Item }) => (
  <Drawing viewBox="0 0 100 100" inner={ITEM_ART[item]} />
);
export const Crate = () => <Drawing viewBox="0 0 120 110" inner={CRATE} />;

export const tint = (variant: Variant) => `tint-${variant.toLowerCase()}`;
export const backdrop = (variant: Variant) => `backdrop-${variant.toLowerCase()}`;
export const characterColor = (character: Character) =>
  ({ '--c': CHARACTERS[character].color }) as CSSProperties;

interface TileProps {
  character: Character;
  variant: Variant;
  /** Only an outline: not obtained yet. */
  hidden?: boolean;
  /** Part of a completed set. */
  shine?: boolean;
  /** Read aloud; decorative without it. */
  label?: string;
}

/** A character over the background of its variant. */
export function Tile({ character, variant, hidden = false, shine = false, label }: TileProps) {
  const accessible = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <span
      className={`tile ${hidden ? 'unknown' : backdrop(variant)} ${shine ? 'shine' : ''}`}
      style={characterColor(character)}
      title={label && fullName(character, variant)}
      {...accessible}
    >
      <span className={hidden ? 'outline' : tint(variant)}>
        <Face character={character} />
      </span>
    </span>
  );
}
