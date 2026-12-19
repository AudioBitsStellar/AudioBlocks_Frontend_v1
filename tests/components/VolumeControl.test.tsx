import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VolumeControl } from '@/components/player/VolumeControl';

describe('VolumeControl (#1040)', () => {
  const onVolumeChange = vi.fn();
  const onToggleMute = vi.fn();
  const renderControl = (volume: number, isMuted = false) =>
    render(
      <VolumeControl
        isMuted={isMuted}
        volume={volume}
        onToggleMute={onToggleMute}
        onVolumeChange={onVolumeChange}
      />
    );

  beforeEach(() => vi.clearAllMocks());

  it('exposes the current volume', () => {
    renderControl(0.456);
    const slider = screen.getByRole('slider', { name: 'Volume' });
    expect(slider).toHaveAttribute('aria-valuenow', '0.456');
    expect(slider).toHaveAttribute('aria-valuetext', '46%');
    expect(screen.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows zero while muted, whatever the stored volume', () => {
    renderControl(0.8, true);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '0%');
    expect(screen.getByRole('button', { name: 'Unmute' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers unmute when the volume is zero', () => {
    renderControl(0);
    expect(screen.getByRole('button', { name: 'Unmute' })).toBeInTheDocument();
  });

  it('toggles mute by click and keyboard', async () => {
    const user = userEvent.setup();
    renderControl(0.5);
    await user.click(screen.getByRole('button', { name: 'Mute' }));
    await user.keyboard('{Enter}');
    expect(onToggleMute).toHaveBeenCalledTimes(2);
  });

  it.each([0, 0.25, 1])('reports slider changes as the number %s', (value) => {
    renderControl(0.5);
    fireEvent.change(screen.getByRole('slider'), { target: { value: String(value) } });
    expect(onVolumeChange).toHaveBeenCalledWith(value);
  });
});
