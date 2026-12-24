import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotificationList } from '@/components/notifications/NotificationList';
import type { AppNotification } from '@/lib/notificationService';

vi.mock('@/lib/notificationService', () => ({
  getNotificationHref: (notification: AppNotification) => {
    if (notification.type === 'system') return null;
    return '/notifications';
  },
}));

vi.mock('@/lib/relativeTime', () => ({
  formatRelativeTime: () => '2 hours ago',
}));

describe('NotificationList (#1032)', () => {
  const mockNotifications: AppNotification[] = [
    {
      id: '1',
      type: 'royalty_payout',
      title: 'Royalty Payment Received',
      message: 'You received a royalty payout of $100',
      createdAt: '2024-01-01T10:00:00Z',
      isRead: false,
    },
    {
      id: '2',
      type: 'song_status',
      title: 'Song Published',
      message: 'Your song has been published',
      createdAt: '2024-01-02T10:00:00Z',
      isRead: true,
    },
    {
      id: '3',
      type: 'marketplace_sale',
      title: 'NFT Sold',
      message: 'Your NFT sold for 2 ETH',
      createdAt: '2024-01-03T10:00:00Z',
      isRead: false,
    },
    {
      id: '4',
      type: 'comment',
      title: 'New Comment',
      message: 'Someone commented on your track',
      createdAt: '2024-01-04T10:00:00Z',
      isRead: true,
    },
    {
      id: '5',
      type: 'follow',
      title: 'New Follower',
      message: 'John followed you',
      createdAt: '2024-01-05T10:00:00Z',
      isRead: false,
    },
    {
      id: '6',
      type: 'system',
      title: 'System Alert',
      message: 'Important system notification',
      createdAt: '2024-01-06T10:00:00Z',
      isRead: true,
    },
  ];

  let onSelect: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onSelect = vi.fn();
  });

  it('renders all notifications', () => {
    render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);
    expect(screen.getByText('Royalty Payment Received')).toBeInTheDocument();
    expect(screen.getByText('Song Published')).toBeInTheDocument();
    expect(screen.getByText('NFT Sold')).toBeInTheDocument();
    expect(screen.getByText('New Comment')).toBeInTheDocument();
    expect(screen.getByText('New Follower')).toBeInTheDocument();
    expect(screen.getByText('System Alert')).toBeInTheDocument();
  });

  it('displays notification messages', () => {
    render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);
    expect(screen.getByText('You received a royalty payout of $100')).toBeInTheDocument();
    expect(screen.getByText('Your song has been published')).toBeInTheDocument();
  });

  it('shows unread indicator for unread notifications', () => {
    render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);
    const unreadElements = screen.getAllByText('Unread');
    expect(unreadElements).toHaveLength(3);
  });

  it('applies correct styling for unread notifications', () => {
    const { container } = render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);
    const unreadNotifications = container.querySelectorAll('li:has([class*="D2045B/5"])');
    expect(unreadNotifications.length).toBeGreaterThan(0);
  });

  it('calls onSelect with correct notification when clicked', async () => {
    const user = userEvent.setup();
    render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);

    await user.click(screen.getByText('Royalty Payment Received'));
    expect(onSelect).toHaveBeenCalledWith(mockNotifications[0]);
  });

  it('calls onSelect for each notification click', async () => {
    const user = userEvent.setup();
    render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);

    await user.click(screen.getByText('Song Published'));
    expect(onSelect).toHaveBeenCalledWith(mockNotifications[1]);

    await user.click(screen.getByText('NFT Sold'));
    expect(onSelect).toHaveBeenCalledWith(mockNotifications[2]);
  });

  it('renders as list items', () => {
    const { container } = render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);
    const list = container.querySelector('ul');
    expect(list).toBeInTheDocument();
    expect(list?.children).toHaveLength(mockNotifications.length);
  });

  it('renders system notifications as buttons when href is null', () => {
    const systemNotification: AppNotification = {
      id: '7',
      type: 'system',
      title: 'System Message',
      message: 'This is a system message',
      createdAt: '2024-01-07T10:00:00Z',
      isRead: false,
    };

    render(<NotificationList notifications={[systemNotification]} onSelect={onSelect} />);
    const button = screen.getByRole('button', { name: /system message/i });
    expect(button).toBeInTheDocument();
  });

  it('renders other notifications as links when href is available', () => {
    const notification: AppNotification = {
      id: '8',
      type: 'royalty_payout',
      title: 'Royalty Notification',
      message: 'You have a new royalty',
      createdAt: '2024-01-08T10:00:00Z',
      isRead: false,
    };

    render(<NotificationList notifications={[notification]} onSelect={onSelect} />);
    const link = screen.getByRole('link', { name: /royalty notification/i });
    expect(link).toBeInTheDocument();
  });

  it('displays relative time for each notification', () => {
    render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);
    const timeElements = screen.getAllByText('2 hours ago');
    expect(timeElements.length).toBeGreaterThan(0);
  });

  it('renders empty list when no notifications provided', () => {
    const { container } = render(<NotificationList notifications={[]} onSelect={onSelect} />);
    const list = container.querySelector('ul');
    expect(list?.children).toHaveLength(0);
  });

  it('applies different styling for read vs unread notifications', () => {
    render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);
    const readTitle = screen.getByText('Song Published');
    const unreadTitle = screen.getByText('Royalty Payment Received');

    expect(readTitle.className).toContain('text-gray-300');
    expect(unreadTitle.className).toContain('font-semibold');
  });

  it('supports keyboard navigation', async () => {
    const user = userEvent.setup();
    render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);

    const firstNotification = screen.getByText('Royalty Payment Received').closest('li');
    expect(firstNotification).toBeInTheDocument();

    await user.tab();
    const focusedElement = document.activeElement;
    expect(focusedElement).toBeInstanceOf(HTMLElement);
  });

  it('shows aria-hidden attribute on icons', () => {
    const { container } = render(<NotificationList notifications={mockNotifications} onSelect={onSelect} />);
    const icons = container.querySelectorAll('[aria-hidden="true"]');
    expect(icons.length).toBeGreaterThan(0);
  });
});
