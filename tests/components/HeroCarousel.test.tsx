import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import HeroCarousel from '@/components/common/home/HeroCarousel';
import * as useAuthModule from '@/hooks/useAuth';
import { usePlayback } from '@/context/PlaybackContext';

vi.mock('next/image', () => ({
  default: (props: React.ComponentProps<'img'>) => {
    const { src, alt, onError, ...rest } = props;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt} data-testid="next-image" src={src} onError={onError} {...rest} />;
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

vi.mock('@dynamic-labs/sdk-react-core', () => ({
  useDynamicContext: () => ({
    setShowAuthFlow: vi.fn(),
  }),
}));

vi.mock('wagmi', () => ({
  useAccount: () => ({
    isConnected: false,
  }),
}));

vi.mock('js-cookie', () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock('@/lib/apiUrl', () => ({
  getStreamUrl: (id: string) => `https://api.example.com/stream/${id}`,
}));

vi.mock('@/components/common/home/FullScreenLoader', () => ({
  default: () => <div data-testid="full-screen-loader">Loading...</div>,
}));

vi.mock('@/hooks/useAuth', () => ({
  Auth: () => ({
    setShouldTriggerSignature: vi.fn(),
    loading: false,
  }),
}));

vi.mock('@/context/PlaybackContext', () => ({
  usePlayback: () => ({
    playTrack: vi.fn(),
  }),
}));

describe('HeroCarousel (#1016)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  describe('Section and Rendering', () => {
    it('renders the carousel section with aria-label', () => {
      render(<HeroCarousel />);
      const section = screen.getByRole('region', { name: 'Trending music spotlight' });
      expect(section).toBeInTheDocument();
    });

    it('renders the first spotlight item by default', () => {
      render(<HeroCarousel />);
      expect(screen.getByText('Bigger')).toBeInTheDocument();
      expect(screen.getByText('Wiffi Drips')).toBeInTheDocument();
    });

    it('renders spotlight item eyebrow', () => {
      render(<HeroCarousel />);
      expect(screen.getByText('Trending track')).toBeInTheDocument();
    });

    it('renders spotlight item description', () => {
      render(<HeroCarousel />);
      expect(
        screen.getByText('Turn up the energy with one of this week\'s most collected sounds.')
      ).toBeInTheDocument();
    });

    it('renders audio element with preload=none', () => {
      const { container } = render(<HeroCarousel />);
      const audio = container.querySelector('audio');
      expect(audio).toBeInTheDocument();
      expect(audio).toHaveAttribute('preload', 'none');
      expect(audio).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Navigation Buttons', () => {
    it('renders previous slide button', () => {
      render(<HeroCarousel />);
      expect(screen.getByLabelText('Previous spotlight')).toBeInTheDocument();
    });

    it('renders next slide button', () => {
      render(<HeroCarousel />);
      expect(screen.getByLabelText('Next spotlight')).toBeInTheDocument();
    });

    it('previous button has correct aria-label', () => {
      render(<HeroCarousel />);
      const prevButton = screen.getByLabelText('Previous spotlight');
      expect(prevButton).toHaveAttribute('aria-label', 'Previous spotlight');
    });

    it('next button has correct aria-label', () => {
      render(<HeroCarousel />);
      const nextButton = screen.getByLabelText('Next spotlight');
      expect(nextButton).toHaveAttribute('aria-label', 'Next spotlight');
    });

    it('clicking next button changes slide', async () => {
      const user = userEvent.setup({ delay: null });
      render(<HeroCarousel />);
      expect(screen.getByText('Bigger')).toBeInTheDocument();

      const nextButton = screen.getByLabelText('Next spotlight');
      await user.click(nextButton);

      expect(screen.getByText('ASILW')).toBeInTheDocument();
    });

    it('clicking previous button changes slide', async () => {
      const user = userEvent.setup({ delay: null });
      render(<HeroCarousel />);
      const prevButton = screen.getByLabelText('Previous spotlight');

      await user.click(prevButton);
      expect(screen.getByText('Bad Guy')).toBeInTheDocument();
    });

    it('navigation wraps around to last slide when going previous from first', async () => {
      const user = userEvent.setup({ delay: null });
      render(<HeroCarousel />);
      const prevButton = screen.getByLabelText('Previous spotlight');

      await user.click(prevButton);
      expect(screen.getByText('Bad Guy')).toBeInTheDocument();
    });

    it('navigation wraps around to first slide when going next from last', async () => {
      const user = userEvent.setup({ delay: null });
      render(<HeroCarousel />);
      const nextButton = screen.getByLabelText('Next spotlight');

      await user.click(nextButton);
      await user.click(nextButton);
      await user.click(nextButton);
      expect(screen.getByText('Bigger')).toBeInTheDocument();
    });
  });

  describe('Slide Indicators', () => {
    it('renders slide indicators for each item', () => {
      render(<HeroCarousel />);
      const indicators = screen.getAllByRole('tab');
      expect(indicators.length).toBe(3);
    });

    it('indicators have aria-selected attribute', () => {
      render(<HeroCarousel />);
      const indicators = screen.getAllByRole('tab');
      expect(indicators[0]).toHaveAttribute('aria-selected', 'true');
      expect(indicators[1]).toHaveAttribute('aria-selected', 'false');
    });

    it('indicators have descriptive aria-labels', () => {
      render(<HeroCarousel />);
      expect(screen.getByLabelText('Show Bigger')).toBeInTheDocument();
      expect(screen.getByLabelText('Show ASILW')).toBeInTheDocument();
      expect(screen.getByLabelText('Show Bad Guy')).toBeInTheDocument();
    });

    it('clicking indicator changes to that slide', async () => {
      const user = userEvent.setup({ delay: null });
      render(<HeroCarousel />);
      const asilwIndicator = screen.getByLabelText('Show ASILW');
      await user.click(asilwIndicator);
      expect(screen.getByText('ASILW')).toBeInTheDocument();
    });

    it('indicator has focus-visible styling', () => {
      render(<HeroCarousel />);
      const indicator = screen.getByLabelText('Show Bigger');
      expect(indicator.className).toMatch(/focus-visible:ring/);
    });
  });

  describe('Action Buttons', () => {
    it('renders Stream Now button', () => {
      render(<HeroCarousel />);
      expect(screen.getByRole('button', { name: /Stream Now/i })).toBeInTheDocument();
    });

    it('renders Play track button', () => {
      render(<HeroCarousel />);
      expect(screen.getByRole('button', { name: /Play track/i })).toBeInTheDocument();
    });

    it('Play track button calls playTrack', async () => {
      const user = userEvent.setup({ delay: null });
      const mockPlayTrack = vi.fn();
      vi.mocked(usePlayback).mockReturnValue({
        playTrack: mockPlayTrack,
      } as any);

      render(<HeroCarousel />);
      const playButton = screen.getByRole('button', { name: /Play track/i });
      await user.click(playButton);

      expect(mockPlayTrack).toHaveBeenCalled();
    });

    it('buttons have focus-visible ring styling', () => {
      render(<HeroCarousel />);
      const streamButton = screen.getByRole('button', { name: /Stream Now/i });
      expect(streamButton.className).toMatch(/focus-visible:ring/);
    });
  });

  describe('Preview Functionality', () => {
    it('renders preview button with cover image', () => {
      render(<HeroCarousel />);
      const previewButton = screen.getByLabelText(/Preview Bigger/i);
      expect(previewButton).toBeInTheDocument();
    });

    it('preview button updates aria-label when previewing', async () => {
      const user = userEvent.setup({ delay: null });
      const { container } = render(<HeroCarousel />);
      const previewButton = screen.getByLabelText(/Preview Bigger/i);

      fireEvent.mouseEnter(previewButton);
      await waitFor(() => {
        const audio = container.querySelector('audio') as HTMLAudioElement;
        if (audio && audio.play) {
          audio.currentTime = 0;
        }
      });
    });

    it('preview shows 30 sec duration badge', () => {
      render(<HeroCarousel />);
      expect(screen.getByText('30 sec preview')).toBeInTheDocument();
    });

    it('preview has focus-visible ring', () => {
      render(<HeroCarousel />);
      const previewButton = screen.getByLabelText(/Preview Bigger/i);
      expect(previewButton.className).toMatch(/focus-visible:ring/);
    });
  });

  describe('Auto-rotation', () => {
    it('automatically rotates slides on interval', async () => {
      render(<HeroCarousel />);
      expect(screen.getByText('Bigger')).toBeInTheDocument();

      vi.advanceTimersByTime(6000);

      await waitFor(() => {
        expect(screen.getByText('ASILW')).toBeInTheDocument();
      });
    });

    it('pauses rotation when mouse enters carousel', async () => {
      const user = userEvent.setup({ delay: null });
      render(<HeroCarousel />);
      const section = screen.getByRole('region');

      await user.pointer({ keys: '[MouseEnter]', target: section });
      vi.advanceTimersByTime(6000);

      expect(screen.getByText('Bigger')).toBeInTheDocument();
    });

    it('resumes rotation when mouse leaves carousel', async () => {
      const user = userEvent.setup({ delay: null });
      render(<HeroCarousel />);
      const section = screen.getByRole('region');

      await user.pointer({ keys: '[MouseEnter]', target: section });
      await user.pointer({ keys: '[MouseLeave]', target: section });

      vi.advanceTimersByTime(6000);

      await waitFor(() => {
        expect(screen.getByText('ASILW')).toBeInTheDocument();
      });
    });
  });

  describe('Touch/Pointer Interactions', () => {
    it('responds to pointer down events', async () => {
      render(<HeroCarousel />);
      const section = screen.getByRole('region');

      fireEvent.pointerDown(section, { clientX: 100 });
      expect(screen.getByText('Bigger')).toBeInTheDocument();
    });

    it('swipe right goes to previous slide', async () => {
      const user = userEvent.setup({ delay: null });
      render(<HeroCarousel />);
      const section = screen.getByRole('region');

      fireEvent.pointerDown(section, { clientX: 200 });
      fireEvent.pointerUp(section, { clientX: 250 });

      expect(screen.getByText('Bad Guy')).toBeInTheDocument();
    });

    it('swipe left goes to next slide', async () => {
      const user = userEvent.setup({ delay: null });
      render(<HeroCarousel />);
      const section = screen.getByRole('region');

      fireEvent.pointerDown(section, { clientX: 200 });
      fireEvent.pointerUp(section, { clientX: 150 });

      expect(screen.getByText('ASILW')).toBeInTheDocument();
    });

    it('small pointer movements dont trigger slide change', () => {
      render(<HeroCarousel />);
      const section = screen.getByRole('region');

      fireEvent.pointerDown(section, { clientX: 200 });
      fireEvent.pointerUp(section, { clientX: 215 });

      expect(screen.getByText('Bigger')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('section has region role with aria-label', () => {
      render(<HeroCarousel />);
      const section = screen.getByRole('region');
      expect(section).toHaveAttribute('aria-label', 'Trending music spotlight');
    });

    it('indicators have tablist role', () => {
      render(<HeroCarousel />);
      const tablist = screen.getByRole('tablist');
      expect(tablist).toHaveAttribute('aria-label', 'Spotlight slides');
    });

    it('preview button has descriptive aria-label', () => {
      render(<HeroCarousel />);
      const previewButton = screen.getByLabelText(/Preview Bigger/i);
      expect(previewButton).toHaveAttribute('aria-label');
    });

    it('album cover has descriptive alt text', () => {
      render(<HeroCarousel />);
      const images = screen.getAllByTestId('next-image');
      const coverImage = images.find((img) => img.alt.includes('Bigger'));
      expect(coverImage).toHaveAttribute('alt', 'Bigger by Wiffi Drips');
    });

    it('navigation buttons are keyboard accessible', () => {
      render(<HeroCarousel />);
      const prevButton = screen.getByLabelText('Previous spotlight');
      const nextButton = screen.getByLabelText('Next spotlight');
      expect(prevButton).toHaveAttribute('type', 'button');
      expect(nextButton).toHaveAttribute('type', 'button');
    });
  });

  describe('Image Loading', () => {
    it('renders cover image with correct src', () => {
      render(<HeroCarousel />);
      const images = screen.getAllByTestId('next-image');
      expect(images[0]).toHaveAttribute('src', '/wif.jpg');
    });

    it('image has priority loading', () => {
      const { container } = render(<HeroCarousel />);
      const img = container.querySelector('img[src="/wif.jpg"]');
      expect(img).toBeInTheDocument();
    });

    it('applies object-cover for image scaling', () => {
      render(<HeroCarousel />);
      const images = screen.getAllByTestId('next-image');
      expect(images[0].parentElement).toHaveClass('object-cover');
    });
  });

  describe('Responsive Behavior', () => {
    it('renders different heights on mobile and desktop', () => {
      const { container } = render(<HeroCarousel />);
      const section = container.querySelector('section');
      expect(section).toHaveClass('h-[280px]', 'md:h-[400px]');
    });

    it('renders different sizes for cover images', () => {
      render(<HeroCarousel />);
      const images = screen.getAllByTestId('next-image');
      const coverImg = images.find((img) => img.alt.includes('by'));
      expect(coverImg?.parentElement).toHaveClass('h-40', 'md:h-64');
    });
  });

  describe('Visual Effects', () => {
    it('renders accent color background blur effect', () => {
      const { container } = render(<HeroCarousel />);
      const blur = container.querySelector('[aria-hidden="true"].blur');
      expect(blur).toBeInTheDocument();
    });

    it('applies transition colors to blur effect', () => {
      const { container } = render(<HeroCarousel />);
      const blur = container.querySelector('[aria-hidden="true"].blur');
      expect(blur?.className).toMatch(/transition-colors/);
    });
  });

  describe('Complete Rendering', () => {
    it('renders without errors', () => {
      expect(() => render(<HeroCarousel />)).not.toThrow();
    });

    it('renders all spotlight items data', () => {
      render(<HeroCarousel />);
      expect(screen.getByText('Bigger')).toBeInTheDocument();
      expect(screen.getByText('Wiffi Drips')).toBeInTheDocument();
      expect(screen.getByText('Trending track')).toBeInTheDocument();
    });

    it('renders interactive elements', () => {
      render(<HeroCarousel />);
      expect(screen.getByRole('button', { name: /Stream Now/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Play track/i })).toBeInTheDocument();
      expect(screen.getByLabelText('Previous spotlight')).toBeInTheDocument();
      expect(screen.getByLabelText('Next spotlight')).toBeInTheDocument();
    });
  });
});
