import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TopNavbar from '@/components/common/dashboard/topnavbar';

const mocks = vi.hoisted(() => ({ isMobile: vi.fn() }));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: mocks.isMobile }));
vi.mock('@/components/common/ChainSwitcher', () => ({ default: () => <div>Chain switcher</div> }));
vi.mock('@/components/notifications/NotificationBell', () => ({
  default: () => <div>Notifications</div>,
}));
vi.mock('@/components/common/dashboard/topnavbar/UserMenu', () => ({
  default: () => <div>User menu</div>,
}));

describe('TopNavbar (#1012)', () => {
  beforeEach(() => mocks.isMobile.mockReturnValue(false));

  it('renders the banner with its controls', () => {
    render(<TopNavbar />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    for (const text of ['Notifications', 'Chain switcher', 'User menu']) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it('has no navigation menu button on desktop', () => {
    render(<TopNavbar />);
    expect(screen.queryByRole('button', { name: 'Open navigation menu' })).not.toBeInTheDocument();
  });

  it('opens the navigation menu on mobile by click and keyboard', async () => {
    mocks.isMobile.mockReturnValue(true);
    const onMenuClick = vi.fn();
    const user = userEvent.setup();
    render(<TopNavbar onMenuClick={onMenuClick} />);
    const button = screen.getByRole('button', { name: 'Open navigation menu' });
    await user.click(button);
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onMenuClick).toHaveBeenCalledTimes(2);
  });

  it('tolerates a missing onMenuClick handler', async () => {
    mocks.isMobile.mockReturnValue(true);
    render(<TopNavbar />);
    const button = screen.getByRole('button', { name: 'Open navigation menu' });
    await userEvent.setup().click(button);
    expect(button).toBeInTheDocument();
  });

  it('accepts text in the labelled search field', async () => {
    render(<TopNavbar />);
    const search = screen.getByRole('textbox', { name: 'Search by artists, songs or albums' });
    await userEvent.setup().type(search, 'jazz');
    expect(search).toHaveValue('jazz');
  });
});
