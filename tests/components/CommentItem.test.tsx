import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useCommentReplies,
  useCreateComment,
  useDeleteComment,
  useUpdateComment,
} from '@/hooks/useSongComments';
import { CommentItem } from '@/components/common/dashboard/comments/CommentItem';
import type { SongComment } from '@/lib/commentService';

vi.mock('@/components/ui/ArtworkImage', () => ({
  ArtworkImage: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

vi.mock('@/hooks/useSongComments', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/useSongComments')>();
  return {
    ...actual,
    useCommentReplies: vi.fn(),
    useCreateComment: vi.fn(),
    useDeleteComment: vi.fn(),
    useUpdateComment: vi.fn(),
  };
});

const SONG_ID = '3f1c2a4e-8b7d-4c1e-9a2b-5d6e7f8a9b0c';
const comment: SongComment = {
  id: 'comment-1',
  songId: SONG_ID,
  userId: 'other',
  text: 'A thoughtful comment',
  parentId: null,
  depth: 1,
  edited: false,
  replyCount: 1,
  author: { id: 'other', name: 'Bola' },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function renderComment(value = comment, author: { id: string; name: string } | null = null) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ul>
        <CommentItem comment={value} viewer={{ author, onReport: vi.fn() }} />
      </ul>
    </QueryClientProvider>
  );
}

describe('CommentItem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useCommentReplies).mockReturnValue({
      data: { pages: [{ comments: [] }] },
      isLoading: false,
      isError: false,
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: vi.fn(),
    } as ReturnType<typeof useCommentReplies>);
    vi.mocked(useCreateComment).mockReturnValue({
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useCreateComment>);
    vi.mocked(useUpdateComment).mockReturnValue({
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useUpdateComment>);
    vi.mocked(useDeleteComment).mockReturnValue({
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useDeleteComment>);
  });

  it('renders the comment and reports it using keyboard activation', async () => {
    const user = userEvent.setup();
    const onReport = vi.fn();
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <ul>
          <CommentItem comment={comment} viewer={{ author: null, onReport }} />
        </ul>
      </QueryClientProvider>
    );

    expect(screen.getByText('A thoughtful comment')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reply' })).not.toBeInTheDocument();
    const report = screen.getByRole('button', { name: 'Report comment by Bola' });
    report.focus();
    await user.keyboard('{Enter}');
    expect(onReport).toHaveBeenCalledWith('comment-1');
  });

  it.each([
    ['loading', { isLoading: true, isError: false }, 'Loading replies…'],
    ['error', { isLoading: false, isError: true }, 'Could not load replies.'],
  ] as const)('shows the reply %s state', async (_state, flags, expected) => {
    vi.mocked(useCommentReplies).mockReturnValue({
      data: undefined,
      ...flags,
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: vi.fn(),
    } as ReturnType<typeof useCommentReplies>);
    const user = userEvent.setup();
    renderComment();

    await user.click(screen.getByRole('button', { name: 'View 1 reply' }));
    expect(await screen.findByText(expected)).toBeInTheDocument();
  });

  it('renders an empty reply list and updates its expanded state', async () => {
    const user = userEvent.setup();
    renderComment();
    const toggle = screen.getByRole('button', { name: 'View 1 reply' });

    await user.click(toggle);

    expect(screen.getByRole('button', { name: 'Hide replies' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    const item = screen.getByRole('listitem');
    const replies = within(item).getByRole('list');
    expect(within(replies).queryByRole('listitem')).not.toBeInTheDocument();
    expect(screen.queryByText('Loading replies…')).not.toBeInTheDocument();
  });

  it('allows the author to edit and cancel with keyboard-accessible controls', async () => {
    const user = userEvent.setup();
    renderComment({ ...comment, userId: 'me' }, { id: 'me', name: 'Me' });
    await user.click(screen.getByRole('button', { name: 'Edit' }));

    const textbox = screen.getByRole('textbox', { name: 'Edit comment' });
    expect(textbox).toHaveValue('A thoughtful comment');
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    cancel.focus();
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('textbox', { name: 'Edit comment' })).not.toBeInTheDocument();
  });

  it('requires confirmation before deleting an own comment', async () => {
    const user = userEvent.setup();
    const deleteMutate = vi.fn();
    vi.mocked(useDeleteComment).mockReturnValue({
      mutate: deleteMutate,
    } as unknown as ReturnType<typeof useDeleteComment>);
    renderComment({ ...comment, userId: 'me' }, { id: 'me', name: 'Me' });

    const item = screen.getByRole('listitem');
    await user.click(within(item).getByRole('button', { name: 'Delete' }));
    expect(within(item).getByRole('alert')).toHaveTextContent('Delete this comment?');
    expect(deleteMutate).not.toHaveBeenCalled();

    await user.click(within(item).getByRole('button', { name: 'Confirm delete' }));
    expect(deleteMutate).toHaveBeenCalledWith({ ...comment, userId: 'me' });
  });
});
