import { useState } from 'react';
import { Dialog } from '../../shared/ui/Dialog';
import { ErrorText, WakingNotice } from '../../shared/ui/feedback';
import { Tile } from '../tycoon/Art';
import { fullName } from '../tycoon/labels';
import type { Character } from '../tycoon/types';
import { ABILITIES } from './labels';
import { Team } from './Team';
import { type Fighter, type Rival, TEAM_SIZE } from './types';

interface Props {
  title: string;
  confirmLabel: string;
  roster: Fighter[];
  /** Who will be attacked; none when choosing the defence. */
  rival?: Rival;
  pending: boolean;
  error?: string;
  onConfirm: (team: Character[]) => void;
  onClose: () => void;
}

/** Tapping adds a character at the end of the team, or takes it out. */
export function TeamDialog(props: Props) {
  const { title, confirmLabel, roster, rival, pending, error, onConfirm, onClose } = props;
  const [team, setTeam] = useState<Character[]>([]);
  const full = team.length === TEAM_SIZE;
  return (
    <Dialog title={title} onClose={onClose}>
      {rival && (
        <div className="scouted">
          <Team fighters={rival.defenders} />
          <p>Estos defienden, pero no sabes en qué orden.</p>
        </div>
      )}
      <p className="mute">
        Elige {TEAM_SIZE} en el orden en que van a pelear. Cuando uno cae, entra el siguiente.
      </p>
      <ul className="pick">
        {roster.map(({ character, variant, hp, attack, speed }) => {
          const place = team.indexOf(character) + 1;
          return (
            <li key={character}>
              <button
                type="button"
                aria-pressed={place > 0}
                disabled={pending || (full && place === 0)}
                onClick={() =>
                  setTeam((old) =>
                    place > 0 ? old.filter((one) => one !== character) : [...old, character],
                  )
                }
              >
                <span className="icon">
                  <Tile character={character} variant={variant} />
                </span>
                <span>
                  <b>{fullName(character, variant)}</b>
                  <small>
                    Vida {hp}, ataque {attack}, velocidad {speed}
                  </small>
                  <small>{ABILITIES[character]}</small>
                </span>
                {place > 0 && <span className="num order">{place}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="save">
        <ErrorText>{error}</ErrorText>
        <WakingNotice pending={pending} />
        <button
          type="button"
          className="btn"
          disabled={!full || pending}
          onClick={() => onConfirm(team)}
        >
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
