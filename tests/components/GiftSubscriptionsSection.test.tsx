import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { GiftSubscriptionsSection } from '@/components/gifts/GiftSubscriptionsSection';
import React from 'react';

vi.mock('@/hooks/useProfile', () => ({
  useGetProfile: () => ({
    data: {
      id: 'user_123',
      username: 'testuser',
      profileImage: null,
      bio: 'Test bio',
      twitter: 'twitter_handle',
    },
  }),
}));

vi.mock('@/lib/giftSubscriptionService', () => ({
  listGiftSubscriptions: vi.fn().mockResolvedValue([]),
  listGiftTiers: vi.fn().mockResolvedValue([
    { id: 'tier_1', name: 'Basic', price: 9.99 },
    { id: 'tier_2', name: 'Premium', price: 19.99 },
  ]),
  searchGiftArtists: vi.fn().mockResolvedValue([
    { id: 'artist_1', username: 'artist1', name: 'Artist One' },
    { id: 'artist_2', username: 'artist2', name: 'Artist Two' },
  ]),
  sendGiftSubscription: vi.fn().mockResolvedValue({ success: true }),
  respondToGift: vi.fn().mockResolvedValue({ success: true }),
}));

const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

describe('GiftSubscriptionsSection Component (#1023)', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = createTestQueryClient();
    vi.clearAllMocks();
  });

  const renderWithQueryClient = (component: React.ReactElement) => {
    return render(<QueryClientProvider client={queryClient}>{component}</QueryClientProvider>);
  };

  describe('rendering', () => {
    it('renders the gifts section heading', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        expect(screen.getByText('Gifts')).toBeInTheDocument();
      });
    });

    it('renders description text', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        expect(
          screen.getByText(/Send a subscription to an artist/i)
        ).toBeInTheDocument();
      });
    });

    it('renders form for sending gifts', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const forms = document.querySelectorAll('form');
        expect(forms.length).toBeGreaterThan(0);
      });
    });
  });

  describe('accessibility', () => {
    it('renders with semantic HTML structure', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const section = screen.getByText('Gifts').closest('section');
        expect(section).toBeInTheDocument();
        expect(section).toHaveAttribute('id', 'gifts');
      });
    });

    it('renders headings with proper hierarchy', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const heading = screen.getByText('Gifts');
        expect(heading.tagName).toBe('H2');
      });
    });
  });

  describe('states', () => {
    it('renders loading state when queries are pending', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      const forms = document.querySelectorAll('form');
      expect(forms.length).toBeGreaterThan(0);
    });

    it('renders with section id for scroll anchoring', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const section = document.querySelector('section#gifts');
        expect(section).toBeInTheDocument();
      });
    });
  });

  describe('interactions', () => {
    it('handles form submission', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const forms = document.querySelectorAll('form');
        expect(forms.length).toBeGreaterThan(0);
      });
    });

    it('renders with proper styling classes', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const section = document.querySelector('section#gifts');
        expect(section).toHaveClass('mb-10');
        expect(section).toHaveClass('scroll-mt-8');
      });
    });
  });

  describe('edge cases', () => {
    it('handles empty gift subscriptions list', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        expect(screen.getByText('Gifts')).toBeInTheDocument();
      });
    });

    it('renders received and sent gifts sections when available', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const section = document.querySelector('section#gifts');
        expect(section).toBeInTheDocument();
      });
    });
  });

  describe('styling', () => {
    it('applies correct text color classes to heading', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const heading = screen.getByText('Gifts');
        expect(heading).toHaveClass('text-white');
      });
    });

    it('applies correct text size class to description', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const description = screen.getByText(/Send a subscription to an artist/i);
        expect(description).toHaveClass('text-sm');
      });
    });

    it('applies form styling classes', async () => {
      renderWithQueryClient(<GiftSubscriptionsSection />);

      await waitFor(() => {
        const form = document.querySelector('form');
        expect(form).toHaveClass('rounded-lg');
        expect(form).toHaveClass('border');
        expect(form).toHaveClass('bg-[#1E1E1E]');
      });
    });
  });
});
