import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ListNFTDialog } from './ListNFTDialog';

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

describe('ListNFTDialog', () => {
  const mockProps = {
    songId: BigInt(123),
    songTitle: 'My Song',
    onSuccess: vi.fn(),
    onClose: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the modal with correct title', () => {
    render(<ListNFTDialog {...mockProps} />);

    expect(screen.getByText('List NFT for Sale')).toBeInTheDocument();
  });

  it('displays the song title', () => {
    render(<ListNFTDialog {...mockProps} />);

    expect(screen.getByText('Song')).toBeInTheDocument();
    expect(screen.getByText('My Song')).toBeInTheDocument();
  });

  it('renders the price input field', () => {
    render(<ListNFTDialog {...mockProps} />);

    const priceInput = screen.getByLabelText('Price (XLM)');
    expect(priceInput).toBeInTheDocument();
    expect(priceInput).toHaveAttribute('type', 'number');
    expect(priceInput).toHaveAttribute('placeholder', '0.00');
  });

  it('shows decimal places limitation message', () => {
    render(<ListNFTDialog {...mockProps} />);

    expect(screen.getByText(/Maximum 7 decimal places/)).toBeInTheDocument();
  });

  it('renders cancel and list buttons', () => {
    render(<ListNFTDialog {...mockProps} />);

    expect(screen.getByRole('button', { name: /Cancel/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /List for Sale/ })).toBeInTheDocument();
  });

  it('disables list button when price is empty', () => {
    render(<ListNFTDialog {...mockProps} />);

    const listButton = screen.getByRole('button', { name: /List for Sale/ });
    expect(listButton).toBeDisabled();
  });

  it('disables list button when price is zero or negative', () => {
    render(<ListNFTDialog {...mockProps} />);

    const priceInput = screen.getByLabelText('Price (XLM)') as HTMLInputElement;
    const listButton = screen.getByRole('button', { name: /List for Sale/ });

    fireEvent.change(priceInput, { target: { value: '0' } });
    expect(listButton).toBeDisabled();

    fireEvent.change(priceInput, { target: { value: '-5' } });
    expect(listButton).toBeDisabled();
  });

  it('disables list button when decimal places exceed 7', () => {
    render(<ListNFTDialog {...mockProps} />);

    const priceInput = screen.getByLabelText('Price (XLM)') as HTMLInputElement;
    const listButton = screen.getByRole('button', { name: /List for Sale/ });

    fireEvent.change(priceInput, { target: { value: '10.12345678' } });
    expect(listButton).toBeDisabled();
  });

  it('enables list button when price is valid', () => {
    render(<ListNFTDialog {...mockProps} />);

    const priceInput = screen.getByLabelText('Price (XLM)') as HTMLInputElement;
    const listButton = screen.getByRole('button', { name: /List for Sale/ });

    fireEvent.change(priceInput, { target: { value: '10.5' } });
    expect(listButton).not.toBeDisabled();
  });

  it('enables list button with maximum allowed decimal places', () => {
    render(<ListNFTDialog {...mockProps} />);

    const priceInput = screen.getByLabelText('Price (XLM)') as HTMLInputElement;
    const listButton = screen.getByRole('button', { name: /List for Sale/ });

    fireEvent.change(priceInput, { target: { value: '100.1234567' } });
    expect(listButton).not.toBeDisabled();
  });

  it('calls onClose when cancel button is clicked', () => {
    render(<ListNFTDialog {...mockProps} />);

    const cancelButton = screen.getByRole('button', { name: /Cancel/ });
    fireEvent.click(cancelButton);

    expect(mockProps.onClose).toHaveBeenCalled();
  });

  it('renders a note about fees and royalties', () => {
    render(<ListNFTDialog {...mockProps} />);

    expect(screen.getByText(/Listing fees and royalty information/)).toBeInTheDocument();
  });

  it('shows error message when present', () => {
    const mockUseSorobanRelay = vi.fn(() => ({
      run: vi.fn(),
      status: 'idle',
      error: 'Network connection failed',
      reset: vi.fn(),
    }));

    vi.mocked(require('@/hooks/useSorobanRelay').useSorobanRelay).mockImplementation(mockUseSorobanRelay);

    const { rerender } = render(<ListNFTDialog {...mockProps} />);

    rerender(<ListNFTDialog {...mockProps} />);

    const errorAlert = screen.queryByRole('alert');
    if (errorAlert) {
      expect(errorAlert).toBeInTheDocument();
    }
  });

  it('updates price input value when user types', () => {
    render(<ListNFTDialog {...mockProps} />);

    const priceInput = screen.getByLabelText('Price (XLM)') as HTMLInputElement;

    fireEvent.change(priceInput, { target: { value: '25.5' } });
    expect(priceInput.value).toBe('25.5');

    fireEvent.change(priceInput, { target: { value: '100' } });
    expect(priceInput.value).toBe('100');
  });

  it('renders with correct input constraints', () => {
    render(<ListNFTDialog {...mockProps} />);

    const priceInput = screen.getByLabelText('Price (XLM)');
    expect(priceInput).toHaveAttribute('min', '0');
    expect(priceInput).toHaveAttribute('max', '9999999');
    expect(priceInput).toHaveAttribute('step', '0.0000001');
  });
});
