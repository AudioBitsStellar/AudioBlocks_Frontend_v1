import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SearchOverlayInput } from '@/components/search/SearchOverlayInput';

describe('SearchOverlayInput', () => {
  it('renders searchbox with placeholder, value, and close button', () => {
    const inputRef = createRef<HTMLInputElement>();
    render(
      <SearchOverlayInput
        inputRef={inputRef}
        loading={false}
        query="afrobeat"
        onChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const searchbox = screen.getByRole('searchbox', { name: 'Search Input' });
    expect(searchbox).toHaveValue('afrobeat');
    expect(searchbox).toHaveAttribute('placeholder', 'Search tracks, artists, collections...');
    expect(inputRef.current).toBe(searchbox);
    expect(screen.getByRole('button', { name: 'Close search overlay' })).toBeInTheDocument();
  });

  it('calls onChange when typing and onClose when close button is clicked', () => {
    const onChange = vi.fn();
    const onClose = vi.fn();
    render(
      <SearchOverlayInput
        inputRef={createRef<HTMLInputElement>()}
        loading={false}
        query=""
        onChange={onChange}
        onClose={onClose}
      />,
    );

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Input' }), {
      target: { value: 'stellar' },
    });
    expect(onChange).toHaveBeenCalledWith('stellar');

    fireEvent.click(screen.getByRole('button', { name: 'Close search overlay' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows a loading spinner only when loading is true', () => {
    const { container, rerender } = render(
      <SearchOverlayInput
        inputRef={createRef<HTMLInputElement>()}
        loading={false}
        query="test"
        onChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(container.querySelector('.animate-spin')).toBeNull();

    rerender(
      <SearchOverlayInput
        inputRef={createRef<HTMLInputElement>()}
        loading={true}
        query="test"
        onChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });
});
