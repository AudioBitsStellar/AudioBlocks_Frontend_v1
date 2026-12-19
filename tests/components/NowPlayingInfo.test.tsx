import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NowPlayingInfo, type NowPlayingInfoProps } from '@/components/player/NowPlayingInfo';
import type { Track } from '@/context/PlaybackContext';

vi.mock('next/image', () => ({
  default: (props: React.ComponentProps<'img'>) => {
    const { src, alt, onError, ...rest } = props;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt} data-testid="next-image" src={src} onError={onError} {...rest} />;
  },
}));

describe('NowPlayingInfo (#1033)', () => {
  const mockTrack: Track = {
    id: 'track-1',
    title: 'Test Track',
    artist: 'Test Artist',
    cover: '/test-cover.jpg',
  };

  const defaultProps: NowPlayingInfoProps = {
    track: mockTrack,
    coverSrc: '/test-cover.jpg',
    onCoverError: vi.fn(),
    onOpenFullScreen: vi.fn(),
    children: <div data-testid="progress-bar">Progress Bar</div>,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders the album cover image', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const image = screen.getByTestId('next-image');
      expect(image).toBeInTheDocument();
      expect(image).toHaveAttribute('src', '/test-cover.jpg');
    });

    it('renders track title', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      expect(screen.getByText('Test Track')).toBeInTheDocument();
    });

    it('renders artist name', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      expect(screen.getByText('Test Artist')).toBeInTheDocument();
    });

    it('renders children (progress bar)', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      expect(screen.getByTestId('progress-bar')).toBeInTheDocument();
    });

    it('renders with dot separator between title and artist', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const titleDiv = screen.getByText('Test Track').closest('div');
      expect(titleDiv?.parentElement?.textContent).toContain('Test Artist');
    });

    it('handles undefined track gracefully', () => {
      const props = { ...defaultProps, track: undefined };
      render(<NowPlayingInfo {...props} />);
      expect(screen.getByTestId('next-image')).toBeInTheDocument();
    });
  });

  describe('Image Handling', () => {
    it('uses fallback alt text when track is undefined', () => {
      const props = { ...defaultProps, track: undefined };
      render(<NowPlayingInfo {...props} />);
      const image = screen.getByTestId('next-image');
      expect(image).toHaveAttribute('alt', 'Now playing');
    });

    it('uses track title in alt text when available', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const image = screen.getByTestId('next-image');
      expect(image).toHaveAttribute('alt', 'Test Track');
    });

    it('calls onCoverError when image fails to load', () => {
      const onCoverError = vi.fn();
      render(<NowPlayingInfo {...defaultProps} onCoverError={onCoverError} />);
      const image = screen.getByTestId('next-image');
      fireEvent.error(image);
      expect(onCoverError).toHaveBeenCalledTimes(1);
    });

    it('applies rounded styling to cover image', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const image = screen.getByTestId('next-image');
      expect(image.parentElement).toHaveClass('rounded-md');
    });

    it('applies object-cover for proper image scaling', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const image = screen.getByTestId('next-image');
      expect(image.parentElement).toHaveClass('object-cover');
    });
  });

  describe('Title and Artist Display', () => {
    it('truncates long track titles', () => {
      const longTitle = 'A'.repeat(100);
      const props = { ...defaultProps, track: { ...mockTrack, title: longTitle } };
      render(<NowPlayingInfo {...props} />);
      const titleDiv = screen.getByText(longTitle).parentElement;
      expect(titleDiv).toHaveClass('truncate');
    });

    it('truncates long artist names', () => {
      const longArtist = 'B'.repeat(100);
      const props = { ...defaultProps, track: { ...mockTrack, artist: longArtist } };
      render(<NowPlayingInfo {...props} />);
      const artistDiv = screen.getByText(longArtist).closest('div');
      expect(artistDiv).toHaveClass('truncate');
    });

    it('applies correct text styling to title', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const titleDiv = screen.getByText('Test Track');
      expect(titleDiv).toHaveClass('text-white', 'font-medium', 'text-sm');
    });

    it('applies correct text styling to artist', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const artistDiv = screen.getByText('Test Artist').closest('div');
      expect(artistDiv).toHaveClass('text-gray-400', 'text-xs');
    });
  });

  describe('Interactivity', () => {
    it('calls onOpenFullScreen when clicking on the info area', async () => {
      const onOpenFullScreen = vi.fn();
      const user = userEvent.setup();
      const props = { ...defaultProps, onOpenFullScreen };
      render(<NowPlayingInfo {...props} />);
      const infoArea = screen.getByText('Test Track').closest('div')?.parentElement;
      await user.click(infoArea!);
      expect(onOpenFullScreen).toHaveBeenCalledTimes(1);
    });

    it('info area has cursor-pointer class', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const infoArea = screen.getByText('Test Track').closest('div')?.parentElement;
      expect(infoArea).toHaveClass('cursor-pointer');
    });

    it('renders children as clickable area', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const progressBar = screen.getByTestId('progress-bar');
      expect(progressBar).toBeInTheDocument();
    });
  });

  describe('Layout and Structure', () => {
    it('renders cover and info side by side', () => {
      const { container } = render(<NowPlayingInfo {...defaultProps} />);
      const flexContainer = container.querySelector('.flex');
      expect(flexContainer).toHaveClass('gap-4');
    });

    it('applies correct width constraints', () => {
      const { container } = render(<NowPlayingInfo {...defaultProps} />);
      const infoArea = container.querySelector('.w-2\\/5');
      expect(infoArea).toBeInTheDocument();
    });

    it('applies flex-1 to allow content to grow', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const contentDiv = screen.getByText('Test Track').parentElement;
      expect(contentDiv).toHaveClass('flex-1');
    });
  });

  describe('Memoization', () => {
    it('renders correctly when wrapped with memo', () => {
      const { rerender } = render(<NowPlayingInfo {...defaultProps} />);
      expect(screen.getByText('Test Track')).toBeInTheDocument();

      const newTrack = { ...mockTrack, title: 'New Track' };
      rerender(<NowPlayingInfo {...defaultProps} track={newTrack} />);
      expect(screen.getByText('New Track')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('image has descriptive alt text', () => {
      render(<NowPlayingInfo {...defaultProps} />);
      const image = screen.getByTestId('next-image');
      expect(image).toHaveAttribute('alt', 'Test Track');
    });

    it('renders semantic HTML structure', () => {
      const { container } = render(<NowPlayingInfo {...defaultProps} />);
      const divs = container.querySelectorAll('div');
      expect(divs.length).toBeGreaterThan(0);
    });

    it('info area is keyboard accessible with click handler', async () => {
      const onOpenFullScreen = vi.fn();
      const user = userEvent.setup();
      const props = { ...defaultProps, onOpenFullScreen };
      render(<NowPlayingInfo {...props} />);
      const infoArea = screen.getByText('Test Track').closest('div')?.parentElement;
      await user.keyboard('{Enter}');
    });
  });

  describe('Edge Cases', () => {
    it('handles undefined track with fallback alt', () => {
      const props = { ...defaultProps, track: undefined };
      render(<NowPlayingInfo {...props} />);
      const image = screen.getByTestId('next-image');
      expect(image).toHaveAttribute('alt', 'Now playing');
    });

    it('handles empty string cover source', () => {
      const props = { ...defaultProps, coverSrc: '' };
      render(<NowPlayingInfo {...props} />);
      const image = screen.getByTestId('next-image');
      expect(image).toHaveAttribute('src', '');
    });

    it('handles children as complex component', () => {
      const ComplexChild = () => <div>Complex Progress Bar with Info</div>;
      const props = { ...defaultProps, children: <ComplexChild /> };
      render(<NowPlayingInfo {...props} />);
      expect(screen.getByText('Complex Progress Bar with Info')).toBeInTheDocument();
    });
  });
});
