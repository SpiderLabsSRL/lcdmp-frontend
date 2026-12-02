import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const playAlertSound = vi.fn();
vi.mock('@/utils/alertSound', async () => {
  const actual = await vi.importActual<typeof import('@/utils/alertSound')>('@/utils/alertSound');
  return { ...actual, playAlertSound: () => playAlertSound() };
});

import { AlertMuteToggle } from '../AlertMuteToggle';
import { isAlertMuted, setAlertMuted } from '@/utils/alertSound';

describe('AlertMuteToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('arranca con sonido y lo silencia al tocarlo', async () => {
    const user = userEvent.setup();
    render(<AlertMuteToggle />);

    expect(screen.getByRole('button', { name: 'Silenciar los avisos' })).toHaveTextContent('Avisos con sonido');

    await user.click(screen.getByRole('button'));

    expect(isAlertMuted()).toBe(true);
    expect(screen.getByRole('button', { name: 'Activar sonido de los avisos' })).toHaveTextContent('Avisos silenciados');
    expect(playAlertSound).not.toHaveBeenCalled();
  });

  it('refleja el silencio ya guardado en el dispositivo', () => {
    setAlertMuted(true);
    render(<AlertMuteToggle />);

    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('al reactivar el sonido lo prueba una vez', async () => {
    const user = userEvent.setup();
    setAlertMuted(true);
    render(<AlertMuteToggle />);

    await user.click(screen.getByRole('button'));

    expect(isAlertMuted()).toBe(false);
    expect(playAlertSound).toHaveBeenCalledTimes(1);
  });
});
