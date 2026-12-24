import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RefundPolicyPage, { metadata } from '@/app/(home)/refund-policy/page';
import { describeViolations, getAxeViolations } from '@/tests/utils/axe';

const SECTION_HEADINGS = [
  'What you are buying',
  'When a refund is available',
  'When a refund is not available',
  'How to request a refund',
  'Artist and collective payouts',
];

describe('RefundPolicyPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exports SEO metadata that matches the page content', () => {
    expect(metadata.title).toBe('Refund Policy | AudioBlocks');
    expect(metadata.description).toMatch(/refund/i);
    expect(metadata.openGraph).toMatchObject({
      title: metadata.title,
      description: metadata.description,
      type: 'website',
    });
  });

  it('renders a single h1 followed by every policy section as an h2', () => {
    render(<RefundPolicyPage />);

    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent('Refund Policy');

    const h2s = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(h2s).toEqual(SECTION_HEADINGS);
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  it('renders the page as an article with a last-updated date', () => {
    render(<RefundPolicyPage />);

    const article = screen.getByRole('article');
    expect(within(article).getByText(/Last updated: \d{4}-\d{2}-\d{2}/)).toBeInTheDocument();
  });

  it('lists the cases where a refund is and is not available', () => {
    render(<RefundPolicyPage />);

    const lists = screen.getAllByRole('list');
    expect(lists).toHaveLength(2);
    expect(within(lists[0]).getAllByRole('listitem')).toHaveLength(3);
    expect(within(lists[0]).getByText('Failed or duplicate transaction.')).toBeInTheDocument();
    expect(within(lists[1]).getAllByRole('listitem')).toHaveLength(4);
    expect(within(lists[1]).getByText(/simply changed your mind/)).toBeInTheDocument();
  });

  it('tells users how to request a refund, with a working support email link', () => {
    render(<RefundPolicyPage />);

    const link = screen.getByRole('link', { name: 'support@audioblocks.app' });
    expect(link).toHaveAttribute('href', 'mailto:support@audioblocks.app');
    expect(screen.getByText('14 days')).toBeInTheDocument();
    expect(screen.getByText('5 business days')).toBeInTheDocument();
    expect(screen.getByText('10 business days')).toBeInTheDocument();
  });

  it('renders without React errors or warnings', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(<RefundPolicyPage />);

    expect(consoleError).not.toHaveBeenCalled();
    expect(consoleWarn).not.toHaveBeenCalled();
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(<RefundPolicyPage />);

    expect(describeViolations(await getAxeViolations(container))).toEqual([]);
  });
});
