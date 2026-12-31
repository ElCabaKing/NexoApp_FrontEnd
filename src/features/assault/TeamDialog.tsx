import { type ReactNode, useState } from 'react';
import { Dialog } from '../../shared/ui/Dialog';
import { ErrorText, WakingNotice } from '../../shared/ui/feedback';
import { Tile } from '../tycoon/Art';
import { fullName } from '../tycoon/labels';
import type { Character } from '../tycoon/types';
import { TEAM_SIZE, type Version } from './types';

interface Props<V extends Version> {
  title: string;
  confirmLabel: string;
  roster: V[];
  /** Lines under the name of each character. */
  describe: (version: V) => string[];
  /** Shown before choosing. */
  children: ReactNode;
  pending: boolean;
  error?: string;
  onConfirm: (team: Character[]) => void;
  onClose: () => void;
}

/** Tapping adds a character at the end of the team, or takes it out. */
export function TeamDialog<V extends Version>(props: Props<V>) {
  const { title, confirmLabel, roster, describe, children, pending } = props;
  const { error, onConfirm, onClose } = props;
  const [team, setTeam] = useState<Character[]>([]);
  const full = team.length === TEAM_SIZE;
  return (
    <Dialog title={title} onClose={onClose}>
      {children}
      <ul className="pick">
        {roster.map((version) => {
          const { character, variant } = version;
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
                  {describe(version).map((line) => (
                    <small key={line}>{line}</small>
                  ))}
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
