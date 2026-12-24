import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import DataSaverToggle from './DataSaverToggle';

vi.mock('@/hooks/useDataSaver', () => ({
  useDataSaver: vi.fn(() => false),
}));

describe('DataSaverToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders the data saver toggle component', () => {
    render(<DataSaverToggle />);

    expect(screen.getByText('Data saver')).toBeInTheDocument();
    expect(screen.getByText(/Skip speculative loading/)).toBeInTheDocument();
  });

  it('displays the checkbox with correct aria-label', () => {
    render(<DataSaverToggle />);

    const checkbox = screen.getByLabelText('Data saver');
    expect(checkbox).toBeInTheDocument();
    expect(checkbox).toHaveAttribute('type', 'checkbox');
  });

  it('renders the label containing the toggle and text', () => {
    render(<DataSaverToggle />);

    const label = screen.getByRole('checkbox').closest('label');
    expect(label).toBeInTheDocument();
    expect(label).toHaveClass('flex', 'items-center', 'justify-between');
  });

  it('updates localStorage when checkbox is toggled', () => {
    render(<DataSaverToggle />);

    const checkbox = screen.getByLabelText('Data saver') as HTMLInputElement;
    fireEvent.change(checkbox, { target: { checked: true } });

    expect(localStorage.getItem('audioblocks_data_saver')).toBe('true');

    fireEvent.change(checkbox, { target: { checked: false } });
    expect(localStorage.getItem('audioblocks_data_saver')).toBe('false');
  });

  it('dispatches custom event on toggle', () => {
    const dispatchEventSpy = vi.spyOn(window, 'dispatchEvent');

    render(<DataSaverToggle />);

    const checkbox = screen.getByLabelText('Data saver');
    fireEvent.change(checkbox, { target: { checked: true } });

    expect(dispatchEventSpy).toHaveBeenCalledWith(expect.objectContaining({
      type: 'audioblocks:data-saver',
    }));

    dispatchEventSpy.mockRestore();
  });

  it('handles localStorage unavailability gracefully', () => {
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = vi.fn(() => {
      throw new Error('Storage unavailable');
    });

    render(<DataSaverToggle />);

    const checkbox = screen.getByLabelText('Data saver');
    expect(() => {
      fireEvent.change(checkbox, { target: { checked: true } });
    }).not.toThrow();

    localStorage.setItem = originalSetItem;
  });

  it('renders with correct styling classes', () => {
    render(<DataSaverToggle />);

    const label = screen.getByRole('checkbox').closest('label');
    expect(label).toHaveClass('rounded-lg', 'border', 'border-border-dark', 'p-4');

    const checkbox = screen.getByLabelText('Data saver');
    expect(checkbox).toHaveClass('h-5', 'w-5', 'shrink-0');
  });
});
