import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Home from '@/app/(home)/page';
import { describeViolations, getAxeViolations } from '@/tests/utils/axe';

vi.mock('@/components/common/home/Hero', () => ({
  default: () => <div data-testid="hero">Hero Section</div>,
}));

vi.mock('@/app/(home)/HomeSections', () => ({
  default: () => <div data-testid="home-sections">Home Sections</div>,
}));

describe('Home Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders the Hero section', () => {
    render(<Home />);

    expect(screen.getByTestId('hero')).toBeInTheDocument();
    expect(screen.getByText('Hero Section')).toBeInTheDocument();
  });

  it('renders the HomeSections component', () => {
    render(<Home />);

    expect(screen.getByTestId('home-sections')).toBeInTheDocument();
    expect(screen.getByText('Home Sections')).toBeInTheDocument();
  });

  it('renders both Hero and HomeSections in correct order', () => {
    const { container } = render(<Home />);

    const hero = screen.getByTestId('hero');
    const homeSections = screen.getByTestId('home-sections');

    expect(hero).toBeInTheDocument();
    expect(homeSections).toBeInTheDocument();

    // Hero appears before HomeSections in the DOM
    expect(hero.compareDocumentPosition(homeSections)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(<Home />);

    expect(describeViolations(await getAxeViolations(container))).toEqual([]);
  });
});
