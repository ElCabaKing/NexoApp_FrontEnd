import { describe, expect, it } from 'vitest';
import { money, parseCents } from './format';

describe('money', () => {
  it('is shown in dollars with cents', () => {
    expect(money(1250)).toMatch(/^\$\s?12,50$/);
    expect(money(0)).toMatch(/0,00/);
  });

  it('is read with a comma or a point, without rounding surprises', () => {
    expect(parseCents('12,5')).toBe(1250);
    expect(parseCents(' 1.15 ')).toBe(115);
    expect(parseCents('7')).toBe(700);
    for (const bad of ['', '0', '-3', '1,234', '1.000,50', 'abc', '100000,01']) {
      expect(parseCents(bad)).toBeNull();
    }
  });
});
