import type {
  BadgeLevel,
  Character,
  EarnedBadge,
  Item,
  Rarity,
  UpgradeKey,
  Variant,
} from './types';

export const CHARACTERS: Record<Character, { rarity: Rarity; color: string }> = {
  ECL: { rarity: 'COMMON', color: '#a9b8ff' },
  XX: { rarity: 'COMMON', color: '#ffc9a3' },
  BRYESTER: { rarity: 'RARE', color: '#9fe0ee' },
  GHOST: { rarity: 'RARE', color: '#b9a2e8' },
  EMAFAKE: { rarity: 'EPIC', color: '#ffb8d4' },
  LEINIUS: { rarity: 'EPIC', color: '#ffdf8a' },
  PACMIN: { rarity: 'EPIC', color: '#8fb0ff' },
  GOYO: { rarity: 'UNIQUE', color: '#ffb8d4' },
};
export const CHARACTER_LIST = Object.keys(CHARACTERS) as Character[];

export const RARITIES: Record<Rarity, string> = {
  COMMON: 'Común',
  RARE: 'Raro',
  EPIC: 'Épico',
  UNIQUE: 'Único',
};

/** From the most common to the rarest. */
export const VARIANTS: Record<Variant, string> = {
  NORMAL: 'Normal',
  GOLD: 'Dorado',
  GEM: 'Gema',
  GALACTIC: 'Galáctico',
  INFINITE: 'Infinito',
  LUCKY: 'Afortunado',
};
export const VARIANT_LIST = Object.keys(VARIANTS) as Variant[];

export const ITEMS: Record<Item, { name: string; text: string }> = {
  DOUBLE: { name: 'Doble ingreso', text: 'Duplica tus ingresos durante 15 minutos.' },
  HOURS: { name: '2 horas al instante', text: 'Recibes lo que tu guarida genera en 2 horas.' },
  LUCKY_BOX: {
    name: 'Caja con suerte',
    text: 'Tu próxima caja trae un personaje seguro, sin ítems.',
  },
};

const decimal = (value: number) => String(value).replace('.', ',');

export const UPGRADES: Record<UpgradeKey, { name: string; text: (value: number) => string }> = {
  slots: { name: 'Casillas', text: (value) => `${value} casillas` },
  luck: { name: 'Suerte', text: (value) => `+${value} % de peso en raros y variantes` },
  income: { name: 'Ingresos', text: (value) => `+${value} % de ingresos` },
  storage: { name: 'Almacén', text: (value) => `Acumula ${value} horas` },
  freeBox: { name: 'Caja rápida', text: (value) => `Caja gratis cada ${decimal(value)} h` },
};

export const fullName = (character: Character, variant: Variant) =>
  variant === 'NORMAL' ? character : `${character} ${VARIANTS[variant]}`;

export const VERSIONS = CHARACTER_LIST.length * VARIANT_LIST.length;

export const badgeName = ({ key, level }: EarnedBadge) => {
  if (key === 'LEGEND') return 'Leyenda de Nexo';
  return `${level === 'MASTER' ? 'Maestro' : 'Marco'} de ${key}`;
};

/** What a new character has just earned. */
export function unlockedText(character: Character, level: BadgeLevel): string {
  if (level === 'LEGEND') return '¡Completaste la colección! Ya eres Leyenda de Nexo.';
  return level === 'MASTER'
    ? `¡Ya eres Maestro de ${character}!`
    : `¡Desbloqueaste el marco de ${character}!`;
}

export const coins = (value: number) => Math.floor(value).toLocaleString('es-EC');

/** Income keeps one decimal while small, or the first upgrades would seem useless. */
export const income = (value: number) =>
  value < 100 ? decimal(Math.round(value * 10) / 10) : coins(value);

export const percent = (chance: number) => {
  const value = chance * 100;
  return `${decimal(Number(value.toFixed(value < 1 ? 2 : 1)))} %`;
};
