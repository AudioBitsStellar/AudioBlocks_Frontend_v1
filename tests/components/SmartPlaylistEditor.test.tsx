import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SmartPlaylistEditor } from '@/components/playlist/SmartPlaylistEditor';
import { EMPTY_SMART_PLAYLIST_DRAFT } from '@/lib/smartPlaylist';

describe('SmartPlaylistEditor', () => {
  it('renders fields with accessible labels, hint text, and empty initial values', () => {
    render(<SmartPlaylistEditor draft={EMPTY_SMART_PLAYLIST_DRAFT} onChange={vi.fn()} />);

    expect(screen.getByRole('group', { name: 'Smart playlist rules' })).toBeInTheDocument();
    const genres = screen.getByLabelText('Genres');
    const tags = screen.getByLabelText('Tags');
    const days = screen.getByLabelText('Saved within (days)');

    expect(genres).toHaveValue('');
    expect(tags).toHaveValue('');
    expect(days).toHaveValue(null);
    expect(genres).toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('calls onChange with updated draft as the user edits genres, tags, and savedWithinDays via keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<SmartPlaylistEditor draft={EMPTY_SMART_PLAYLIST_DRAFT} onChange={onChange} />);

    await user.type(screen.getByLabelText('Genres'), 'A');
    expect(onChange).toHaveBeenLastCalledWith({
      ...EMPTY_SMART_PLAYLIST_DRAFT,
      genres: 'A',
    });

    await user.tab();
    expect(screen.getByLabelText('Tags')).toHaveFocus();
    await user.keyboard('c');
    expect(onChange).toHaveBeenLastCalledWith({
      ...EMPTY_SMART_PLAYLIST_DRAFT,
      tags: 'c',
    });

    await user.tab();
    expect(screen.getByLabelText('Saved within (days)')).toHaveFocus();
    await user.keyboard('7');
    expect(onChange).toHaveBeenLastCalledWith({
      ...EMPTY_SMART_PLAYLIST_DRAFT,
      savedWithinDays: '7',
    });
  });

  it('renders validation errors inside an alert region and omits it when errors is empty', () => {
    const { rerender } = render(
      <SmartPlaylistEditor
        draft={{ genres: '', tags: '', savedWithinDays: '0' }}
        errors={['Add at least one rule.', 'Days must be at least 1.']}
        onChange={vi.fn()}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Add at least one rule.');
    expect(alert).toHaveTextContent('Days must be at least 1.');

    rerender(<SmartPlaylistEditor draft={EMPTY_SMART_PLAYLIST_DRAFT} errors={[]} onChange={vi.fn()} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
