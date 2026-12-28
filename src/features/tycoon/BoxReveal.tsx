import { useEffect, useId, useRef } from 'react';
import { Goyo } from '../../shared/ui/Goyo';
import { backdrop, Face, ItemArt, tint } from './Art';
import {
  CHARACTERS,
  coins,
  fullName,
  income,
  ITEMS,
  RARITIES,
  unlockedText,
  VARIANTS,
} from './labels';
import type { Reward } from './types';

/** What came out of a box; mounted only while it is shown. */
export function BoxReveal({ reward, onClose }: { reward: Reward; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const { background, tag, picture, title, text, close } = describe(reward);
  return (
    <dialog
      ref={ref}
      className={`reveal ${background}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <p className="tag">{tag}</p>
      <div className="hop">{picture}</div>
      <div className="plate">
        <h2 id={titleId}>{title}</h2>
        <p>{text}</p>
        {reward.kind === 'character' && reward.unlocked && (
          <b>{unlockedText(reward.key, reward.unlocked)}</b>
        )}
      </div>
      <button type="button" className="btn" onClick={onClose}>
        {close}
      </button>
    </dialog>
  );
}

function describe(reward: Reward) {
  if (reward.kind === 'item') {
    const { name, text } = ITEMS[reward.key];
    return {
      background: 'rarity-common',
      tag: 'Ítem',
      picture: <ItemArt item={reward.key} />,
      title: name,
      text,
      close: reward.key === 'LUCKY_BOX' ? 'Seguir' : 'Guardar en la mochila',
    };
  }
  const { key, variant, isNew, sold } = reward;
  const { rarity } = CHARACTERS[key];
  const special = variant !== 'NORMAL';
  return {
    background: special ? backdrop(variant) : `rarity-${rarity.toLowerCase()}`,
    tag: RARITIES[rarity] + (special ? `, variante ${VARIANTS[variant]}` : ''),
    picture: (
      <div className={tint(variant)}>{key === 'GOYO' ? <Goyo /> : <Face character={key} />}</div>
    ),
    title: fullName(key, variant),
    text:
      sold === null
        ? `${isNew ? 'Nuevo en tu colección. ' : ''}Genera ${income(reward.income)} por segundo.`
        : `Venta automática: se vendió por ${coins(sold)} monedas.`,
    close: 'Seguir',
  };
}
