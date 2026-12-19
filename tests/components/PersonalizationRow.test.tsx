import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PersonalizationRow from '@/components/common/dashboard/PersonalizationRow';
import { usePersonalizationRow } from '@/hooks/usePersonalizationRow';

const playback = vi.hoisted(() => ({ addToQueue: vi.fn(), setPlaylist: vi.fn(), setCurrentIndex: vi.fn() }));
vi.mock('@/context/PlaybackContext', () => ({ usePlayback: () => playback }));
vi.mock('@/hooks/usePersonalizationRow', () => ({ usePersonalizationRow: vi.fn() }));
vi.mock('@/components/ui/ArtworkImage', () => ({ ArtworkImage: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} /> }));
const songs = [
  { id: 'one', title: 'First song', artist: 'First artist', cover: '/first.jpg' },
  { id: 'two', title: 'Second song', artist: 'Second artist', cover: '' },
];
const data = { songs, reason: { type: 'genre', name: 'Jazz' } } as NonNullable<ReturnType<typeof usePersonalizationRow>>;
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); vi.mocked(usePersonalizationRow).mockReturnValue(data); });

describe('PersonalizationRow', () => {
  it.each([null, { ...data, songs: [] }])('renders nothing when recommendations are unavailable: %j', value => {
    vi.mocked(usePersonalizationRow).mockReturnValue(value);
    const { container } = render(<PersonalizationRow />);
    expect(container).toBeEmptyDOMElement();
  });

  it('plays the selected index and queues the selected track using keyboard controls', async () => {
    const user = userEvent.setup();
    render(<PersonalizationRow />);
    expect(screen.getByRole('heading', { name: /Because you listened to Jazz/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Play Second song' }));
    expect(playback.setPlaylist).toHaveBeenCalledWith(songs);
    expect(playback.setCurrentIndex).toHaveBeenCalledWith(1);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Queue Second song' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(playback.addToQueue).toHaveBeenCalledWith(songs[1]);
    expect(screen.getByRole('img', { name: 'Second song cover' })).toHaveAttribute('src', '/placeholder.png');
  });

  it('renders an artist reason', () => {
    vi.mocked(usePersonalizationRow).mockReturnValue({ ...data, reason: { type: 'artist', name: 'First artist' } });
    render(<PersonalizationRow />);
    expect(screen.getByRole('heading', { name: /Because you listened to First artist/ })).toBeInTheDocument();
  });
});
