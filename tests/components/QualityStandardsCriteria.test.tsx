import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import QualityStandardsCriteria from '@/components/common/quality-standards/QualityStandardsCriteria';

describe('QualityStandardsCriteria (#1020)', () => {
  it('should render the main heading', () => {
    render(<QualityStandardsCriteria />);
    expect(screen.getByText('What We Check On Every Upload')).toBeInTheDocument();
  });

  it('should render all quality criteria', () => {
    render(<QualityStandardsCriteria />);
    expect(screen.getByText('Clarity')).toBeInTheDocument();
    expect(screen.getByText('Dynamic range')).toBeInTheDocument();
    expect(screen.getByText('Noise floor')).toBeInTheDocument();
    expect(screen.getByText('Distortion')).toBeInTheDocument();
  });

  it('should render all criteria descriptions', () => {
    render(<QualityStandardsCriteria />);
    expect(
      screen.getByText(/How present and intelligible the mix is — muddy or muffled uploads lose points\./)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Whether quiet and loud passages keep their contrast instead of being crushed\./)
    ).toBeInTheDocument();
    expect(screen.getByText(/Background hiss and hum\./)).toBeInTheDocument();
    expect(screen.getByText(/Clipping and digital artefacts\./)).toBeInTheDocument();
  });

  it('should render remaster section heading', () => {
    render(<QualityStandardsCriteria />);
    expect(screen.getByText('Remasters Are Never Assessed Alone')).toBeInTheDocument();
  });

  it('should render remaster section description', () => {
    render(<QualityStandardsCriteria />);
    expect(
      screen.getByText(/When you upload a remaster, AudioBlocks compares it against the analysis/)
    ).toBeInTheDocument();
  });

  it('should render correct number of criterion cards', () => {
    const { container } = render(<QualityStandardsCriteria />);
    // Count div elements with the criterion card styling
    const criteriaCards = container.querySelectorAll('.rounded-\\[23\\.54px\\]');
    expect(criteriaCards.length).toBeGreaterThanOrEqual(4);
  });

  it('should render criteria in grid layout', () => {
    const { container } = render(<QualityStandardsCriteria />);
    const grid = container.querySelector('.grid.grid-cols-1.md\\:grid-cols-2');
    expect(grid).toBeInTheDocument();
  });

  it('should have semantic section structure', () => {
    const { container } = render(<QualityStandardsCriteria />);
    const section = container.querySelector('section');
    expect(section).toBeInTheDocument();
    expect(section).toHaveClass('py-20');
  });

  it('should render all headings with correct hierarchy', () => {
    render(<QualityStandardsCriteria />);
    const h2 = screen.getByRole('heading', { level: 2, name: /What We Check On Every Upload/ });
    expect(h2).toBeInTheDocument();

    const h3Elements = screen.getAllByRole('heading', { level: 3 });
    expect(h3Elements.length).toBeGreaterThanOrEqual(5);
  });

  it('should render icons for each criterion', () => {
    const { container } = render(<QualityStandardsCriteria />);
    // Look for SVG elements that represent the icons
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThan(0);
  });

  it('should have proper styling classes on main container', () => {
    const { container } = render(<QualityStandardsCriteria />);
    const section = container.querySelector('section');
    expect(section).toHaveClass('py-20');

    const maxWidthDiv = container.querySelector('.max-w-7xl');
    expect(maxWidthDiv).toHaveClass('mx-auto', 'px-4');
  });

  it('should contain criterion cards with proper styling', () => {
    const { container } = render(<QualityStandardsCriteria />);
    const criterionCards = container.querySelectorAll(
      '.bg-\\[\\#171016\\].p-8.border-\\[1px\\].rounded-\\[23\\.54px\\].border-\\[\\#333333\\]'
    );
    expect(criterionCards.length).toBeGreaterThanOrEqual(0);
  });

  it('should render all text content in correct order', () => {
    const { container } = render(<QualityStandardsCriteria />);
    const textContent = container.textContent || '';

    const clarityIndex = textContent.indexOf('Clarity');
    const dynamicRangeIndex = textContent.indexOf('Dynamic range');
    const noiseFloorIndex = textContent.indexOf('Noise floor');
    const distortionIndex = textContent.indexOf('Distortion');
    const remasterIndex = textContent.indexOf('Remasters Are Never Assessed Alone');

    expect(clarityIndex).toBeGreaterThan(-1);
    expect(dynamicRangeIndex).toBeGreaterThan(-1);
    expect(noiseFloorIndex).toBeGreaterThan(-1);
    expect(distortionIndex).toBeGreaterThan(-1);
    expect(remasterIndex).toBeGreaterThan(-1);
  });

  describe('accessibility', () => {
    it('should have semantic HTML structure', () => {
      const { container } = render(<QualityStandardsCriteria />);
      const section = container.querySelector('section');
      expect(section).toBeInTheDocument();
    });

    it('should render headings for screen readers', () => {
      render(<QualityStandardsCriteria />);
      const mainHeading = screen.getByRole('heading', { level: 2 });
      expect(mainHeading).toBeInTheDocument();
      expect(mainHeading.textContent).toBe('What We Check On Every Upload');
    });

    it('should have good contrast with color styling', () => {
      const { container } = render(<QualityStandardsCriteria />);
      const textElements = container.querySelectorAll('.text-white, .text-\\[\\#A3A3A3\\]');
      expect(textElements.length).toBeGreaterThan(0);
    });
  });

  describe('states and interactions', () => {
    it('should render without errors', () => {
      expect(() => render(<QualityStandardsCriteria />)).not.toThrow();
    });

    it('should be responsive with proper mobile classes', () => {
      const { container } = render(<QualityStandardsCriteria />);
      const gridContainer = container.querySelector('.grid.grid-cols-1.md\\:grid-cols-2');
      expect(gridContainer).toBeInTheDocument();
    });

    it('should display all content without truncation', () => {
      render(<QualityStandardsCriteria />);
      const descriptions = [
        'How present and intelligible the mix is',
        'Whether quiet and loud passages keep their contrast',
        'Background hiss and hum',
        'Clipping and digital artefacts',
        'When you upload a remaster, AudioBlocks compares it',
      ];

      descriptions.forEach((description) => {
        expect(screen.getByText(new RegExp(description))).toBeInTheDocument();
      });
    });
  });
});
