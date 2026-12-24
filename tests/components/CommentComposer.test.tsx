import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CommentComposer } from '@/components/common/dashboard/comments/CommentComposer';

const toastError = vi.hoisted(() => vi.fn());

vi.mock('sonner', () => ({ toast: { error: (...args: unknown[]) => toastError(...args) } }));

describe('CommentComposer', () => {
  beforeEach(() => vi.clearAllMocks());

  it('starts empty and reports validation errors when submitted empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentComposer label="Write a comment" onSubmit={onSubmit} />);

    expect(screen.getByRole('textbox', { name: 'Write a comment' })).toHaveValue('');
    expect(screen.getByText('0/2000')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Send comment' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith('Please enter a comment before sending.');
  });

  it('submits sanitized text on Enter and resets the composer', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentComposer label="Write a comment" onSubmit={onSubmit} />);
    const textbox = screen.getByRole('textbox', { name: 'Write a comment' });

    await user.type(textbox, 'Hello<script>remove me</script>');
    await user.keyboard('{Enter}');

    expect(onSubmit).toHaveBeenCalledWith('Hello');
    expect(textbox).toHaveValue('');
    expect(screen.getByText('0/2000')).toBeInTheDocument();
  });

  it('preserves newlines with Shift+Enter and supports cancel', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    render(<CommentComposer label="Write a comment" onSubmit={onSubmit} onCancel={onCancel} />);
    const textbox = screen.getByRole('textbox', { name: 'Write a comment' });

    await user.type(textbox, 'First{Shift>}{Enter}{/Shift}Second');
    expect(textbox).toHaveValue('First\nSecond');
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
