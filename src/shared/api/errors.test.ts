import { describe, expect, it } from 'vitest';
import { ApiError } from './client';
import { describeError } from './errors';

describe('describeError', () => {
  it('asks to wait when another tab holds the session', () => {
    expect(describeError(new ApiError(409, 'REFRESH_CONFLICT'))).toContain('unos segundos');
  });

  it('never repeats the server message', () => {
    expect(describeError(new ApiError(418, undefined, ['teapot']))).not.toContain('teapot');
  });
});
