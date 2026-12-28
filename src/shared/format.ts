export const money = (cents: number) =>
  (cents / 100).toLocaleString('es-EC', { style: 'currency', currency: 'USD' });

/** The largest amount the server takes. */
const MAX_CENTS = 100_000_00;

/** Whole cents from what a person types, or null. Thousands separators are not guessed. */
export function parseCents(text: string): number | null {
  const match = /^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return cents > 0 && cents <= MAX_CENTS ? cents : null;
}

export const date = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es', options).format(new Date(iso));

/** "Ana, Bo y Cy" */
export const listOf = (names: string[]) =>
  new Intl.ListFormat('es', { type: 'conjunction' }).format(names);

export const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;
