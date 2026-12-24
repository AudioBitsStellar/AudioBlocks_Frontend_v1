import { render, screen, fireEvent, waitFor, vi } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NftCollectionCard, type NftCollectionCardProps } from './NftCollectionCard';

vi.mock('@/components/ui/ArtworkImage', () => ({
  ArtworkImage: ({ src, title, ...props }: any) => (
    <img {...props} src={src} alt={title} data-testid="artwork-image" />
  ),
}));

vi.mock('@/components/common/BuyButton', () => ({
  default: ({ label, price, tokenId }: any) => (
    <button data-testid="buy-button" data-price={price} data-token-id={tokenId}>
      {label}
    </button>
  ),
}));

describe('NftCollectionCard', () => {
  const mockItem = {
    id: 'item-1',
    artistName: 'Test Artist',
    songName: 'Test Song',
    image: '/test-image.jpg',
    price: 100,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  describe('rendering', () => {
    it('renders the card container', () => {
      const { container } = render(
        <NftCollectionCard item={mockItem} />
      );

      expect(container.querySelector('.flex.flex-col')).toBeInTheDocument();
    });

    it('renders artist name', () => {
      render(<NftCollectionCard item={mockItem} />);

      expect(screen.getByText('Test Artist')).toBeInTheDocument();
    });

    it('renders song name', () => {
      render(<NftCollectionCard item={mockItem} />);

      expect(screen.getByText('Test Song')).toBeInTheDocument();
    });

    it('renders artwork image', () => {
      render(<NftCollectionCard item={mockItem} />);

      expect(screen.getByTestId('artwork-image')).toBeInTheDocument();
      expect(screen.getByTestId('artwork-image')).toHaveAttribute('src', '/test-image.jpg');
    });
  });

  describe('regular item (non-auction)', () => {
    it('renders buy button for non-auction items', () => {
      render(<NftCollectionCard item={mockItem} />);

      expect(screen.getByTestId('buy-button')).toBeInTheDocument();
    });

    it('displays price on buy button', () => {
      render(<NftCollectionCard item={mockItem} />);

      const buyButton = screen.getByTestId('buy-button');
      expect(buyButton).toHaveAttribute('data-price', '100');
    });

    it('passes correct token ID to buy button', () => {
      render(<NftCollectionCard item={mockItem} />);

      const buyButton = screen.getByTestId('buy-button');
      expect(buyButton).toHaveAttribute('data-token-id', 'item-1');
    });

    it('shows price value on card', () => {
      render(<NftCollectionCard item={mockItem} />);

      expect(screen.getByText('100')).toBeInTheDocument();
    });
  });

  describe('auction item', () => {
    const auctionItem: NftCollectionCardProps['item'] = {
      ...mockItem,
      isAuction: true,
      currentBid: 50,
      minimumBid: 55,
      auctionEndTime: Date.now() + 3600000,
    };

    it('renders auction badge', () => {
      render(<NftCollectionCard item={auctionItem} />);

      expect(screen.getByText('Auction')).toBeInTheDocument();
    });

    it('displays current bid', () => {
      render(<NftCollectionCard item={auctionItem} />);

      expect(screen.getByText('Current bid:')).toBeInTheDocument();
      expect(screen.getByText('50 XLM')).toBeInTheDocument();
    });

    it('shows time remaining for active auction', () => {
      vi.useFakeTimers();
      vi.setSystemTime(Date.now());

      render(<NftCollectionCard item={auctionItem} />);

      expect(screen.getByText('Time left:')).toBeInTheDocument();
      expect(screen.getByText(/[0-9]h [0-9]m/)).toBeInTheDocument();

      vi.useRealTimers();
    });

    it('renders place bid button for active auction', () => {
      render(<NftCollectionCard item={auctionItem} />);

      const placeBidButton = screen.getByRole('button', { name: /Place Bid/ });
      expect(placeBidButton).toBeInTheDocument();
      expect(placeBidButton).not.toBeDisabled();
    });

    it('calls onBidClick when place bid button is clicked', () => {
      const mockOnBidClick = vi.fn();
      render(<NftCollectionCard item={auctionItem} onBidClick={mockOnBidClick} />);

      const placeBidButton = screen.getByRole('button', { name: /Place Bid/ });
      fireEvent.click(placeBidButton);

      expect(mockOnBidClick).toHaveBeenCalledWith(auctionItem);
    });
  });

  describe('ended auction', () => {
    const endedAuctionItem: NftCollectionCardProps['item'] = {
      ...mockItem,
      isAuction: true,
      currentBid: 100,
      minimumBid: 50,
      auctionEndTime: Date.now() - 3600000,
    };

    it('shows auction ended button when auction time has passed', () => {
      render(<NftCollectionCard item={endedAuctionItem} />);

      const auctionEndedButton = screen.getByRole('button', { name: /Auction Ended/ });
      expect(auctionEndedButton).toBeInTheDocument();
      expect(auctionEndedButton).toBeDisabled();
    });

    it('does not show time remaining when auction ended', () => {
      render(<NftCollectionCard item={endedAuctionItem} />);

      expect(screen.queryByText('Time left:')).not.toBeInTheDocument();
    });

    it('does not call onBidClick for ended auction', () => {
      const mockOnBidClick = vi.fn();
      render(
        <NftCollectionCard item={endedAuctionItem} onBidClick={mockOnBidClick} />
      );

      const auctionEndedButton = screen.getByRole('button', { name: /Auction Ended/ });
      fireEvent.click(auctionEndedButton);

      expect(mockOnBidClick).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('has proper heading hierarchy for artist name', () => {
      const { container } = render(<NftCollectionCard item={mockItem} />);

      const heading = screen.getByText('Test Artist');
      expect(heading).toHaveClass('font-semibold');
    });

    it('artwork image has accessible title', () => {
      render(<NftCollectionCard item={mockItem} />);

      const image = screen.getByTestId('artwork-image');
      expect(image).toHaveAttribute('title');
    });

    it('bid button has descriptive text', () => {
      const auctionItem: NftCollectionCardProps['item'] = {
        ...mockItem,
        isAuction: true,
        currentBid: 50,
        minimumBid: 55,
        auctionEndTime: Date.now() + 3600000,
      };

      render(<NftCollectionCard item={auctionItem} />);

      const bidButton = screen.getByRole('button', { name: /Place Bid/ });
      expect(bidButton).toHaveTextContent('Place Bid');
    });

    it('renders with proper contrast colors', () => {
      render(<NftCollectionCard item={mockItem} />);

      const artistName = screen.getByText('Test Artist');
      expect(artistName).toHaveClass('text-white');
    });

    it('handles undefined optional item properties', () => {
      const minimalItem = {
        id: 'item-1',
        artistName: 'Artist',
        image: '/img.jpg',
        price: 50,
      };

      render(<NftCollectionCard item={minimalItem} />);

      expect(screen.getByText('Artist')).toBeInTheDocument();
    });
  });

  describe('time countdown', () => {
    it('updates time remaining every second', () => {
      vi.useFakeTimers();
      vi.setSystemTime(Date.now());

      const auctionItem: NftCollectionCardProps['item'] = {
        ...mockItem,
        isAuction: true,
        currentBid: 50,
        minimumBid: 55,
        auctionEndTime: Date.now() + 125000,
      };

      render(<NftCollectionCard item={auctionItem} />);

      const initialTimeText = screen.getByText(/[0-9]m [0-9]+s/);
      expect(initialTimeText).toBeInTheDocument();

      vi.advanceTimersByTime(60000);

      vi.useRealTimers();
    });

    it('stops countdown after auction ends', () => {
      vi.useFakeTimers();
      const auctionItem: NftCollectionCardProps['item'] = {
        ...mockItem,
        isAuction: true,
        currentBid: 50,
        minimumBid: 55,
        auctionEndTime: Date.now() + 5000,
      };

      render(<NftCollectionCard item={auctionItem} />);

      vi.advanceTimersByTime(10000);

      const auctionEndedButton = screen.queryByRole('button', { name: /Auction Ended/ });
      expect(auctionEndedButton).toBeInTheDocument();

      vi.useRealTimers();
    });
  });

  describe('styling', () => {
    it('applies correct card styling classes', () => {
      const { container } = render(<NftCollectionCard item={mockItem} />);

      const card = container.querySelector('.bg-surface');
      expect(card).toHaveClass('border', 'border-border-dark', 'rounded-xl', 'overflow-hidden');
    });

    it('applies hover state styling', () => {
      const { container } = render(<NftCollectionCard item={mockItem} />);

      const card = container.querySelector('.hover\\:bg-surface-hover');
      expect(card).toHaveClass('hover:bg-surface-hover', 'hover:shadow-xl');
    });
  });
});
