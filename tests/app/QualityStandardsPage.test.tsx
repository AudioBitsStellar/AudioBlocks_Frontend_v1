import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import QualityStandardsPage from '@/app/(home)/quality-standards/page';
import { describeViolations, getAxeViolations } from '@/tests/utils/axe';

vi.mock('@/components/common/quality-standards/QualityStandardsHero', () => ({
  default: () => <div data-testid="quality-standards-hero">Quality Standards Hero</div>,
}));

vi.mock('@/components/common/quality-standards/QualityStandardsCriteria', () => ({
  default: () => <div data-testid="quality-standards-criteria">Quality Standards Criteria</div>,
}));

describe('QualityStandardsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders the QualityStandardsHero component', () => {
    render(<QualityStandardsPage />);

    expect(screen.getByTestId('quality-standards-hero')).toBeInTheDocument();
    expect(screen.getByText('Quality Standards Hero')).toBeInTheDocument();
  });

  it('renders the QualityStandardsCriteria component', () => {
    render(<QualityStandardsPage />);

    expect(screen.getByTestId('quality-standards-criteria')).toBeInTheDocument();
    expect(screen.getByText('Quality Standards Criteria')).toBeInTheDocument();
  });

  it('renders both components in correct order', () => {
    render(<QualityStandardsPage />);

    const hero = screen.getByTestId('quality-standards-hero');
    const criteria = screen.getByTestId('quality-standards-criteria');

    expect(hero).toBeInTheDocument();
    expect(criteria).toBeInTheDocument();

    // Hero appears before Criteria in the DOM
    expect(hero.compareDocumentPosition(criteria)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('has correct heading structure', () => {
    render(<QualityStandardsPage />);

    // The page should have proper heading hierarchy
    const headings = screen.getAllByRole('heading');
    expect(headings.length).toBeGreaterThan(0);
  });

  it('renders with key content sections', () => {
    const { container } = render(<QualityStandardsPage />);

    // Verify the page structure has content
    expect(container.firstChild).toBeInTheDocument();
    expect(container.querySelectorAll('[data-testid^="quality-standards"]')).toHaveLength(2);
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(<QualityStandardsPage />);

    expect(describeViolations(await getAxeViolations(container))).toEqual([]);
  });
});
