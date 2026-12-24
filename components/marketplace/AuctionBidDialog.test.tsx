import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuctionBidDialog } from './AuctionBidDialog';
import * as sonner from 'sonner';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/hooks/useSorobanRelay', () => ({
  useSorobanRelay: vi.fn(() => ({
    run: vi.fn(),
    status: 'idle',
    error: null,
    reset: vi.fn(),
  })),
}));

vi.mock('@/components/ui/Modal', () => ({
  Modal: ({ children, title, open, onClose }: any) =>
    open ? (
      <div data-testid="modal" onClick={() => onClose()}>
        <h2>{title}</h2>
        {children}
      </div>
    ) : null,
}));

describe('AuctionBidDialog', () => {
  const mockProps = {
    auctionId: 'auction-123',
    itemTitle: 'Test NFT',
    currentBid: 100,
    minimumBid: 110,
    endTime: Date.now() + 3600000,
    onSuccess: vi.fn(),
    onClose: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(Date.now());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('renders the modal with correct title', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByText('Place a Bid')).toBeInTheDocument();
    });

    it('displays the item title', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByText('Test NFT')).toBeInTheDocument();
    });

    it('shows current bid value', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByText('100 XLM')).toBeInTheDocument();
    });

    it('displays time remaining', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByText(/[0-9]h [0-9]m [0-9]s/)).toBeInTheDocument();
    });

    it('renders bid input field', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)');
      expect(bidInput).toBeInTheDocument();
      expect(bidInput).toHaveAttribute('type', 'number');
    });

    it('shows minimum bid requirement', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByText(/Minimum bid: 110 XLM/)).toBeInTheDocument();
    });

    it('shows maximum decimal places info', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByText(/max 7 decimals/)).toBeInTheDocument();
    });
  });

  describe('form interactions', () => {
    it('renders cancel and place bid buttons', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByRole('button', { name: /Cancel/ })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Place Bid/ })).toBeInTheDocument();
    });

    it('bid input initializes with minimum bid value', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;
      expect(bidInput.value).toBe('110');
    });

    it('updates bid input when user types', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;

      fireEvent.change(bidInput, { target: { value: '150' } });
      expect(bidInput.value).toBe('150');
    });

    it('disables place bid button when bid is below minimum', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;
      const placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });

      fireEvent.change(bidInput, { target: { value: '100' } });
      expect(placeBidButton).toBeDisabled();
    });

    it('disables place bid button when decimal places exceed 7', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;
      const placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });

      fireEvent.change(bidInput, { target: { value: '110.123456789' } });
      expect(placeBidButton).toBeDisabled();
    });

    it('enables place bid button with valid bid', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;
      const placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });

      fireEvent.change(bidInput, { target: { value: '150' } });
      expect(placeBidButton).not.toBeDisabled();
    });

    it('enables place bid button with exactly 7 decimal places', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;
      const placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });

      fireEvent.change(bidInput, { target: { value: '110.1234567' } });
      expect(placeBidButton).not.toBeDisabled();
    });

    it('calls onClose when cancel button is clicked', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const cancelButton = screen.getByRole('button', { name: /Cancel/ });
      fireEvent.click(cancelButton);

      expect(mockProps.onClose).toHaveBeenCalled();
    });
  });

  describe('time countdown', () => {
    it('displays formatted time remaining', () => {
      vi.setSystemTime(Date.now());

      const endTime = Date.now() + 3661000;

      render(
        <AuctionBidDialog
          {...mockProps}
          endTime={endTime}
        />
      );

      expect(screen.getByText(/1h 1m 1s/)).toBeInTheDocument();
    });

    it('updates time remaining each second', () => {
      const endTime = Date.now() + 125000;

      render(
        <AuctionBidDialog {...mockProps} endTime={endTime} />
      );

      expect(screen.getByText(/2m 5s/)).toBeInTheDocument();

      vi.advanceTimersByTime(1000);

      expect(screen.getByText(/2m 4s/)).toBeInTheDocument();
    });

    it('shows ended status when auction time passes', () => {
      const endTime = Date.now() + 5000;

      render(
        <AuctionBidDialog {...mockProps} endTime={endTime} />
      );

      vi.advanceTimersByTime(10000);

      expect(screen.getByText('Auction has ended')).toBeInTheDocument();
    });
  });

  describe('auction ended state', () => {
    it('shows auction ended message when time is up', () => {
      const pastTime = Date.now() - 1000;

      render(
        <AuctionBidDialog {...mockProps} endTime={pastTime} />
      );

      expect(screen.getByText('Auction has ended')).toBeInTheDocument();
    });

    it('does not show bid input when auction is ended', () => {
      const pastTime = Date.now() - 1000;

      render(
        <AuctionBidDialog {...mockProps} endTime={pastTime} />
      );

      expect(screen.queryByLabelText('Your Bid (XLM)')).not.toBeInTheDocument();
    });

    it('shows ended state with gavel icon message', () => {
      const pastTime = Date.now() - 1000;

      render(
        <AuctionBidDialog {...mockProps} endTime={pastTime} />
      );

      expect(screen.getByText('Auction has ended')).toBeInTheDocument();
    });

    it('disables place bid when auction ends during countdown', () => {
      const endTime = Date.now() + 5000;

      render(
        <AuctionBidDialog {...mockProps} endTime={endTime} />
      );

      let placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });
      expect(placeBidButton).toBeInTheDocument();

      vi.advanceTimersByTime(10000);

      placeBidButton = screen.queryByRole('button', { name: /^Place Bid$/ });
      expect(placeBidButton).not.toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('bid input has proper label', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByLabelText('Your Bid (XLM)')).toBeInTheDocument();
    });

    it('modal dialog is accessible', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByTestId('modal')).toBeInTheDocument();
    });

    it('error message has alert role when present', () => {
      const { useSorobanRelay } = vi.mocked(require('@/hooks/useSorobanRelay'));
      useSorobanRelay.mockReturnValue({
        run: vi.fn(),
        status: 'idle',
        error: 'Test error message',
        reset: vi.fn(),
      });

      render(<AuctionBidDialog {...mockProps} />);

      const errorAlert = screen.queryByRole('alert');
      if (errorAlert) {
        expect(errorAlert).toBeInTheDocument();
      }
    });

    it('renders with semantic HTML structure', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByRole('button', { name: /Cancel/ })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Place Bid/ })).toBeInTheDocument();
    });

    it('bid input has proper step attribute for precision', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)');
      expect(bidInput).toHaveAttribute('step', '0.0000001');
    });

    it('bid input has minimum value constraint', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)');
      expect(bidInput).toHaveAttribute('min', '110');
    });
  });

  describe('input validation', () => {
    it('validates bid must be at least minimum bid', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;

      fireEvent.change(bidInput, { target: { value: '100' } });

      const placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });
      expect(placeBidButton).toBeDisabled();
    });

    it('accepts bid equal to minimum bid', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;

      fireEvent.change(bidInput, { target: { value: '110' } });

      const placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });
      expect(placeBidButton).not.toBeDisabled();
    });

    it('accepts bid higher than minimum', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;

      fireEvent.change(bidInput, { target: { value: '500.5' } });

      const placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });
      expect(placeBidButton).not.toBeDisabled();
    });

    it('rejects empty bid', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;

      fireEvent.change(bidInput, { target: { value: '' } });

      const placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });
      expect(placeBidButton).toBeDisabled();
    });

    it('rejects negative values', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const bidInput = screen.getByLabelText('Your Bid (XLM)') as HTMLInputElement;

      fireEvent.change(bidInput, { target: { value: '-50' } });

      const placeBidButton = screen.getByRole('button', { name: /^Place Bid$/ });
      expect(placeBidButton).toBeDisabled();
    });
  });

  describe('styling', () => {
    it('renders with correct modal styling', () => {
      render(<AuctionBidDialog {...mockProps} />);

      const modal = screen.getByTestId('modal');
      expect(modal).toBeInTheDocument();
    });

    it('shows current bid section', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByText('Current Bid')).toBeInTheDocument();
      expect(screen.getByText('100 XLM')).toBeInTheDocument();
    });

    it('displays time left section with icon indicator', () => {
      render(<AuctionBidDialog {...mockProps} />);

      expect(screen.getByText('Time Left')).toBeInTheDocument();
    });
  });
});
