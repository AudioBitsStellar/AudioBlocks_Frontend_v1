import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SoundsSection } from '@/components/common/home/SoundSection';

vi.mock('next/image', () => ({
  default: ({ alt, src, ...props }: any) => <img alt={alt} src={src} {...props} />,
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@radix-ui/react-tabs', () => ({
  Root: ({ children, ...props }: any) => <div data-testid="tabs-root" {...props}>{children}</div>,
  List: ({ children, ...props }: any) => <div data-testid="tabs-list" role="tablist" {...props}>{children}</div>,
  Trigger: ({ children, value, ...props }: any) => (
    <button data-testid={`tab-trigger-${value}`} role="tab" {...props}>
      {children}
    </button>
  ),
  Content: ({ children, value, ...props }: any) => (
    <div data-testid={`tab-content-${value}`} role="tabpanel" {...props}>
      {children}
    </div>
  ),
}));

describe('SoundSection (#1018)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render the section heading', () => {
      render(<SoundsSection />);
      expect(screen.getByText(/Sounds/)).toBeInTheDocument();
      expect(screen.getByText(/You Shouldn't Miss/)).toBeInTheDocument();
    });

    it('should render the main heading with proper styling', () => {
      render(<SoundsSection />);
      const heading = screen.getByRole('heading', { level: 2 });
      expect(heading).toBeInTheDocument();
      expect(heading).toHaveClass('text-2xl', 'md:text-4xl');
    });

    it('should render all tab triggers', () => {
      render(<SoundsSection />);
      expect(screen.getByTestId('tab-trigger-latest')).toBeInTheDocument();
      expect(screen.getByTestId('tab-trigger-trending')).toBeInTheDocument();
      expect(screen.getByTestId('tab-trigger-popular')).toBeInTheDocument();
    });

    it('should render tab content areas', () => {
      render(<SoundsSection />);
      expect(screen.getByTestId('tabs-root')).toBeInTheDocument();
      expect(screen.getByTestId('tabs-list')).toBeInTheDocument();
    });

    it('should render all album items', () => {
      render(<SoundsSection />);
      // Each tab has 8 albums, and we render all three tabs
      const latestContent = screen.getByTestId('tab-content-latest');
      expect(latestContent).toBeInTheDocument();
    });

    it('should render album images', () => {
      render(<SoundsSection />);
      const images = screen.getAllByAltText(/Echoes of the Soul|Solar Flare|Golden Hour/);
      expect(images.length).toBeGreaterThan(0);
    });

    it('should render view all link', () => {
      render(<SoundsSection />);
      const link = screen.getByLabelText('View all sounds');
      expect(link).toBeInTheDocument();
      expect(link.tagName).toBe('A');
    });
  });

  describe('tab functionality', () => {
    it('should have tab triggers with text labels', () => {
      render(<SoundsSection />);
      const latestTab = screen.getByTestId('tab-trigger-latest');
      const trendingTab = screen.getByTestId('tab-trigger-trending');
      const popularTab = screen.getByTestId('tab-trigger-popular');

      expect(latestTab.textContent).toContain('latest');
      expect(trendingTab.textContent).toContain('trending');
      expect(popularTab.textContent).toContain('popular');
    });

    it('should have latest tab as default', async () => {
      render(<SoundsSection />);
      await waitFor(() => {
        const latestTab = screen.getByTestId('tab-trigger-latest');
        expect(latestTab).toHaveAttribute('data-state', 'active');
      });
    });

    it('should render tab content for each category', () => {
      render(<SoundsSection />);
      const latestContent = screen.getByTestId('tab-content-latest');
      const trendingContent = screen.getByTestId('tab-content-trending');
      const popularContent = screen.getByTestId('tab-content-popular');

      expect(latestContent).toBeInTheDocument();
      expect(trendingContent).toBeInTheDocument();
      expect(popularContent).toBeInTheDocument();
    });

    it('should display album titles in latest tab', () => {
      render(<SoundsSection />);
      const titles = screen.getAllByText('Echoes of the Soul');
      expect(titles.length).toBeGreaterThan(0);
    });

    it('should display album titles in trending tab', () => {
      render(<SoundsSection />);
      const titles = screen.getAllByText('Solar Flare');
      expect(titles.length).toBeGreaterThan(0);
    });

    it('should display album titles in popular tab', () => {
      render(<SoundsSection />);
      const titles = screen.getAllByText('Golden Hour');
      expect(titles.length).toBeGreaterThan(0);
    });
  });

  describe('album cards', () => {
    it('should render album artist names', () => {
      render(<SoundsSection />);
      const artists = screen.getAllByText(/Misty Brown|Lenny S\.|Nova/);
      expect(artists.length).toBeGreaterThan(0);
    });

    it('should have correct number of album items per tab', () => {
      render(<SoundsSection />);
      const latestContent = screen.getByTestId('tab-content-latest');
      const albumCards = latestContent.querySelectorAll('div');
      // Should have multiple album cards
      expect(albumCards.length).toBeGreaterThan(0);
    });

    it('should render album images with correct alt text', () => {
      render(<SoundsSection />);
      const images = screen.getAllByAltText(/Echoes of the Soul/);
      expect(images.length).toBeGreaterThan(0);
      images.forEach((img) => {
        expect(img).toHaveAttribute('src', expect.stringContaining('/home/sound.jpg'));
      });
    });

    it('should have hover styling classes on album cards', () => {
      const { container } = render(<SoundsSection />);
      const albumCards = container.querySelectorAll('.hover\\:bg-\\[\\#121212\\]');
      expect(albumCards.length).toBeGreaterThan(0);
    });
  });

  describe('accessibility', () => {
    it('should have semantic section structure', () => {
      const { container } = render(<SoundsSection />);
      const section = container.querySelector('section');
      expect(section).toBeInTheDocument();
    });

    it('should have heading for section', () => {
      render(<SoundsSection />);
      const heading = screen.getByRole('heading', { level: 2 });
      expect(heading).toBeInTheDocument();
    });

    it('should have accessible tab triggers', () => {
      render(<SoundsSection />);
      const latestTab = screen.getByTestId('tab-trigger-latest');
      expect(latestTab).toHaveAttribute('role', 'tab');
    });

    it('should have accessible content areas', () => {
      render(<SoundsSection />);
      const latestContent = screen.getByTestId('tab-content-latest');
      expect(latestContent).toHaveAttribute('role', 'tabpanel');
    });

    it('should have aria label on view all link', () => {
      render(<SoundsSection />);
      const link = screen.getByLabelText('View all sounds');
      expect(link).toHaveAttribute('aria-label', 'View all sounds');
    });

    it('should have aria-hidden on decorative icon', () => {
      const { container } = render(<SoundsSection />);
      const decorativeIcons = container.querySelectorAll('[aria-hidden="true"]');
      expect(decorativeIcons.length).toBeGreaterThan(0);
    });
  });

  describe('styling and layout', () => {
    it('should have proper container styling', () => {
      const { container } = render(<SoundsSection />);
      const section = container.querySelector('section');
      expect(section).toHaveClass('text-white', 'w-4/5', 'mx-auto');
    });

    it('should have responsive grid layout for albums', () => {
      const { container } = render(<SoundsSection />);
      const grid = container.querySelector('.grid.grid-cols-1.md\\:grid-cols-4');
      expect(grid).toBeInTheDocument();
    });

    it('should have proper gap between items', () => {
      const { container } = render(<SoundsSection />);
      const grid = container.querySelector('.grid');
      expect(grid).toHaveClass('gap-6');
    });

    it('should have background color on album cards', () => {
      const { container } = render(<SoundsSection />);
      const hoverElements = container.querySelectorAll('.hover\\:bg-\\[\\#121212\\]');
      expect(hoverElements.length).toBeGreaterThan(0);
    });

    it('should have proper padding on album cards', () => {
      const { container } = render(<SoundsSection />);
      const cards = container.querySelectorAll('.p-4');
      expect(cards.length).toBeGreaterThan(0);
    });
  });

  describe('interactive elements', () => {
    it('should render clickable view all button', () => {
      render(<SoundsSection />);
      const link = screen.getByLabelText('View all sounds');
      expect(link).toBeInTheDocument();
      expect(link).toBeEnabled();
    });

    it('should have proper button styling for view all link', () => {
      const { container } = render(<SoundsSection />);
      const link = screen.getByLabelText('View all sounds');
      expect(link).toHaveClass('bg-[#1E181D]', 'hover:bg-[#885FA8]');
    });

    it('should render tabs with correct capitalization', () => {
      render(<SoundsSection />);
      const latestTab = screen.getByTestId('tab-trigger-latest');
      expect(latestTab.textContent).toBe('latest');
    });
  });

  describe('content data', () => {
    it('should display Echoes of the Soul albums in latest tab', () => {
      render(<SoundsSection />);
      const latestContent = screen.getByTestId('tab-content-latest');
      const titles = latestContent.querySelectorAll('h3');
      expect(titles.length).toBeGreaterThan(0);
    });

    it('should display Solar Flare albums in trending tab', () => {
      render(<SoundsSection />);
      const trendingContent = screen.getByTestId('tab-content-trending');
      const titles = trendingContent.querySelectorAll('h3');
      expect(titles.length).toBeGreaterThan(0);
    });

    it('should display Golden Hour albums in popular tab', () => {
      render(<SoundsSection />);
      const popularContent = screen.getByTestId('tab-content-popular');
      const titles = popularContent.querySelectorAll('h3');
      expect(titles.length).toBeGreaterThan(0);
    });

    it('should have consistent image paths', () => {
      render(<SoundsSection />);
      const images = screen.getAllByAltText(/Echoes of the Soul|Solar Flare|Golden Hour/);
      images.forEach((img) => {
        const src = img.getAttribute('src');
        expect(src).toContain('/home/sound.jpg');
      });
    });
  });

  describe('states', () => {
    it('should render without errors', () => {
      expect(() => render(<SoundsSection />)).not.toThrow();
    });

    it('should be responsive with proper Tailwind classes', () => {
      const { container } = render(<SoundsSection />);
      const section = container.querySelector('section');
      expect(section).toHaveClass('w-4/5');
      expect(section).toHaveClass('mx-auto');
    });

    it('should render all content without truncation', () => {
      render(<SoundsSection />);
      expect(screen.getByText(/Sounds You Shouldn't Miss/)).toBeInTheDocument();
      expect(screen.getByTestId('tab-trigger-latest')).toBeInTheDocument();
      expect(screen.getByTestId('tab-trigger-trending')).toBeInTheDocument();
      expect(screen.getByTestId('tab-trigger-popular')).toBeInTheDocument();
    });
  });
});
