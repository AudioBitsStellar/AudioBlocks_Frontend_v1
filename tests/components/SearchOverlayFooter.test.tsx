import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SearchOverlayFooter } from '@/components/search/SearchOverlayFooter';

describe('SearchOverlayFooter', () => {
  it('renders keyboard navigation hints and labels', () => {
    render(<SearchOverlayFooter />);

    expect(screen.getByText('Navigate')).toBeInTheDocument();
    expect(screen.getByText('Select')).toBeInTheDocument();
    expect(screen.getByText('Close')).toBeInTheDocument();
    expect(screen.getByText('↑')).toBeInTheDocument();
    expect(screen.getByText('↓')).toBeInTheDocument();
    expect(screen.getByText('↵')).toBeInTheDocument();
    expect(screen.getByText('esc')).toBeInTheDocument();
  });

  it('renders all shortcut keys inside semantic <kbd> elements', () => {
    const { container } = render(<SearchOverlayFooter />);
    const kbds = Array.from(container.querySelectorAll('kbd')).map((el) => el.textContent);
    expect(kbds).toEqual(['↑', '↓', '↵', 'esc']);
  });
});
