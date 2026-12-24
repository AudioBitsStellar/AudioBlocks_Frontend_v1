import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ArtistHub from '@/app/(home)/artist-hub/page';
import { describeViolations, getAxeViolations } from '@/tests/utils/axe';

vi.mock('@/components/common/artist-hub/ArtistHubHero', () => ({
  default: () => <div data-testid="artist-hub-hero">Artist Hub Hero</div>,
}));

vi.mock('@/components/common/artist-hub/ArtistFeatures', () => ({
  default: () => <div data-testid="artist-features">Artist Features</div>,
}));

vi.mock('@/components/common/artist-hub/ArtistUpgrade', () => ({
  default: () => <div data-testid="artist-upgrade">Artist Upgrade</div>,
}));

describe('ArtistHub Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders the ArtistHubHero component', () => {
    render(<ArtistHub />);

    expect(screen.getByTestId('artist-hub-hero')).toBeInTheDocument();
    expect(screen.getByText('Artist Hub Hero')).toBeInTheDocument();
  });

  it('renders the ArtistFeatures component', () => {
    render(<ArtistHub />);

    expect(screen.getByTestId('artist-features')).toBeInTheDocument();
    expect(screen.getByText('Artist Features')).toBeInTheDocument();
  });

  it('renders the ArtistUpgrade component', () => {
    render(<ArtistHub />);

    expect(screen.getByTestId('artist-upgrade')).toBeInTheDocument();
    expect(screen.getByText('Artist Upgrade')).toBeInTheDocument();
  });

  it('renders all three components in correct order', () => {
    render(<ArtistHub />);

    const hero = screen.getByTestId('artist-hub-hero');
    const features = screen.getByTestId('artist-features');
    const upgrade = screen.getByTestId('artist-upgrade');

    expect(hero).toBeInTheDocument();
    expect(features).toBeInTheDocument();
    expect(upgrade).toBeInTheDocument();

    // Components appear in the correct order
    expect(hero.compareDocumentPosition(features)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(features.compareDocumentPosition(upgrade)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('has correct heading structure', () => {
    render(<ArtistHub />);

    // The page should have proper heading hierarchy
    const headings = screen.getAllByRole('heading');
    expect(headings.length).toBeGreaterThan(0);
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(<ArtistHub />);

    expect(describeViolations(await getAxeViolations(container))).toEqual([]);
  });
});
