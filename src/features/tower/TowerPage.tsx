import { useState } from 'react';
import { Link } from 'react-router';
import { date } from '../../shared/format';
import { Avatar } from '../../shared/ui/Avatar';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { ResourceView } from '../../shared/ui/feedback';
import { Outcome } from '../../shared/ui/Outcome';
import { TeamDialog } from '../assault/TeamDialog';
import type { Version } from '../assault/types';
import { useUser } from '../auth/session';
import { FoeArt } from './Art';
import { Climb } from './Climb';
import { FLOORS, RULES, TEAM_SIZE, WEEKS } from './engine/content';
import { heroStats, seasonWeek } from './engine/run';
import { BOON_TEXTS, BOSSES, SKILLS } from './labels';
import { type ActiveRun, type Tower, type TowerState, useTower } from './useTower';

const describe = ({ character, variant }: Version) => {
  const { hp, attack } = heroStats(character, variant);
  const { name, text } = SKILLS[character];
  return [`Vida ${hp}, ataque ${attack.toLocaleString('es')}`, `${name}: ${text}`];
};

export function TowerPage() {
  const tower = useTower();
  /** Kept after finishing, until the person leaves the result. */
  const [climbing, setClimbing] = useState<ActiveRun>();
  if (climbing) {
    return (
      <Climb
        key={climbing.id}
        active={climbing}
        tower={tower}
        onLeave={() => {
          tower.clear();
          setClimbing(undefined);
        }}
      />
    );
  }
  return (
    <div className="tower">
      <ResourceView resource={tower.resource}>
        {(state) => <Gate state={state} tower={tower} onClimb={setClimbing} />}
      </ResourceView>
    </div>
  );
}

interface GateProps {
  state: TowerState;
  tower: Tower;
  onClimb: (run: ActiveRun) => void;
}

/** What is seen before going in. */
function Gate({ state, tower, onClimb }: GateProps) {
  const { pending, notice, error } = tower;
  const [choosing, setChoosing] = useState(false);
  const [asking, setAsking] = useState(false);
  const current = seasonWeek(state.week);
  const boss = BOSSES[current];
  const outdated = state.rules !== RULES;
  const ready = state.roster.length >= TEAM_SIZE;

  async function start(team: Version['character'][]) {
    const run = await tower.start(team);
    if (!run) return;
    setChoosing(false);
    onClimb(run);
  }

  return (
    <>
      <div className="lair-of">
        <div className="tx">
          <h1>La Torre Oscura</h1>
          <p>
            Semana {current + 1} de {BOSSES.length}: {boss.place}
          </p>
          <h2>{boss.name}</h2>
          <p>{boss.trait}</p>
          <p>Se va el {date(state.endsAt, { weekday: 'long', day: 'numeric', month: 'long' })}.</p>
          {outdated ? (
            <p role="alert">
              La torre tiene reglas nuevas. Cierra la app y vuelve a abrirla para actualizarla.
            </p>
          ) : !ready ? (
            <>
              <p>
                Necesitas {TEAM_SIZE} personajes distintos para subir y tienes {state.roster.length}
                .
              </p>
              <Link className="btn sun start" to="/tycoon">
                Abrir cajas
              </Link>
            </>
          ) : (
            <div className="row">
              {state.run && (
                <button
                  type="button"
                  className="btn sun"
                  onClick={() => state.run && onClimb(state.run)}
                >
                  Seguir la subida
                </button>
              )}
              <button
                type="button"
                className={`btn ${state.run ? 'ghost' : 'sun'}`}
                onClick={() => (state.run ? setAsking(true) : setChoosing(true))}
              >
                {state.run ? 'Empezar otra' : 'Empezar la subida'}
              </button>
            </div>
          )}
        </div>
        <div className="portrait">
          {WEEKS[current].boss.map((foe) => (
            <FoeArt key={foe} foe={foe} />
          ))}
        </div>
      </div>
      <div className="view">
        {!choosing && <Outcome pending={pending} notice={notice} error={error} />}
        {state.offer && <Offer offer={state.offer} tower={tower} />}
        <Season state={state} current={current} />
        <div className="two">
          <Ranking ranking={state.ranking} />
          <Guide />
        </div>
      </div>
      {asking && (
        <ConfirmDialog
          title="¿Empezar otra subida?"
          message="La que tienes en curso se pierde y no suma puntos."
          confirmLabel="Empezar otra"
          onConfirm={() => {
            setAsking(false);
            setChoosing(true);
          }}
          onCancel={() => setAsking(false)}
        />
      )}
      {choosing && (
        <TeamDialog
          title="Tu compañía"
          confirmLabel="Entrar en la torre"
          roster={state.roster}
          describe={describe}
          pending={pending}
          error={error}
          onConfirm={(team) => void start(team)}
          onClose={() => setChoosing(false)}
        >
          <p className="mute">
            Elige {TEAM_SIZE}. El primero empieza al frente, y puedes cambiarlo en cada turno.
          </p>
        </TeamDialog>
      )}
    </>
  );
}

function Offer({ offer, tower }: { offer: NonNullable<TowerState['offer']>; tower: Tower }) {
  const next = offer.boss === BOSSES.length - 1;
  return (
    <section className="field sun" aria-labelledby="offer">
      <h2 id="offer">Venciste: {BOSSES[offer.boss].name}. Elige tu mejora</h2>
      <p>
        {next
          ? 'La tendrás durante todo el mes que viene.'
          : 'La tendrás el resto del mes. Los próximos jefes son más duros.'}
      </p>
      <ul className="rewards">
        {offer.boons.map((boon) => (
          <li key={boon}>
            <button
              type="button"
              disabled={tower.pending}
              onClick={() => void tower.chooseBoon(offer.week, boon)}
            >
              <b>{BOON_TEXTS[boon].name}</b>
              <small>{BOON_TEXTS[boon].text}</small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Season({ state, current }: { state: TowerState; current: number }) {
  return (
    <section>
      <h2 id="season">Los jefes del mes</h2>
      <p className="mute">
        Cada semana llega uno más duro. Al vencerlo eliges una mejora para el resto del mes.
      </p>
      <ol className="bosses" aria-labelledby="season">
        {BOSSES.map(({ name }, week) => (
          <li key={name} aria-current={week === current ? 'step' : undefined}>
            <span className="pair">
              {WEEKS[week].boss.map((foe) => (
                <FoeArt key={foe} foe={foe} />
              ))}
            </span>
            <b>{name}</b>
            {state.beaten.includes(week) ? (
              <span className="tag ok">Vencido</span>
            ) : (
              <small className="mute">
                {week === current ? 'Esta semana' : `Semana ${week + 1}`}
              </small>
            )}
          </li>
        ))}
      </ol>
      {state.boons.length > 0 && (
        <>
          <h3>Tus mejoras del mes</h3>
          <ul className="list">
            {state.boons.map((boon) => (
              <li key={boon}>
                <div className="g">
                  <b>{BOON_TEXTS[boon].name}</b>
                  <br />
                  <span className="mute">{BOON_TEXTS[boon].text}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Ranking({ ranking }: { ranking: TowerState['ranking'] }) {
  const { id: currentId } = useUser();
  return (
    <section>
      <h2 id="climbers">Ranking de la semana</h2>
      <p className="mute">Cuenta tu mejor subida. Puedes intentarlo las veces que quieras.</p>
      {ranking.length === 0 ? (
        <p>Nadie ha subido todavía esta semana.</p>
      ) : (
        <ol className="list ranking" aria-labelledby="climbers">
          {ranking.map(({ id, displayName, score, floor, won }, index) => (
            <li key={id}>
              <span className="num place">{index + 1}</span>
              <Avatar id={id} name={displayName} />
              <div className="g">
                <b>{displayName}</b> {id === currentId && <span className="tag ok">Tú</span>}
                <div className="mute">
                  {won ? 'Venció al jefe' : `Superó ${floor} de ${FLOORS} pisos`}
                </div>
              </div>
              <span className="num">{score.toLocaleString('es-EC')}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Guide() {
  return (
    <section className="field">
      <h2>Cómo se juega</h2>
      <ul className="guide">
        <li>Subes {FLOORS} pisos y en cada uno eliges el camino. El jefe espera arriba.</li>
        <li>Los enemigos avisan lo que van a hacer. Solo recibe golpes quien está al frente.</li>
        <li>Cubrirte reduce el daño un 65 % y te da más valor, que gastas en habilidades.</li>
        <li>Después de cada combate eliges una reliquia que dura toda la subida.</li>
        <li>Si un combate se alarga más de 12 turnos, los enemigos se hacen más fuertes.</li>
        <li>La torre es la misma para todos durante la semana.</li>
      </ul>
    </section>
  );
}
