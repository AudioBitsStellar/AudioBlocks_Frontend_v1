import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import LegalDocumentView from './LegalDocumentView';
import type { LegalDocument } from '@/lib/legal/document';

describe('LegalDocumentView', () => {
  const mockDocument: LegalDocument = {
    title: 'Terms of Service',
    updated: '2026-01-15',
    sections: [
      {
        id: 'agreement',
        heading: 'Agreement to Terms',
        body: 'By using this service, you agree to these terms.\n\nPlease read carefully.',
      },
      {
        id: 'usage',
        heading: 'Usage Rights',
        body: 'You may use this service for personal purposes.\n\nCommercial use is prohibited.',
      },
    ],
  };

  it('renders the document title', () => {
    render(<LegalDocumentView document={mockDocument} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Terms of Service' })).toBeInTheDocument();
  });

  it('displays the draft notice', () => {
    render(<LegalDocumentView document={mockDocument} />);

    expect(screen.getByText(/Draft — pending legal review/)).toBeInTheDocument();
  });

  it('renders the last updated date', () => {
    render(<LegalDocumentView document={mockDocument} />);

    const dateElement = screen.getByText(/Last updated/);
    expect(dateElement).toBeInTheDocument();
    expect(screen.getByText('January 15, 2026')).toBeInTheDocument();
  });

  it('renders table of contents with correct headings', () => {
    render(<LegalDocumentView document={mockDocument} />);

    const nav = screen.getByLabelText('Table of contents');
    expect(nav).toBeInTheDocument();

    expect(screen.getByText('On this page')).toBeInTheDocument();
    expect(screen.getByText('Agreement to Terms')).toBeInTheDocument();
    expect(screen.getByText('Usage Rights')).toBeInTheDocument();
  });

  it('renders table of contents links with correct hrefs', () => {
    render(<LegalDocumentView document={mockDocument} />);

    const agreementLink = screen.getByRole('link', { name: 'Agreement to Terms' });
    expect(agreementLink).toHaveAttribute('href', '#agreement');

    const usageLink = screen.getByRole('link', { name: 'Usage Rights' });
    expect(usageLink).toHaveAttribute('href', '#usage');
  });

  it('renders all document sections with headings', () => {
    render(<LegalDocumentView document={mockDocument} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Agreement to Terms' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Usage Rights' })).toBeInTheDocument();
  });

  it('renders section content and splits paragraphs', () => {
    render(<LegalDocumentView document={mockDocument} />);

    expect(screen.getByText('By using this service, you agree to these terms.')).toBeInTheDocument();
    expect(screen.getByText('Please read carefully.')).toBeInTheDocument();
    expect(screen.getByText('You may use this service for personal purposes.')).toBeInTheDocument();
    expect(screen.getByText('Commercial use is prohibited.')).toBeInTheDocument();
  });

  it('renders sections with correct section ids for linking', () => {
    const { container } = render(<LegalDocumentView document={mockDocument} />);

    const agreementSection = container.querySelector('section#agreement');
    expect(agreementSection).toBeInTheDocument();

    const usageSection = container.querySelector('section#usage');
    expect(usageSection).toBeInTheDocument();
  });

  it('renders the article wrapper with correct styling', () => {
    const { container } = render(<LegalDocumentView document={mockDocument} />);

    const article = container.querySelector('article');
    expect(article).toBeInTheDocument();
    expect(article).toHaveClass('mx-auto', 'max-w-3xl', 'px-4', 'py-16');
  });

  it('handles documents with single section', () => {
    const singleSectionDoc: LegalDocument = {
      title: 'Privacy Policy',
      updated: '2026-01-20',
      sections: [
        {
          id: 'intro',
          heading: 'Introduction',
          body: 'This is our privacy policy.',
        },
      ],
    };

    render(<LegalDocumentView document={singleSectionDoc} />);

    expect(screen.getByText('Privacy Policy')).toBeInTheDocument();
    expect(screen.getByText('This is our privacy policy.')).toBeInTheDocument();
  });

  it('renders the dateTime attribute correctly on time element', () => {
    const { container } = render(<LegalDocumentView document={mockDocument} />);

    const timeElement = container.querySelector('time');
    expect(timeElement).toHaveAttribute('dateTime', '2026-01-15');
  });
});
