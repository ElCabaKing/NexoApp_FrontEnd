import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeApi, signedOut } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';
import { TERMS } from './terms';

describe('terms page', () => {
  it('can be read without a session', async () => {
    const { router } = renderApp(fakeApi(signedOut).client, '/terms');
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Términos');
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(TERMS.length);
    expect(screen.getByText('Versión del 28 de diciembre de 2026')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/terms');
  });
});
