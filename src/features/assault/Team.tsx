import { Tile } from '../tycoon/Art';
import { fullName } from '../tycoon/labels';
import type { Version } from './types';

/** Three characters in a row; `down` counts those already fallen. */
export function Team({ fighters, down = 0 }: { fighters: Version[]; down?: number }) {
  return (
    <span className="team">
      {fighters.map(({ character, variant }, index) => (
        <span key={character} className={index < down ? 'down' : undefined}>
          <Tile character={character} variant={variant} label={fullName(character, variant)} />
        </span>
      ))}
    </span>
  );
}
