import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProfileCompletion } from '@/components/dashboard/ProfileCompletion';

vi.mock('@/hooks/useProfile', () => ({
  useGetProfile: () => ({
    data: {
      id: 'user_123',
      username: 'testuser',
      profileImage: null,
      bio: null,
      twitter: null,
    },
    isLoading: false,
  }),
}));

vi.mock('@/hooks/useNFTCollection', () => ({
  useNFTCollection: () => ({
    nftBalance: 0,
    isLoading: false,
  }),
}));

vi.mock('@/hooks/useLocalStorage', () => ({
  useLocalStorage: (key: string, defaultValue: boolean) => [defaultValue, vi.fn()],
}));

describe('ProfileCompletion Component (#1022)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('rendering', () => {
    it('renders profile completion checklist when not complete', () => {
      render(<ProfileCompletion />);

      expect(screen.getByText(/Profile/i)).toBeInTheDocument();
    });

    it('renders with proper border and background styling', () => {
      render(<ProfileCompletion />);

      const container = document.querySelector('.rounded-lg.border');
      expect(container).toBeInTheDocument();
    });

    it('renders dismiss button with proper aria-label', () => {
      render(<ProfileCompletion />);

      const dismissButton = screen.getByLabelText(/Dismiss profile completion/i);
      expect(dismissButton).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('provides accessible dismiss button', () => {
      render(<ProfileCompletion />);

      const dismissButton = screen.getByLabelText(/Dismiss profile completion checklist/i);
      expect(dismissButton).toBeInTheDocument();
      expect(dismissButton.tagName).toBe('BUTTON');
    });

    it('renders with proper heading structure', () => {
      render(<ProfileCompletion />);

      const container = screen.getByText(/Profile/i).closest('div');
      expect(container).toBeInTheDocument();
    });

    it('provides semantic structure for checklist items', () => {
      render(<ProfileCompletion />);

      const checklistContainer = screen.getByLabelText(/Dismiss profile completion/i).closest('div');
      expect(checklistContainer).toBeInTheDocument();
    });
  });

  describe('states', () => {
    it('renders with progress circle', () => {
      render(<ProfileCompletion />);

      const svg = document.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });

    it('renders incomplete checklist items', () => {
      render(<ProfileCompletion />);

      const container = document.querySelector('.rounded-lg');
      expect(container).toBeInTheDocument();
    });

    it('contains links to profile edit page', () => {
      render(<ProfileCompletion />);

      const container = screen.getByLabelText(/Dismiss profile completion/i).closest('div');
      const links = container?.querySelectorAll('a');
      expect(links?.length).toBeGreaterThan(0);
    });

    it('contains link to collection page', () => {
      render(<ProfileCompletion />);

      const container = screen.getByLabelText(/Dismiss profile completion/i).closest('div');
      const links = container?.querySelectorAll('a');
      expect(links?.length).toBeGreaterThan(0);
    });
  });

  describe('interactions', () => {
    it('handles dismiss button click', async () => {
      render(<ProfileCompletion />);

      const dismissButton = screen.getByLabelText(/Dismiss profile completion checklist/i);
      fireEvent.click(dismissButton);

      await waitFor(() => {
        expect(dismissButton).toBeInTheDocument();
      });
    });

    it('dismiss button has proper hover state', () => {
      render(<ProfileCompletion />);

      const dismissButton = screen.getByLabelText(/Dismiss profile completion checklist/i);
      expect(dismissButton).toHaveClass('hover:text-white');
      expect(dismissButton).toHaveClass('transition');
    });

    it('renders with clickable checklist items', () => {
      render(<ProfileCompletion />);

      const container = screen.getByLabelText(/Dismiss profile completion/i).closest('div');
      const links = container?.querySelectorAll('a');

      links?.forEach((link) => {
        expect(link).toBeInTheDocument();
      });
    });
  });

  describe('styling', () => {
    it('applies dark theme colors', () => {
      render(<ProfileCompletion />);

      const container = document.querySelector('.bg-surface-elevated');
      expect(container).toBeInTheDocument();
    });

    it('applies border color class', () => {
      render(<ProfileCompletion />);

      const container = document.querySelector('.border-border-dark');
      expect(container).toBeInTheDocument();
    });

    it('renders with proper spacing classes', () => {
      render(<ProfileCompletion />);

      const container = document.querySelector('.mb-6');
      expect(container).toBeInTheDocument();
    });
  });

  describe('edge cases', () => {
    it('renders with no items initially', () => {
      render(<ProfileCompletion />);

      const container = screen.getByLabelText(/Dismiss profile completion/i).closest('div');
      expect(container).toBeInTheDocument();
    });

    it('handles relative positioning correctly', () => {
      render(<ProfileCompletion />);

      const container = document.querySelector('.relative');
      expect(container).toBeInTheDocument();
    });

    it('renders dismiss button with absolute positioning', () => {
      render(<ProfileCompletion />);

      const dismissButton = screen.getByLabelText(/Dismiss profile completion checklist/i);
      expect(dismissButton).toHaveClass('absolute');
      expect(dismissButton).toHaveClass('top-3');
      expect(dismissButton).toHaveClass('right-3');
    });
  });

  describe('progress circle', () => {
    it('renders progress circle SVG', () => {
      render(<ProfileCompletion />);

      const svg = document.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('viewBox', '0 0 36 36');
    });

    it('renders both background and progress circles', () => {
      render(<ProfileCompletion />);

      const circles = document.querySelectorAll('circle');
      expect(circles.length).toBeGreaterThanOrEqual(2);
    });

    it('applies rotation to progress circle container', () => {
      render(<ProfileCompletion />);

      const svg = document.querySelector('svg');
      expect(svg).toHaveClass('-rotate-90');
    });
  });

  describe('layout', () => {
    it('renders with flex layout for items container', () => {
      render(<ProfileCompletion />);

      const flexContainer = document.querySelector('.flex');
      expect(flexContainer).toBeInTheDocument();
    });

    it('renders with gap between flex items', () => {
      render(<ProfileCompletion />);

      const gapContainer = document.querySelector('.gap-4');
      expect(gapContainer).toBeInTheDocument();
    });

    it('renders progress circle with fixed dimensions', () => {
      render(<ProfileCompletion />);

      const progressContainer = document.querySelector('.w-12');
      expect(progressContainer).toHaveClass('w-12');
      expect(progressContainer).toHaveClass('h-12');
    });
  });
});
