import { Goyo } from '../../shared/ui/Goyo';
import { Crate, tint } from './Art';
import { autoSellLabel } from './AutoSell';
import { accruedAt, type Game, isDoubled, serverTime, timeLeft, useNow } from './clock';
import { coins, income, VARIANT_LIST } from './labels';

/** Drawn behind GOYO, whose own drawing never changes. */
const Cape = () => (
  <svg viewBox="0 0 320 300" aria-hidden="true">
    <path d="M104 180Q40 214 18 300h284q-22-86-86-120z" fill="#c4326a" />
    <path
      d="M104 180Q40 214 18 300h30q12-76 62-112zm112 0q64 34 86 120h-30q-12-76-62-112z"
      fill="#8f1f4b"
    />
  </svg>
);

interface Props {
  game: Game;
  pending: boolean;
  onCollect: () => void;
  onOpen: (payment: 'free' | 'coins') => void;
  onOpenBatch: (count: number) => void;
  onAutoSell: () => void;
  onTap: () => void;
}

/** The balance, the income waiting and the next box. */
export function Entrance(props: Props) {
  const { game, pending, onCollect } = props;
  const time = serverTime(game, useNow());
  const doubled = isDoubled(game, time);
  const legend = game.badges.earned.some(({ key }) => key === 'LEGEND');
  const storageHours = game.upgrades.find(({ key }) => key === 'storage')?.value;
  const bestGoyo = game.units
    .filter(({ character }) => character === 'GOYO')
    .map(({ variant }) => variant)
    .sort((a, b) => VARIANT_LIST.indexOf(b) - VARIANT_LIST.indexOf(a))
    .at(0);

  return (
    <header className={`sky ${legend ? 'night' : ''}`}>
      <div className="panels">
        <h1>Nexo Tycoon</h1>
        <section className="panel" aria-label="Monedas">
          <p>Monedas</p>
          <div className="num big">{coins(game.coins)}</div>
          <p>
            <b>{income(game.incomePerSecond * (doubled ? 2 : 1))}</b> por segundo{' '}
            {doubled && (
              <span className="tag ok">
                x2, quedan {timeLeft(Date.parse(game.doubleUntil!) - time)}
              </span>
            )}
          </p>
          <button type="button" className="btn sun" disabled={pending} onClick={onCollect}>
            Cobrar <span className="num">{coins(accruedAt(game, time))}</span>
          </button>
          <small className="mute">Acumula hasta {storageHours} horas aunque cierres la app.</small>
        </section>
        <NextBox {...props} time={time} />
      </div>
      <div className="roof">
        {legend ? (
          <div className="caped">
            <Cape />
            <Goyo className={tint('GOLD')} />
          </div>
        ) : (
          <Goyo crown={Boolean(bestGoyo)} className={bestGoyo ? tint(bestGoyo) : 'shadow'} />
        )}
      </div>
    </header>
  );
}

function NextBox({
  game,
  time,
  pending,
  onOpen,
  onOpenBatch,
  onAutoSell,
  onTap,
}: Props & { time: number }) {
  const wait = Date.parse(game.freeBoxAt) - time;
  const ready = wait <= 0;
  const full = game.slots.used >= game.slots.total;
  const perTap = [
    !ready && `−${game.tap.skipMs / 60_000} min`,
    game.tap.coins > 0 && `+${income(game.tap.coins * (isDoubled(game, time) ? 2 : 1))} monedas`,
  ].filter(Boolean);
  return (
    <section className="panel crate" aria-label="Cajas">
      <Crate />
      <div>
        <h2>{ready ? 'Tu caja gratis está lista' : 'Próxima caja gratis'}</h2>
        {!ready && <div className="num wait">{timeLeft(wait)}</div>}
        {game.guaranteed && <span className="tag no">Personaje seguro</span>}
      </div>
      {ready ? (
        <button
          type="button"
          className="btn"
          disabled={pending || full}
          onClick={() => onOpen('free')}
        >
          Abrir gratis
        </button>
      ) : (
        <button
          type="button"
          className="btn"
          disabled={pending || full || game.coins < game.paidBoxPrice}
          onClick={() => onOpen('coins')}
        >
          Abrir por {coins(game.paidBoxPrice)}
        </button>
      )}
      {game.boxBatches.map((count) => (
        <button
          key={count}
          type="button"
          className="btn"
          disabled={pending || full || game.coins < count * game.paidBoxPrice}
          onClick={() => onOpenBatch(count)}
        >
          Abrir {count} por {coins(count * game.paidBoxPrice)}
        </button>
      ))}
      {perTap.length > 0 && (
        <button type="button" className="btn sun tap" onClick={onTap}>
          Acelerar <small>{perTap.join(', ')}</small>
        </button>
      )}
      <button type="button" className="btn ghost" onClick={onAutoSell}>
        Venta automática: {autoSellLabel(game.autoSell)}
      </button>
      {full && <b>No tienes casillas libres. Vende un personaje o amplía la guarida.</b>}
    </section>
  );
}
