import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { SocialLoginButtons } from '@/components/auth/SocialLoginButtons';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/components/ui/Icon', () => ({
  default: ({ name }: { name: string }) => <span data-testid={`icon-${name}`} />,
}));

const mockUseDynamicContext = vi.fn();
const mockUseSocialAccounts = vi.fn();

vi.mock('@dynamic-labs/sdk-react-core', () => ({
  useDynamicContext: () => mockUseDynamicContext(),
  useSocialAccounts: () => mockUseSocialAccounts(),
}));

function setupSocial(overrides: Record<string, unknown> = {}) {
  const social = {
    signInWithSocialAccount: vi.fn().mockResolvedValue(undefined),
    isProcessing: false,
    ...overrides,
  };
  mockUseSocialAccounts.mockReturnValue(social);
  return social;
}

describe('SocialLoginButtons', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseDynamicContext.mockReturnValue({ user: null });
    setupSocial();
  });

  it('renders nothing once a user is authenticated', () => {
    mockUseDynamicContext.mockReturnValue({ user: { userId: 'user-1' } });

    const { container } = render(<SocialLoginButtons />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders labelled Google and X buttons for a signed-out visitor', () => {
    render(<SocialLoginButtons />);

    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Sign in with X' })).toBeEnabled();
    expect(screen.getByTestId('icon-google')).toBeInTheDocument();
    expect(screen.getByTestId('icon-x-brand')).toBeInTheDocument();
  });

  it('starts Google sign-in from the keyboard and notifies onLoginStart', async () => {
    const user = userEvent.setup();
    const onLoginStart = vi.fn();
    const social = setupSocial();

    render(<SocialLoginButtons onLoginStart={onLoginStart} />);

    const button = screen.getByRole('button', { name: 'Sign in with Google' });
    button.focus();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(onLoginStart).toHaveBeenCalledTimes(1);
    expect(social.signInWithSocialAccount).toHaveBeenCalledWith('google');
    await waitFor(() => expect(button).toBeEnabled());
  });

  it('starts X sign-in with the twitter provider', async () => {
    const user = userEvent.setup();
    const social = setupSocial();

    render(<SocialLoginButtons />);

    await user.click(screen.getByRole('button', { name: 'Sign in with X' }));

    expect(social.signInWithSocialAccount).toHaveBeenCalledWith('twitter');
  });

  it('disables both buttons while Dynamic is processing', () => {
    setupSocial({ isProcessing: true });

    render(<SocialLoginButtons />);

    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sign in with X' })).toBeDisabled();
  });

  it('disables both buttons while a sign-in attempt is pending', async () => {
    const user = userEvent.setup();
    let resolveSignIn: () => void = () => {};
    setupSocial({
      signInWithSocialAccount: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveSignIn = resolve;
          })
      ),
    });

    render(<SocialLoginButtons />);

    await user.click(screen.getByRole('button', { name: 'Sign in with Google' }));

    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sign in with X' })).toBeDisabled();

    resolveSignIn();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeEnabled();
    });
  });

  it('reports a cancelled sign-in and re-enables the buttons', async () => {
    const user = userEvent.setup();
    setupSocial({
      signInWithSocialAccount: vi
        .fn()
        .mockRejectedValue(new Error('User cancelled the sign-in')),
    });

    render(<SocialLoginButtons />);

    await user.click(screen.getByRole('button', { name: 'Sign in with X' }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Social sign-in was cancelled.');
    });
    expect(screen.getByRole('button', { name: 'Sign in with X' })).toBeEnabled();
  });

  it('shows the provider error message on failure', async () => {
    const user = userEvent.setup();
    setupSocial({
      signInWithSocialAccount: vi
        .fn()
        .mockRejectedValue(new Error('OAuth provider unavailable')),
    });

    render(<SocialLoginButtons />);

    await user.click(screen.getByRole('button', { name: 'Sign in with Google' }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('OAuth provider unavailable');
    });
  });

  it('falls back to a generic message for a non-Error rejection', async () => {
    const user = userEvent.setup();
    setupSocial({
      signInWithSocialAccount: vi.fn().mockRejectedValue({ code: 500 }),
    });

    render(<SocialLoginButtons />);

    await user.click(screen.getByRole('button', { name: 'Sign in with Google' }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Social sign-in failed. Please try again.'
      );
    });
  });
});
