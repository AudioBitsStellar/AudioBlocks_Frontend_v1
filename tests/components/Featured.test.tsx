import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Featured from '@/components/common/home/Featured';

vi.mock('next/image', () => ({
  default: ({ alt }: { alt: string }) => <span aria-label={alt} role="img" />,
}));

const titles = ['Stream and Earn', 'Seamless Listening Platform', 'NFT Music Marketplace'];

describe('Featured (#1013)', () => {
  it('renders the section heading', () => {
    render(<Featured />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Key Features Overview');
  });

  it('renders each feature in order with a heading, image and description', () => {
    render(<Featured />);
    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(titles.length);
    cards.forEach((card, index) => {
      expect(within(card).getByRole('heading', { level: 3 })).toHaveTextContent(titles[index]);
      expect(within(card).getByRole('img', { name: titles[index] })).toBeInTheDocument();
      expect(within(card).getByRole('paragraph')).not.toBeEmptyDOMElement();
    });
  });

  it('hides the decorative glow from assistive technology', () => {
    const { container } = render(<Featured />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
  });
});
