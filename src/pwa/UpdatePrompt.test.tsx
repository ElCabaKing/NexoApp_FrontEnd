import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UpdatePrompt, type Register } from './UpdatePrompt';

function setup() {
  let callbacks!: Parameters<Register>[0];
  const update = vi.fn(() => Promise.resolve());
  const reload = vi.fn();
  const register: Register = (options) => {
    callbacks = options;
    return update;
  };
  render(<UpdatePrompt register={register} reload={reload} />);
  return { callbacks, update, reload, user: userEvent.setup() };
}
const button = () => screen.getByRole('button', { name: 'Actualizar' });

describe('UpdatePrompt', () => {
  it('waits for the person before updating', async () => {
    const { callbacks, update, reload, user } = setup();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    act(() => callbacks.onNeedRefresh());
    expect(update).not.toHaveBeenCalled();
    await user.click(button());
    expect(update).toHaveBeenCalled();
    act(() => callbacks.onNeedReload());
    expect(reload).toHaveBeenCalled();
  });

  it('does not reload a tab because another tab updated', async () => {
    const { callbacks, update, reload, user } = setup();
    act(() => callbacks.onNeedRefresh());
    act(() => callbacks.onNeedReload());
    expect(reload).not.toHaveBeenCalled();
    await user.click(button());
    expect(reload).toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});
