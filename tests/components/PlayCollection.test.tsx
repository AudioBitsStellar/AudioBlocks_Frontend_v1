import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import PlayCollection from '@/components/music/PlayCollection';
import type { Track } from '@/context/PlaybackContext';

const mockPlayTracks = vi.fn();

vi.mock('@/context/PlaybackContext', () => ({
  usePlayback: () => ({
    playTracks: mockPlayTracks,
  }),
}));

vi.mock('@/lib/tracks', () => ({
  isTrackAvailable: (track: Track) => !track.isUnavailable,
}));

describe('PlayCollection (#1031)', () => {
  const mockTracks: Track[] = [
    { id: '1', name: 'Track 1', isUnavailable: false } as Track,
    { id: '2', name: 'Track 2', isUnavailable: false } as Track,
    { id: '3', name: 'Track 3', isUnavailable: false } as Track,
  ];

  const unavailableTracks: Track[] = [
    { id: '4', name: 'Track 4', isUnavailable: true } as Track,
    { id: '5', name: 'Track 5', isUnavailable: true } as Track,
  ];

  beforeEach(() => {
    mockPlayTracks.mockClear();
  });

  it('renders play all button', () => {
    render(<PlayCollection tracks={mockTracks} />);
    expect(screen.getByRole('button', { name: 'Play all' })).toBeInTheDocument();
  });

  it('renders shuffle button', () => {
    render(<PlayCollection tracks={mockTracks} />);
    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeInTheDocument();
  });

  it('renders both buttons by default', () => {
    render(<PlayCollection tracks={mockTracks} />);
    expect(screen.getByRole('button', { name: 'Play all' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeInTheDocument();
  });

  it('calls playTracks with all tracks when play all is clicked', async () => {
    const user = userEvent.setup();
    render(<PlayCollection tracks={mockTracks} />);

    await user.click(screen.getByRole('button', { name: 'Play all' }));
    expect(mockPlayTracks).toHaveBeenCalledWith(mockTracks);
  });

  it('calls playTracks with shuffle flag when shuffle is clicked', async () => {
    const user = userEvent.setup();
    render(<PlayCollection tracks={mockTracks} />);

    await user.click(screen.getByRole('button', { name: 'Shuffle' }));
    expect(mockPlayTracks).toHaveBeenCalledWith(mockTracks, true);
  });

  it('disables buttons when all tracks are unavailable', () => {
    render(<PlayCollection tracks={unavailableTracks} />);

    expect(screen.getByRole('button', { name: 'Play all' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeDisabled();
  });

  it('enables buttons when at least one track is available', () => {
    const mixedTracks: Track[] = [
      { id: '1', name: 'Track 1', isUnavailable: false } as Track,
      { id: '2', name: 'Track 2', isUnavailable: true } as Track,
    ];

    render(<PlayCollection tracks={mixedTracks} />);

    expect(screen.getByRole('button', { name: 'Play all' })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Shuffle' })).not.toBeDisabled();
  });

  it('disables buttons when tracks array is empty', () => {
    render(<PlayCollection tracks={[]} />);

    expect(screen.getByRole('button', { name: 'Play all' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeDisabled();
  });

  it('uses custom label when provided', () => {
    render(<PlayCollection tracks={mockTracks} label="Play Now" />);
    expect(screen.getByRole('button', { name: 'Play Now' })).toBeInTheDocument();
  });

  it('uses default label when not provided', () => {
    render(<PlayCollection tracks={mockTracks} />);
    expect(screen.getByRole('button', { name: 'Play all' })).toBeInTheDocument();
  });

  it('buttons have correct type attribute', () => {
    render(<PlayCollection tracks={mockTracks} />);
    const buttons = screen.getAllByRole('button');
    buttons.forEach((button) => {
      expect(button.type).toBe('button');
    });
  });

  it('applies disabled opacity styling when disabled', () => {
    const { container } = render(<PlayCollection tracks={unavailableTracks} />);
    const buttons = container.querySelectorAll('button[disabled]');
    buttons.forEach((button) => {
      expect(button.className).toContain('disabled:opacity-40');
    });
  });

  it('applies correct styling classes', () => {
    const { container } = render(<PlayCollection tracks={mockTracks} />);
    const buttons = container.querySelectorAll('button');
    expect(buttons[0].className).toContain('rounded-full');
    expect(buttons[0].className).toContain('bg-brand');
  });

  it('renders buttons with flex layout', () => {
    const { container } = render(<PlayCollection tracks={mockTracks} />);
    const wrapper = container.firstChild;
    expect(wrapper?.className).toContain('flex');
    expect(wrapper?.className).toContain('flex-wrap');
    expect(wrapper?.className).toContain('gap-3');
  });

  it('calls playTracks once per click', async () => {
    const user = userEvent.setup();
    render(<PlayCollection tracks={mockTracks} />);

    const playButton = screen.getByRole('button', { name: 'Play all' });
    await user.click(playButton);
    expect(mockPlayTracks).toHaveBeenCalledTimes(1);

    await user.click(playButton);
    expect(mockPlayTracks).toHaveBeenCalledTimes(2);
  });

  it('plays different tracks for play all vs shuffle', async () => {
    const user = userEvent.setup();
    render(<PlayCollection tracks={mockTracks} />);

    await user.click(screen.getByRole('button', { name: 'Play all' }));
    expect(mockPlayTracks).toHaveBeenLastCalledWith(mockTracks);

    await user.click(screen.getByRole('button', { name: 'Shuffle' }));
    expect(mockPlayTracks).toHaveBeenLastCalledWith(mockTracks, true);
  });

  it('supports keyboard navigation', async () => {
    const user = userEvent.setup();
    render(<PlayCollection tracks={mockTracks} />);

    await user.tab();
    const focusedElement = document.activeElement;
    expect(focusedElement).toBeInstanceOf(HTMLButtonElement);
  });

  it('renders with accessible role attributes', () => {
    render(<PlayCollection tracks={mockTracks} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBe(2);
  });
});
