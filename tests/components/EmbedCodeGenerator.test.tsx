import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EmbedCodeGenerator, {
  EmbedCodeGenerator as NamedEmbedCodeGenerator,
  type EmbedCodeGeneratorProps,
} from '@/components/ui/EmbedCodeGenerator';

const toastMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: toastMocks,
}));

function mockClipboard(writeText = vi.fn().mockResolvedValue(undefined)) {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  return writeText;
}

describe('EmbedCodeGenerator', () => {
  afterEach(() => {
    vi.useRealTimers();
    toastMocks.success.mockReset();
    toastMocks.error.mockReset();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
  });

  it('renders heading, instructions, and default iframe embed code for a song', () => {
    render(<EmbedCodeGenerator resourceId="song-123" resourceType="song" />);

    expect(screen.getByRole('heading', { name: 'Embed Code' })).toBeInTheDocument();
    expect(
      screen.getByText('Copy and paste this code to embed on your website or blog.')
    ).toBeInTheDocument();

    const expectedSrc = `${window.location.origin}/embed/song/song-123`;
    const pre = screen.getByText((content, element) => {
      return element?.tagName.toLowerCase() === 'pre' && content.includes('<iframe');
    });

    expect(pre).toHaveTextContent(`src="${expectedSrc}"`);
    expect(pre).toHaveTextContent('width="400"');
    expect(pre).toHaveTextContent('height="600"');
    expect(pre).toHaveTextContent('title="AudioBlocks"');
    expect(pre).toHaveTextContent('loading="lazy"');
    expect(screen.getByRole('button', { name: 'Copy Embed Code' })).toBeInTheDocument();
  });

  it('renders custom album props in the generated embed code', () => {
    const props: EmbedCodeGeneratorProps = {
      resourceId: 'album-456',
      resourceType: 'album',
      title: 'Midnight Echoes',
      width: 520,
      height: 700,
    };

    render(<NamedEmbedCodeGenerator {...props} />);

    const expectedSrc = `${window.location.origin}/embed/album/album-456`;
    const pre = screen.getByText((content, element) => {
      return element?.tagName.toLowerCase() === 'pre' && content.includes('<iframe');
    });

    expect(pre).toHaveTextContent(`src="${expectedSrc}"`);
    expect(pre).toHaveTextContent('width="520"');
    expect(pre).toHaveTextContent('height="700"');
    expect(pre).toHaveTextContent('title="Midnight Echoes"');
  });

  it('copies the embed code, shows feedback, and resets copied state after 2 seconds', async () => {
    vi.useFakeTimers();
    const writeText = mockClipboard();

    render(<EmbedCodeGenerator resourceId="song-789" resourceType="song" title="Track 789" />);

    const button = screen.getByRole('button', { name: 'Copy Embed Code' });
    await act(async () => {
      fireEvent.click(button);
    });

    expect(writeText).toHaveBeenCalledTimes(1);
    const copiedText = writeText.mock.calls[0][0] as string;
    expect(copiedText).toContain(`${window.location.origin}/embed/song/song-789`);
    expect(copiedText).toContain('title="Track 789"');
    expect(toastMocks.success).toHaveBeenCalledWith('Embed code copied to clipboard');
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByRole('button', { name: 'Copy Embed Code' })).toBeInTheDocument();
  });

  it('shows an error toast when copying to clipboard fails', async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error('Clipboard unavailable')));

    render(<EmbedCodeGenerator resourceId="song-err" resourceType="song" />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy Embed Code' }));
    });

    expect(toastMocks.error).toHaveBeenCalledWith('Failed to copy embed code');
    expect(toastMocks.success).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Copy Embed Code' })).toBeInTheDocument();
  });
});
