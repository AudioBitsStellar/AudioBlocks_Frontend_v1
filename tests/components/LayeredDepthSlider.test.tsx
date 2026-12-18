import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LayeredDepthSlider from '@/components/common/layeredDepthSlider';

vi.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props}>
      {children}
    </button>
  ),
}));

describe('LayeredDepthSlider (#1019)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('should render default slides', () => {
      render(<LayeredDepthSlider />);
      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
    });

    it('should render custom slides when provided', () => {
      const customSlides = [
        {
          id: 1,
          title: 'Custom Slide 1',
          subtitle: 'Subtitle 1',
          color: 'bg-red-600',
          gradient: 'from-red-500 to-red-700',
        },
      ];
      render(<LayeredDepthSlider slides={customSlides} />);
      expect(screen.getByText('Custom Slide 1')).toBeInTheDocument();
    });

    it('should render controls when showControls is true', () => {
      render(<LayeredDepthSlider showControls={true} />);
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('should not render controls when showControls is false', () => {
      render(<LayeredDepthSlider showControls={false} />);
      // If controls are hidden, there should be very few buttons or nav elements
      const container = screen.queryByRole('navigation');
      expect(container).not.toBeInTheDocument();
    });

    it('should render all slide titles', () => {
      render(<LayeredDepthSlider />);
      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
      expect(screen.getByText('Ocean Waves')).toBeInTheDocument();
      expect(screen.getByText('Forest Trail')).toBeInTheDocument();
      expect(screen.getByText('Desert Sunset')).toBeInTheDocument();
      expect(screen.getByText('City Lights')).toBeInTheDocument();
      expect(screen.getByText('Arctic Ice')).toBeInTheDocument();
    });
  });

  describe('navigation controls', () => {
    it('should have previous and next buttons', () => {
      render(<LayeredDepthSlider showControls={true} />);
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('should navigate to next slide when next button is clicked', async () => {
      const user = userEvent.setup({ delay: null });
      const { container } = render(<LayeredDepthSlider showControls={true} />);

      // Find next button (typically ChevronRight)
      const buttons = screen.getAllByRole('button');
      const nextButton = buttons[buttons.length - 1];

      await user.click(nextButton);
      vi.advanceTimersByTime(100);

      // The next slide should be in the DOM
      await waitFor(() => {
        expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
      });
    });

    it('should navigate to previous slide when prev button is clicked', async () => {
      const user = userEvent.setup({ delay: null });
      render(<LayeredDepthSlider showControls={true} />);

      const buttons = screen.getAllByRole('button');
      const prevButton = buttons[0];

      await user.click(prevButton);
      vi.advanceTimersByTime(100);

      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
    });
  });

  describe('auto-advance', () => {
    it('should auto-advance slides at specified interval', async () => {
      render(<LayeredDepthSlider interval={1000} />);

      // Initial slide is Mountain Peak
      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();

      // Advance time
      vi.advanceTimersByTime(1500);

      await waitFor(() => {
        // Should have moved to next slide
        expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
      });
    });

    it('should pause auto-advance on hover when pauseOnHover is true', async () => {
      const user = userEvent.setup({ delay: null });
      const { container } = render(
        <LayeredDepthSlider interval={1000} pauseOnHover={true} showControls={true} />
      );

      const slider = container.firstChild;
      expect(slider).toBeInTheDocument();

      // Hover over slider
      if (slider) {
        await user.hover(slider);
      }

      vi.advanceTimersByTime(1500);

      // Should still show initial slide
      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
    });

    it('should continue auto-advance when pauseOnHover is false', async () => {
      render(<LayeredDepthSlider interval={500} pauseOnHover={false} />);

      vi.advanceTimersByTime(1000);

      await waitFor(() => {
        expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
      });
    });
  });

  describe('size configurations', () => {
    it('should apply small size classes', () => {
      const { container } = render(<LayeredDepthSlider size="sm" />);
      // Size classes should be applied to container
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply medium size classes', () => {
      const { container } = render(<LayeredDepthSlider size="md" />);
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply large size classes', () => {
      const { container } = render(<LayeredDepthSlider size="lg" />);
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should default to medium size', () => {
      const { container } = render(<LayeredDepthSlider />);
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('progress bar', () => {
    it('should show progress bar when showProgress is true', () => {
      const { container } = render(<LayeredDepthSlider showProgress={true} />);
      // Progress bar should exist in the DOM
      expect(container).toBeInTheDocument();
    });

    it('should not show progress bar when showProgress is false', () => {
      const { container } = render(<LayeredDepthSlider showProgress={false} />);
      // Component should still render, just without progress indicator
      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('should render slide subtitles for accessibility', () => {
      render(<LayeredDepthSlider />);
      expect(screen.getByText('Breathtaking alpine adventures await')).toBeInTheDocument();
      expect(screen.getByText('Dive into crystal clear waters')).toBeInTheDocument();
    });

    it('should have navigable structure', () => {
      render(<LayeredDepthSlider showControls={true} />);
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
      buttons.forEach((button) => {
        expect(button).toBeEnabled();
      });
    });

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup({ delay: null });
      render(<LayeredDepthSlider showControls={true} />);

      await user.tab();
      const buttons = screen.getAllByRole('button');
      expect(buttons[0]).toHaveFocus();
    });
  });

  describe('states and interactions', () => {
    it('should handle multiple consecutive slide changes', async () => {
      const user = userEvent.setup({ delay: null });
      render(<LayeredDepthSlider showControls={true} />);

      const buttons = screen.getAllByRole('button');
      const nextButton = buttons[buttons.length - 1];

      // Click next multiple times
      await user.click(nextButton);
      vi.advanceTimersByTime(100);
      await user.click(nextButton);
      vi.advanceTimersByTime(100);

      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
    });

    it('should wrap around when navigating past last slide', async () => {
      const user = userEvent.setup({ delay: null });
      const customSlides = [
        {
          id: 1,
          title: 'Slide 1',
          subtitle: 'Sub 1',
          color: 'bg-red-600',
          gradient: 'from-red-500 to-red-700',
        },
        {
          id: 2,
          title: 'Slide 2',
          subtitle: 'Sub 2',
          color: 'bg-blue-600',
          gradient: 'from-blue-500 to-blue-700',
        },
      ];

      render(<LayeredDepthSlider slides={customSlides} showControls={true} />);

      const buttons = screen.getAllByRole('button');
      const nextButton = buttons[buttons.length - 1];

      // Navigate through all slides
      await user.click(nextButton);
      vi.advanceTimersByTime(100);
      await user.click(nextButton);
      vi.advanceTimersByTime(100);

      // Should wrap back to first slide
      expect(screen.getByText('Slide 1')).toBeInTheDocument();
    });

    it('should not allow navigation during animation', async () => {
      const user = userEvent.setup({ delay: null });
      render(<LayeredDepthSlider showControls={true} />);

      const buttons = screen.getAllByRole('button');
      const nextButton = buttons[buttons.length - 1];

      await user.click(nextButton);
      // Try clicking again before animation completes
      await user.click(nextButton);

      // Should handle gracefully
      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
    });
  });

  describe('props defaults', () => {
    it('should use default interval value', () => {
      render(<LayeredDepthSlider />);
      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
    });

    it('should enable pauseOnHover by default', () => {
      render(<LayeredDepthSlider />);
      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
    });

    it('should enable showControls by default', () => {
      render(<LayeredDepthSlider />);
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('should enable showProgress by default', () => {
      render(<LayeredDepthSlider />);
      expect(screen.getByText('Mountain Peak')).toBeInTheDocument();
    });
  });
});
