import { money } from '../../shared/format';

export function balanceTitle(balance: number): string {
  if (balance === 0) return 'Estás a mano';
  return `${balance > 0 ? 'Te deben' : 'Debes'} ${money(Math.abs(balance))}`;
}
