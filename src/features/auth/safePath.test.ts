import { describe, expect, it } from 'vitest';
import { safeReturnPath } from './safePath';

describe('safeReturnPath', () => {
  it.each(['/', '/admin/invitations', '/admin/email?x=1#y'])('keeps %s', (path) => {
    expect(safeReturnPath(path)).toBe(path);
  });

  it.each([
    null,
    '',
    'https://evil.test/',
    '//evil.test',
    '/\\evil.test',
    '/.//evil.test',
    '/x/..//evil.test',
    '/%2e//evil.test',
    'javascript:alert(1)',
    '/\t/evil.test',
    'members',
    '/login?next=/x',
    '/invite',
  ])('falls back to home for %s', (path) => {
    expect(safeReturnPath(path)).toBe('/');
  });
});
