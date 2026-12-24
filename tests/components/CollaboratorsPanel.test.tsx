import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CollaboratorsPanel from '@/components/playlist/CollaboratorsPanel';

const ada = { id: 'c1', username: 'ada', role: 'viewer' };
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

describe('CollaboratorsPanel (#1042)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => ok([ada]));
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  const renderPanel = (isOwner = true) =>
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <CollaboratorsPanel isOwner={isOwner} playlistId="p1" />
      </QueryClientProvider>
    );

  const requests = (method: string) =>
    fetchMock.mock.calls.filter(([, init]) => init?.method === method);

  it('renders nothing for non-owners', () => {
    const { container } = renderPanel(false);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows a loading state, then the collaborators', async () => {
    renderPanel();
    expect(screen.getByText('Loading collaborators...')).toBeInTheDocument();
    expect(await screen.findByText('ada')).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/playlists\/p1\/collaborators$/);
  });

  it('shows the empty state', async () => {
    fetchMock.mockImplementation(async () => ok([]));
    renderPanel();
    expect(await screen.findByText('No collaborators yet')).toBeInTheDocument();
  });

  it('invites a trimmed username with the chosen role and clears the field', async () => {
    const user = userEvent.setup();
    renderPanel();
    const input = await screen.findByPlaceholderText('Search users by username...');
    const invite = screen.getByRole('button', { name: 'Invite' });
    expect(invite).toBeDisabled();

    await user.type(input, '  grace ');
    await user.selectOptions(screen.getAllByRole('combobox')[0], 'editor');
    await user.click(invite);

    await waitFor(() => expect(input).toHaveValue(''));
    expect(JSON.parse(requests('POST')[0][1].body)).toEqual({ username: 'grace', role: 'editor' });
  });

  it.each([
    [403, 'Permission denied'],
    [500, 'Failed to add collaborator'],
  ])('shows an error when the invite fails with %i', async (status, message) => {
    fetchMock.mockImplementation(async (_url, init) =>
      init?.method === 'POST' ? { ok: false, status } : ok([ada])
    );
    const user = userEvent.setup();
    renderPanel();
    await user.type(await screen.findByPlaceholderText('Search users by username...'), 'grace');
    await user.click(screen.getByRole('button', { name: 'Invite' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('changes a role and removes a collaborator', async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText('ada');

    await user.selectOptions(screen.getAllByRole('combobox')[1], 'editor');
    await waitFor(() => expect(requests('PATCH')).toHaveLength(1));
    expect(requests('PATCH')[0][0]).toMatch(/\/collaborators\/c1$/);
    expect(JSON.parse(requests('PATCH')[0][1].body)).toEqual({ role: 'editor' });

    await user.click(screen.getByRole('button', { name: 'Remove collaborator' }));
    await waitFor(() => expect(requests('DELETE')).toHaveLength(1));
    expect(requests('DELETE')[0][0]).toMatch(/\/collaborators\/c1$/);
  });
});
