import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NftCollectionFilters } from '@/components/marketplace/NftCollectionFilters';

describe('NftCollectionFilters (#1030)', () => {
  const defaultProps = {
    fontClass: 'font-primary',
    search: '',
    onSearchChange: vi.fn(),
    activeTab: 'All',
    tabs: ['All', 'Music', 'Art', 'Collectibles'],
    onTabChange: vi.fn(),
    priceMin: '',
    onPriceMinChange: vi.fn(),
    priceMax: '',
    onPriceMaxChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders heading with Trending NFT Collections', () => {
    render(<NftCollectionFilters {...defaultProps} />);
    expect(screen.getByText(/trending/i)).toBeInTheDocument();
    expect(screen.getByText(/nft/i)).toBeInTheDocument();
  });

  it('renders search input with correct placeholder', () => {
    render(<NftCollectionFilters {...defaultProps} />);
    const searchInput = screen.getByPlaceholderText('Search by artist or title...');
    expect(searchInput).toBeInTheDocument();
    expect(searchInput).toHaveAttribute('type', 'text');
  });

  it('calls onSearchChange when search input changes', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();

    render(<NftCollectionFilters {...defaultProps} onSearchChange={onSearchChange} />);

    const searchInput = screen.getByPlaceholderText('Search by artist or title...');
    await user.type(searchInput, 'my search');

    expect(onSearchChange).toHaveBeenCalledWith('m');
    expect(onSearchChange).toHaveBeenCalledWith('my search');
  });

  it('renders all tabs', () => {
    render(<NftCollectionFilters {...defaultProps} />);

    defaultProps.tabs.forEach((tab) => {
      expect(screen.getByRole('button', { name: tab })).toBeInTheDocument();
    });
  });

  it('highlights active tab', () => {
    render(<NftCollectionFilters {...defaultProps} activeTab="Music" />);

    const musicTab = screen.getByRole('button', { name: 'Music' });
    expect(musicTab.className).toContain('bg-brand');
    expect(musicTab.className).toContain('text-white');
  });

  it('applies different styling for inactive tabs', () => {
    render(<NftCollectionFilters {...defaultProps} activeTab="Music" />);

    const artTab = screen.getByRole('button', { name: 'Art' });
    expect(artTab.className).toContain('bg-surface');
    expect(artTab.className).toContain('text-on-muted');
  });

  it('calls onTabChange when tab is clicked', async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();

    render(<NftCollectionFilters {...defaultProps} onTabChange={onTabChange} />);

    await user.click(screen.getByRole('button', { name: 'Music' }));
    expect(onTabChange).toHaveBeenCalledWith('Music');
  });

  it('renders price filter inputs', () => {
    render(<NftCollectionFilters {...defaultProps} />);

    const minInput = screen.getByPlaceholderText('Min');
    const maxInput = screen.getByPlaceholderText('Max');

    expect(minInput).toBeInTheDocument();
    expect(maxInput).toBeInTheDocument();
  });

  it('renders price label', () => {
    render(<NftCollectionFilters {...defaultProps} />);
    expect(screen.getByText('Price:')).toBeInTheDocument();
  });

  it('renders ETH unit label', () => {
    render(<NftCollectionFilters {...defaultProps} />);
    expect(screen.getByText('ETH')).toBeInTheDocument();
  });

  it('calls onPriceMinChange when minimum price changes', async () => {
    const user = userEvent.setup();
    const onPriceMinChange = vi.fn();

    render(<NftCollectionFilters {...defaultProps} onPriceMinChange={onPriceMinChange} />);

    const minInput = screen.getByPlaceholderText('Min');
    await user.type(minInput, '0.5');

    expect(onPriceMinChange).toHaveBeenCalledWith('0');
    expect(onPriceMinChange).toHaveBeenCalledWith('0.5');
  });

  it('calls onPriceMaxChange when maximum price changes', async () => {
    const user = userEvent.setup();
    const onPriceMaxChange = vi.fn();

    render(<NftCollectionFilters {...defaultProps} onPriceMaxChange={onPriceMaxChange} />);

    const maxInput = screen.getByPlaceholderText('Max');
    await user.type(maxInput, '10');

    expect(onPriceMaxChange).toHaveBeenCalledWith('1');
    expect(onPriceMaxChange).toHaveBeenCalledWith('10');
  });

  it('displays current search value', () => {
    render(<NftCollectionFilters {...defaultProps} search="bitcoin" />);

    const searchInput = screen.getByPlaceholderText('Search by artist or title...') as HTMLInputElement;
    expect(searchInput.value).toBe('bitcoin');
  });

  it('displays current price min value', () => {
    render(<NftCollectionFilters {...defaultProps} priceMin="1.5" />);

    const minInput = screen.getByPlaceholderText('Min') as HTMLInputElement;
    expect(minInput.value).toBe('1.5');
  });

  it('displays current price max value', () => {
    render(<NftCollectionFilters {...defaultProps} priceMax="50" />);

    const maxInput = screen.getByPlaceholderText('Max') as HTMLInputElement;
    expect(maxInput.value).toBe('50');
  });

  it('price inputs have correct attributes', () => {
    render(<NftCollectionFilters {...defaultProps} />);

    const minInput = screen.getByPlaceholderText('Min');
    const maxInput = screen.getByPlaceholderText('Max');

    expect(minInput).toHaveAttribute('type', 'number');
    expect(minInput).toHaveAttribute('min', '0');
    expect(minInput).toHaveAttribute('step', '0.1');

    expect(maxInput).toHaveAttribute('type', 'number');
    expect(maxInput).toHaveAttribute('min', '0');
    expect(maxInput).toHaveAttribute('step', '0.1');
  });

  it('renders with custom font class', () => {
    const customFontClass = 'font-custom-serif';
    const { container } = render(<NftCollectionFilters {...defaultProps} fontClass={customFontClass} />);

    const heading = container.querySelector('h1');
    expect(heading?.className).toContain(customFontClass);
  });

  it('applies correct styling to heading', () => {
    const { container } = render(<NftCollectionFilters {...defaultProps} />);

    const heading = container.querySelector('h1');
    expect(heading?.className).toContain('text-3xl');
    expect(heading?.className).toContain('font-semibold');
    expect(heading?.className).toContain('capitalize');
  });

  it('search input has accessibility label', () => {
    render(<NftCollectionFilters {...defaultProps} />);

    const searchInput = screen.getByRole('textbox', { name: 'Search NFT collections' });
    expect(searchInput).toBeInTheDocument();
  });

  it('price inputs have accessibility labels', () => {
    render(<NftCollectionFilters {...defaultProps} />);

    expect(screen.getByRole('spinbutton', { name: 'Minimum price in ETH' })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Maximum price in ETH' })).toBeInTheDocument();
  });

  it('supports keyboard navigation through tabs', async () => {
    const user = userEvent.setup();
    render(<NftCollectionFilters {...defaultProps} />);

    await user.tab();
    const focusedElement = document.activeElement;
    expect(focusedElement).toBeInstanceOf(HTMLButtonElement);
  });

  it('applies focus ring styling to price inputs', () => {
    const { container } = render(<NftCollectionFilters {...defaultProps} />);

    const inputs = container.querySelectorAll('input[type="number"]');
    inputs.forEach((input) => {
      expect(input.className).toContain('focus:ring-brand');
    });
  });

  it('renders tabs as buttons', () => {
    render(<NftCollectionFilters {...defaultProps} />);

    const tabs = screen.getAllByRole('button');
    expect(tabs.length).toBeGreaterThanOrEqual(defaultProps.tabs.length);
  });

  it('price filter section is accessible', () => {
    render(<NftCollectionFilters {...defaultProps} />);

    const priceLabel = screen.getByText('Price:');
    expect(priceLabel).toBeInTheDocument();
  });
});
