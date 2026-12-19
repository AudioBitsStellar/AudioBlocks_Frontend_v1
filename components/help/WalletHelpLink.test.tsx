import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import WalletHelpLink from './WalletHelpLink';
import { WALLET_HELP_PATH } from '@/lib/walletHelp';

describe('WalletHelpLink', () => {
  it('renders the wallet help link', () => {
    render(<WalletHelpLink />);

    const link = screen.getByRole('link', { name: /Need a wallet or XLM/ });
    expect(link).toBeInTheDocument();
  });

  it('displays the correct link text', () => {
    render(<WalletHelpLink />);

    expect(screen.getByText('Need a wallet or XLM? Read the wallet guide')).toBeInTheDocument();
  });

  it('links to the correct wallet help path', () => {
    render(<WalletHelpLink />);

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', WALLET_HELP_PATH);
  });

  it('renders with correct accessibility styling', () => {
    render(<WalletHelpLink />);

    const link = screen.getByRole('link');
    expect(link).toHaveClass('inline-block', 'rounded', 'text-sm', 'text-on-muted', 'underline', 'underline-offset-4');
  });

  it('applies focus-visible outline for keyboard navigation', () => {
    render(<WalletHelpLink />);

    const link = screen.getByRole('link');
    expect(link).toHaveClass('focus-visible:outline', 'focus-visible:outline-2');
  });

  it('renders as an inline-block element', () => {
    render(<WalletHelpLink />);

    const link = screen.getByRole('link');
    expect(link).toHaveClass('inline-block');
  });

  it('link is accessible via keyboard', () => {
    render(<WalletHelpLink />);

    const link = screen.getByRole('link') as HTMLLinkElement;
    expect(link.href).toBeTruthy();
  });
});
