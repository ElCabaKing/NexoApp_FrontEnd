import { useState } from 'react';
import { Link } from 'react-router';
import type { Member } from '../../shared/api/types';
import { date, listOf } from '../../shared/format';
import { Avatar, PersonTitle } from '../../shared/ui/Avatar';
import { ResourceView } from '../../shared/ui/feedback';
import { Outcome } from '../../shared/ui/Outcome';
import { useUser } from '../auth/session';
import type { Character } from '../tycoon/types';
import { BattleDialog } from './BattleDialog';
import { ABILITIES } from './labels';
import { Team } from './Team';
import { TeamDialog } from './TeamDialog';
import {
  type AssaultState,
  type Battle,
  type BattleSummary,
  type Fighter,
  type Rival,
  type Side,
  TEAM_SIZE,
} from './types';
import { useAssault } from './useAssault';

type Open =
  | { kind: 'defense' }
  /** The id is made once, so that trying again does not attack twice. */
  | { kind: 'attack'; id: string; rival: Rival }
  | { kind: 'battle'; battle: Battle; names: Record<Side, string> };

const describe = ({ character, hp, attack, speed }: Fighter) => [
  `Vida ${hp}, ataque ${attack}, velocidad ${speed}`,
  ABILITIES[character],
];
const ORDER = (
  <p className="mute">
    Elige {TEAM_SIZE} en el orden en que van a pelear. Cuando uno cae, entra el siguiente.
  </p>
);

export function AssaultPage() {
  const user = useUser();
  const assault = useAssault();
  const { pending, notice, error } = assault;
  const [open, setOpen] = useState<Open>();
  const close = () => setOpen(undefined);
  const show = (next: Open) => {
    assault.clear();
    setOpen(next);
  };

  async function defend(team: Character[]) {
    if (await assault.defend(team)) close();
  }

  async function attack(id: string, rival: Rival, team: Character[]) {
    const battle = await assault.attack(id, rival.id, team);
    if (!battle) return;
    const names = { attacker: user.displayName, defender: rival.displayName };
    show({ kind: 'battle', battle, names });
  }

  async function replay({ id, attacker, defender }: BattleSummary) {
    const battle = await assault.replay(id);
    if (!battle) return;
    const names = { attacker: attacker.displayName, defender: defender.displayName };
    show({ kind: 'battle', battle, names });
  }

  const roster = assault.resource.data?.roster ?? [];
  return (
    <div className="view assault">
      <div>
        <h1>Asalto a la guarida</h1>
        <p className="mute">
          Tu equipo contra el de tus amigos. No hay azar: gana quien elige mejor a los suyos y su
          orden.
        </p>
      </div>
      {!open && <Outcome pending={pending} notice={notice} error={error} />}
      <ResourceView resource={assault.resource}>
        {(state) => (
          <>
            <Defense state={state} onChoose={() => show({ kind: 'defense' })} />
            <Rivals
              state={state}
              onAttack={(rival) => show({ kind: 'attack', id: crypto.randomUUID(), rival })}
            />
            <div className="two">
              <Ranking state={state} currentId={user.id} />
              <Battles
                battles={state.battles}
                currentId={user.id}
                pending={pending}
                onReplay={(battle) => void replay(battle)}
              />
            </div>
          </>
        )}
      </ResourceView>
      {open?.kind === 'defense' && (
        <TeamDialog
          title="Tu defensa"
          confirmLabel="Guardar defensa"
          roster={roster}
          describe={describe}
          pending={pending}
          error={error}
          onConfirm={(team) => void defend(team)}
          onClose={close}
        >
          {ORDER}
        </TeamDialog>
      )}
      {open?.kind === 'attack' && (
        <TeamDialog
          title={`Atacar a ${open.rival.displayName}`}
          confirmLabel="Atacar"
          roster={roster}
          describe={describe}
          pending={pending}
          error={error}
          onConfirm={(team) => void attack(open.id, open.rival, team)}
          onClose={close}
        >
          <div className="scouted">
            <Team fighters={open.rival.defenders} />
            <p>Estos defienden, pero no sabes en qué orden.</p>
          </div>
          {ORDER}
        </TeamDialog>
      )}
      {open?.kind === 'battle' && (
        <BattleDialog battle={open.battle} names={open.names} onClose={close} />
      )}
    </div>
  );
}

function Defense({ state, onChoose }: { state: AssaultState; onChoose: () => void }) {
  const { roster, defense } = state;
  if (roster.length < TEAM_SIZE) {
    return (
      <section className="field sun">
        <h2>Tu defensa</h2>
        <p>
          Necesitas {TEAM_SIZE} personajes distintos para jugar y tienes {roster.length}. Los que ya
          vendiste también cuentan.
        </p>
        <Link className="btn dark start" to="/tycoon">
          Abrir cajas
        </Link>
      </section>
    );
  }
  const fighters = (defense ?? []).flatMap(
    (character) => roster.find((one) => one.character === character) ?? [],
  );
  return (
    <section className="field">
      <h2>Tu defensa</h2>
      {defense ? (
        <Team fighters={fighters} />
      ) : (
        <p>Elige quién cuida tu guarida. Sin defensa no puedes atacar ni te pueden atacar.</p>
      )}
      {defense && (
        <p className="mute">
          Tus rivales ven quiénes son, pero no su orden. Cámbialo cuando quieras.
        </p>
      )}
      <button type="button" className={`btn start ${defense ? 'ghost' : ''}`} onClick={onChoose}>
        {defense ? 'Cambiar defensa' : 'Elegir defensa'}
      </button>
    </section>
  );
}

interface RivalsProps {
  state: AssaultState;
  onAttack: (rival: Rival) => void;
}

function Rivals({ state, onAttack }: RivalsProps) {
  const { attacksLeft, attacksPerDay, defense, renewsAt, rivals } = state;
  return (
    <section>
      <h2 id="rivals">Rivales</h2>
      <p className="mute">
        Te quedan {attacksLeft} de {attacksPerDay} ataques. Se renuevan a las{' '}
        {date(renewsAt, { hour: '2-digit', minute: '2-digit' })}. A cada rival le puedes ganar una
        vez al día.
      </p>
      {rivals.length === 0 ? (
        <p>Nadie más tiene defensa todavía. Avisa a tus amigos.</p>
      ) : (
        <ul className="list" aria-labelledby="rivals">
          {rivals.map((rival) => (
            <li key={rival.id}>
              <Avatar id={rival.id} name={rival.displayName} />
              <div className="g">
                <b>{rival.displayName}</b>
                <PersonTitle id={rival.id} />
              </div>
              <Team fighters={rival.defenders} />
              {rival.beaten ? (
                <span className="tag ok">Vencido hoy</span>
              ) : (
                <button
                  type="button"
                  className="btn"
                  aria-label={`Atacar a ${rival.displayName}`}
                  disabled={!defense || attacksLeft === 0}
                  onClick={() => onAttack(rival)}
                >
                  Atacar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const isIn = (people: Member[], id: string) => people.some((person) => person.id === id);

function Ranking({ state, currentId }: { state: AssaultState; currentId: string }) {
  const { champions, ranking } = state;
  return (
    <section>
      <h2 id="week">Ranking de la semana</h2>
      <p className="mute">
        3 puntos por ganar un ataque y 1 si tu defensa aguanta. Empieza de nuevo cada lunes.
      </p>
      {champions.length > 0 && (
        <p>
          La semana pasada ganó <b>{listOf(champions.map(({ displayName }) => displayName))}</b>.
        </p>
      )}
      {ranking.length === 0 ? (
        <p>Nadie ha peleado esta semana.</p>
      ) : (
        <ol className="list ranking" aria-labelledby="week">
          {ranking.map(({ id, displayName, points, wins, holds }, index) => (
            <li key={id}>
              <span className="num place">{index + 1}</span>
              <Avatar id={id} name={displayName} />
              <div className="g">
                <b>{displayName}</b> {id === currentId && <span className="tag ok">Tú</span>}{' '}
                {isIn(champions, id) && <span className="tag wait">Campeón</span>}
                <div className="mute">
                  Ataques ganados: {wins}. Defensas: {holds}.
                </div>
              </div>
              <span className="num">{points}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

interface BattlesProps {
  battles: BattleSummary[];
  currentId: string;
  pending: boolean;
  onReplay: (battle: BattleSummary) => void;
}

function Battles({ battles, currentId, pending, onReplay }: BattlesProps) {
  return (
    <section>
      <h2 id="fights">Tus combates</h2>
      {battles.length === 0 ? (
        <p className="mute">Aquí verás tus ataques y los que recibas.</p>
      ) : (
        <ul className="list" aria-labelledby="fights">
          {battles.map((battle) => {
            const { id, attacker, defender, won, createdAt } = battle;
            const attacked = attacker.id === currentId;
            return (
              <li key={id}>
                <div className="g">
                  <b>
                    {attacked
                      ? `Atacaste a ${defender.displayName}`
                      : `${attacker.displayName} te atacó`}
                  </b>
                  <br />
                  <small className="mute">
                    {date(createdAt, {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </small>
                </div>
                <span className={`tag ${won === attacked ? 'ok' : 'no'}`}>
                  {won === attacked ? 'Ganaste' : 'Perdiste'}
                </span>
                <button
                  type="button"
                  className="btn ghost"
                  aria-label={`Ver el combate de ${attacker.displayName} contra ${defender.displayName}`}
                  disabled={pending}
                  onClick={() => onReplay(battle)}
                >
                  Ver
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
