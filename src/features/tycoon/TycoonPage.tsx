import { useState } from 'react';
import { Navigate } from 'react-router';
import { ResourceView } from '../../shared/ui/feedback';
import { useUser } from '../auth/session';
import { Backpack } from './Backpack';
import { BoxReveal } from './BoxReveal';
import type { Game } from './clock';
import { Collection } from './Collection';
import { Entrance } from './Entrance';
import { coins, fullName, UPGRADES } from './labels';
import { Lair } from './Lair';
import { Odds } from './Odds';
import type { BagItem, Reward, Unit, UpgradeKey } from './types';
import { Upgrades } from './Upgrades';
import { type Tycoon, useTycoon } from './useTycoon';

/** The admin account only manages; the server refuses it too. */
export function TycoonPage() {
  return useUser().role === 'ADMIN' ? <Navigate to="/" replace /> : <Playing />;
}

function Playing() {
  const tycoon = useTycoon();
  const { resource, message } = tycoon;
  const view = (
    <ResourceView resource={resource}>
      {(game) => <Board game={game} tycoon={tycoon} />}
    </ResourceView>
  );
  return (
    <div className="tycoon">
      {resource.data ? view : <div className="view">{view}</div>}
      <p role="status" className="toast">
        {message?.kind === 'notice' && message.text}
      </p>
      {message?.kind === 'error' && (
        <p role="alert" className="toast">
          {message.text}
        </p>
      )}
    </div>
  );
}

function Board({ game, tycoon }: { game: Game; tycoon: Tycoon }) {
  const { act, notify, pending, tap } = tycoon;
  const [selectedId, setSelectedId] = useState<string>();
  const [reward, setReward] = useState<Reward>();

  async function collect() {
    const answer = await act<{ collected: number }>('collect');
    if (answer) notify(`Cobraste ${coins(answer.collected)} monedas.`);
  }

  async function open(payment: 'free' | 'coins') {
    const answer = await act<{ reward: Reward }>('boxes', { payment });
    if (!answer) return;
    setReward(answer.reward);
    if (answer.reward.kind === 'character') setSelectedId(answer.reward.unitId);
  }

  async function sell(unit: Unit) {
    const answer = await act<{ earned: number }>(`units/${unit.id}/sell`);
    if (!answer) return;
    const name = fullName(unit.character, unit.variant);
    notify(`Vendiste a ${name} por ${coins(answer.earned)} monedas.`);
  }

  async function upgrade(key: UpgradeKey) {
    if (await act(`upgrades/${key}`)) notify(`Mejoraste ${UPGRADES[key].name}.`);
  }

  async function use(item: BagItem) {
    const answer = await act<{ earned?: number }>(`items/${item}/use`);
    if (!answer) return;
    notify(
      answer.earned === undefined
        ? 'Ingresos dobles activados.'
        : `Recibiste ${coins(answer.earned)} monedas.`,
    );
  }

  return (
    <>
      <Entrance
        game={game}
        pending={pending}
        onCollect={() => void collect()}
        onOpen={(payment) => void open(payment)}
        onTap={() => tap(Date.now())}
      />
      <Lair
        game={game}
        pending={pending}
        selectedId={selectedId}
        onSelect={(id) => setSelectedId((old) => (old === id ? undefined : id))}
        onSell={(unit) => void sell(unit)}
      />
      <div className="view">
        <Upgrades game={game} pending={pending} onUpgrade={(key) => void upgrade(key)} />
        <Collection discovered={game.discovered} />
        <div className="two">
          <Backpack bag={game.bag} pending={pending} onUse={(item) => void use(item)} />
          <Odds odds={game.odds} guaranteed={game.guaranteed} paidBoxPrice={game.paidBoxPrice} />
        </div>
      </div>
      {reward && <BoxReveal reward={reward} onClose={() => setReward(undefined)} />}
    </>
  );
}
