import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import HowItWorks from '@/components/common/home/HowItWorks';

describe('HowItWorks (#1017)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Section Structure', () => {
    it('renders the main section with proper aria-label', () => {
      render(<HowItWorks />);
      const section = screen.getByRole('region', { name: 'How it works' });
      expect(section).toBeInTheDocument();
    });

    it('renders the heading with correct id', () => {
      render(<HowItWorks />);
      const heading = screen.getByRole('heading', { name: /how it works/i });
      expect(heading).toHaveAttribute('id', 'how-it-works-heading');
    });

    it('renders the subtitle describing the section', () => {
      render(<HowItWorks />);
      expect(
        screen.getByText(
          'Discover how AudioBlocks connects artists and listeners through a seamless streaming and earning experience.'
        )
      ).toBeInTheDocument();
    });
  });

  describe('Listeners Card', () => {
    it('renders listeners section heading', () => {
      render(<HowItWorks />);
      expect(screen.getByRole('heading', { name: 'Listeners' })).toBeInTheDocument();
    });

    it('renders listeners description', () => {
      render(<HowItWorks />);
      expect(
        screen.getByText(
          'Unlock a whole new way to enjoy music. From seamless listening to earning while you stream'
        )
      ).toBeInTheDocument();
    });

    it('renders all listener features', () => {
      render(<HowItWorks />);
      expect(screen.getByText('Discover New Music')).toBeInTheDocument();
      expect(screen.getByText('Stream Without Disruption')).toBeInTheDocument();
      expect(screen.getByText('Earn as You Listen')).toBeInTheDocument();
      expect(screen.getByText('Support Artists Directly')).toBeInTheDocument();
    });

    it('renders listener feature descriptions', () => {
      render(<HowItWorks />);
      expect(
        screen.getByText('Find underground gems and fresh tracks from emerging African artists.')
      ).toBeInTheDocument();
      expect(
        screen.getByText('Ad-free, high-quality music streaming designed for music lovers.')
      ).toBeInTheDocument();
      expect(
        screen.getByText('Collect points and rewards by engaging with tracks.')
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'Tip your favorite creators or buy digital merch to help them grow.'
        )
      ).toBeInTheDocument();
    });

    it('renders listener features as list items', () => {
      render(<HowItWorks />);
      const listItems = screen.getAllByRole('listitem');
      expect(listItems.length).toBeGreaterThanOrEqual(4);
    });
  });

  describe('Artists Card', () => {
    it('renders artists section heading', () => {
      render(<HowItWorks />);
      expect(screen.getByRole('heading', { name: 'Artists' })).toBeInTheDocument();
    });

    it('renders artists description', () => {
      render(<HowItWorks />);
      expect(
        screen.getByText(
          'Grow your art, reach new fans, and get paid fairly. AudioBlocks empowers the next wave of African music creators.'
        )
      ).toBeInTheDocument();
    });

    it('renders artists section with learn more button', () => {
      render(<HowItWorks />);
      const learnMoreButton = screen.getByLabelText(
        'Learn more about AudioBlocks for Artists'
      );
      expect(learnMoreButton).toBeInTheDocument();
    });

    it('renders all artist features', () => {
      render(<HowItWorks />);
      expect(screen.getByText('Upload and Share Your Music')).toBeInTheDocument();
      expect(screen.getByText('Earn with Every Stream')).toBeInTheDocument();
      expect(screen.getByText('Sell Digital Merch & NFTs')).toBeInTheDocument();
      expect(screen.getByText('Get Discovered & Funded')).toBeInTheDocument();
    });

    it('renders artist feature descriptions', () => {
      render(<HowItWorks />);
      expect(
        screen.getByText(
          'Easily publish your tracks to reach a growing community of listeners.'
        )
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'Get paid fairly through streaming, tips, subscriptions, and fan support.'
        )
      ).toBeInTheDocument();
      expect(
        screen.getByText('Create your digital storefront to sell exclusive tracks, collectibles, and more.')
      ).toBeInTheDocument();
      expect(
        screen.getByText('Join to gain visibility to grow your reach.')
      ).toBeInTheDocument();
    });
  });

  describe('Feature Items', () => {
    it('features have border styling', () => {
      const { container } = render(<HowItWorks />);
      const featureItems = container.querySelectorAll('li');
      featureItems.forEach((item) => {
        expect(item).toHaveClass('border');
      });
    });

    it('features have hover border effect', () => {
      const { container } = render(<HowItWorks />);
      const featureItems = container.querySelectorAll('li');
      featureItems.forEach((item) => {
        expect(item.className).toMatch(/hover:border/);
      });
    });

    it('renders icons for each feature', () => {
      const { container } = render(<HowItWorks />);
      const icons = container.querySelectorAll('svg');
      expect(icons.length).toBeGreaterThan(0);
    });

    it('feature titles are semibold', () => {
      render(<HowItWorks />);
      const title = screen.getByText('Discover New Music');
      expect(title).toHaveClass('font-semibold');
    });

    it('feature descriptions are smaller text', () => {
      render(<HowItWorks />);
      const description = screen.getByText(
        'Find underground gems and fresh tracks from emerging African artists.'
      );
      expect(description).toHaveClass('text-[10px]');
    });
  });

  describe('Accessibility', () => {
    it('section has semantic role and aria-label', () => {
      render(<HowItWorks />);
      const section = screen.getByRole('region');
      expect(section).toHaveAttribute('aria-labelledby', 'how-it-works-heading');
    });

    it('heading is properly associated with section', () => {
      render(<HowItWorks />);
      const heading = screen.getByRole('heading', { name: /how it works/i });
      expect(heading).toHaveAttribute('id', 'how-it-works-heading');
    });

    it('learn more button has descriptive aria-label', () => {
      render(<HowItWorks />);
      const button = screen.getByLabelText('Learn more about AudioBlocks for Artists');
      expect(button).toHaveAttribute('aria-label');
    });

    it('learn more button has focus-visible ring styling', () => {
      render(<HowItWorks />);
      const button = screen.getByLabelText('Learn more about AudioBlocks for Artists');
      expect(button.className).toMatch(/focus-visible:ring/);
    });

    it('icons are properly hidden from screen readers', () => {
      render(<HowItWorks />);
      const icons = screen.getAllByRole('img', { hidden: true });
      expect(icons.length).toBeGreaterThan(0);
    });

    it('list items are properly marked up', () => {
      render(<HowItWorks />);
      const lists = screen.getAllByRole('list');
      expect(lists.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Visual Layout', () => {
    it('renders two-column grid on desktop', () => {
      const { container } = render(<HowItWorks />);
      const grid = container.querySelector('.grid');
      expect(grid).toHaveClass('md:grid-cols-2');
    });

    it('renders single column on mobile', () => {
      const { container } = render(<HowItWorks />);
      const grid = container.querySelector('.grid');
      expect(grid).toHaveClass('grid-cols-1');
    });

    it('applies correct max-width to content', () => {
      const { container } = render(<HowItWorks />);
      const contentArea = container.querySelector('.max-w-6xl');
      expect(contentArea).toBeInTheDocument();
    });

    it('applies correct width constraints', () => {
      const { container } = render(<HowItWorks />);
      const widthContainer = container.querySelector('.w-4\\/5');
      expect(widthContainer).toBeInTheDocument();
    });

    it('centers content with auto margin', () => {
      const { container } = render(<HowItWorks />);
      const centered = container.querySelector('.m-auto');
      expect(centered).toBeInTheDocument();
    });
  });

  describe('Typography', () => {
    it('main heading has poppins font', () => {
      render(<HowItWorks />);
      const heading = screen.getByRole('heading', { name: /how it works/i });
      expect(heading.className).toMatch(/font-poppins/);
    });

    it('main heading has correct size on desktop', () => {
      render(<HowItWorks />);
      const heading = screen.getByRole('heading', { name: /how it works/i });
      expect(heading.className).toMatch(/md:text-4xl/);
    });

    it('applies text-white to main content', () => {
      const { container } = render(<HowItWorks />);
      const section = container.querySelector('section');
      expect(section).toHaveClass('text-white');
    });
  });

  describe('Cards Styling', () => {
    it('listeners card has border styling', () => {
      const { container } = render(<HowItWorks />);
      const cards = container.querySelectorAll('.rounded-2xl');
      expect(cards.length).toBeGreaterThanOrEqual(2);
    });

    it('cards have padding', () => {
      const { container } = render(<HowItWorks />);
      const cards = container.querySelectorAll('.rounded-2xl');
      cards.forEach((card) => {
        expect(card).toHaveClass('p-6');
      });
    });

    it('cards have relative positioning for effects', () => {
      const { container } = render(<HowItWorks />);
      const cards = container.querySelectorAll('.rounded-2xl');
      cards.forEach((card) => {
        expect(card).toHaveClass('relative');
      });
    });
  });

  describe('Interactivity', () => {
    it('learn more button is clickable', async () => {
      const user = userEvent.setup();
      render(<HowItWorks />);
      const button = screen.getByLabelText('Learn more about AudioBlocks for Artists');
      await user.click(button);
    });

    it('feature items respond to hover', () => {
      const { container } = render(<HowItWorks />);
      const featureItems = container.querySelectorAll('li');
      featureItems.forEach((item) => {
        expect(item.className).toMatch(/hover:/);
      });
    });
  });

  describe('Responsive Behavior', () => {
    it('grid has gap spacing', () => {
      const { container } = render(<HowItWorks />);
      const grid = container.querySelector('.grid');
      expect(grid).toHaveClass('gap-8');
    });

    it('applies padding for spacing', () => {
      const { container } = render(<HowItWorks />);
      const section = container.querySelector('section');
      expect(section).toHaveClass('py-15');
    });
  });

  describe('Complete Rendering', () => {
    it('renders without errors', () => {
      expect(() => render(<HowItWorks />)).not.toThrow();
    });

    it('renders all expected sections', () => {
      render(<HowItWorks />);
      expect(screen.getByRole('region')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Listeners' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Artists' })).toBeInTheDocument();
    });
  });
});
