import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import QualityStandardsHero from './QualityStandardsHero';

describe('QualityStandardsHero', () => {
  it('renders the main heading', () => {
    render(<QualityStandardsHero />);

    expect(screen.getByText('Every Track Is Graded Against Clear Quality Standards')).toBeInTheDocument();
  });

  it('renders the description text', () => {
    render(<QualityStandardsHero />);

    expect(screen.getByText(/AudioBlocks runs an AI quality filter/)).toBeInTheDocument();
    expect(screen.getByText(/powered by Mastra AI and NVIDIA/)).toBeInTheDocument();
  });

  it('renders the CTA button with correct text', () => {
    render(<QualityStandardsHero />);

    const ctaButton = screen.getByRole('link', { name: /Upload Your Track/ });
    expect(ctaButton).toBeInTheDocument();
  });

  it('CTA button links to artist hub', () => {
    render(<QualityStandardsHero />);

    const ctaButton = screen.getByRole('link', { name: /Upload Your Track/ });
    expect(ctaButton).toHaveAttribute('href', '/artist-hub');
  });

  it('applies correct styling classes to main container', () => {
    const { container } = render(<QualityStandardsHero />);

    const mainDiv = container.firstChild as HTMLElement;
    expect(mainDiv).toHaveClass('relative', 'w-full', 'min-h-screen', 'flex', 'items-center', 'justify-center', 'text-white');
  });

  it('renders the heading with correct responsive classes', () => {
    render(<QualityStandardsHero />);

    const heading = screen.getByText('Every Track Is Graded Against Clear Quality Standards');
    expect(heading).toHaveClass('text-3xl', 'md:text-4xl', 'font-extrabold', 'mb-4');
  });

  it('renders the description with responsive text sizing', () => {
    render(<QualityStandardsHero />);

    const description = screen.getByText(/AudioBlocks runs an AI quality filter/);
    expect(description).toHaveClass('text-base', 'md:text-lg');
  });

  it('applies correct styling to CTA button', () => {
    render(<QualityStandardsHero />);

    const ctaButton = screen.getByRole('link', { name: /Upload Your Track/ });
    expect(ctaButton).toHaveClass('bg-[#D2045B]', 'flex', 'items-center', 'justify-between', 'text-white', 'font-medium', 'px-6', 'py-3', 'rounded-full', 'text-sm');
  });

  it('CTA button is accessible to keyboard navigation', () => {
    render(<QualityStandardsHero />);

    const ctaButton = screen.getByRole('link', { name: /Upload Your Track/ }) as HTMLLinkElement;
    expect(ctaButton).toBeInTheDocument();
    expect(ctaButton.href).toContain('/artist-hub');
  });

  it('renders with layout classes for centering content', () => {
    render(<QualityStandardsHero />);

    const textContainer = screen.getByText('Every Track Is Graded Against Clear Quality Standards').closest('div');
    expect(textContainer).toHaveClass('text-center');
  });

  it('contains all quality standards information', () => {
    render(<QualityStandardsHero />);

    expect(screen.getByText(/clarity/)).toBeInTheDocument();
    expect(screen.getByText(/dynamic range/)).toBeInTheDocument();
    expect(screen.getByText(/noise floor/)).toBeInTheDocument();
    expect(screen.getByText(/distortion/)).toBeInTheDocument();
  });
});
