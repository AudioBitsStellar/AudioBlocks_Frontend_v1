'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Monitor, Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '@/context/ThemeProvider';
import { THEME_PREFERENCE_LABELS, type ThemePreference } from '@/lib/theme';

const OPTIONS: { value: ThemePreference; icon: typeof Sun; hint: string }[] = [
  {
    value: 'light',
    icon: Sun,
    hint: 'Always the light palette, whatever your device is set to.',
  },
  {
    value: 'dark',
    icon: Moon,
    hint: 'Always the dark palette, whatever your device is set to.',
  },
  {
    value: 'system',
    icon: Monitor,
    hint: 'Follow the light or dark setting configured on this device.',
  },
];

export default function AppearanceSettingsPage() {
  const { preference, resolvedTheme, isDark, setPreference } = useTheme();
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const handleSelect = (next: ThemePreference) => {
    setPreference(next);
    toast.success(`Appearance set to ${THEME_PREFERENCE_LABELS[next].toLowerCase()}.`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="space-y-2">
        <Link
          className="inline-flex items-center gap-1.5 text-sm text-on-muted hover:text-foreground transition-colors"
          href="/dashboard/settings"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Back to Settings
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Appearance</h1>
        <p className="text-sm text-on-muted">
          Choose how AudioBlocks looks. Your choice is saved on this device and applied before the
          page loads, so dark mode never flashes white.
        </p>
      </div>

      <fieldset className="rounded-2xl border border-border-dark bg-surface p-6">
        <legend className="sr-only">Theme</legend>
        <p className="text-sm font-semibold text-white" id="theme-heading">
          Theme
        </p>
        <p className="mt-1 text-sm text-muted" id="theme-hint">
          Currently showing the {resolvedTheme} theme.
        </p>

        <div
          aria-describedby="theme-hint"
          aria-labelledby="theme-heading"
          className="mt-4 grid gap-3 sm:grid-cols-3"
          role="radiogroup"
        >
          {OPTIONS.map(({ value, icon: Icon, hint }) => {
            const isSelected = preference === value;
            return (
              <label
                key={value}
                className={`flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2 focus-within:ring-offset-surface ${
                  isSelected
                    ? 'border-brand bg-brand/10'
                    : 'border-border-dark bg-surface-elevated hover:border-gray-500'
                }`}
              >
                <span className="flex items-center gap-2">
                  <input
                    checked={isSelected}
                    className="h-4 w-4 accent-[#d2045b]"
                    disabled={!isHydrated}
                    name="theme-preference"
                    type="radio"
                    value={value}
                    onChange={() => handleSelect(value)}
                  />
                  <Icon aria-hidden="true" className="text-muted" size={16} />
                  <span className="text-sm font-semibold text-white">
                    {THEME_PREFERENCE_LABELS[value]}
                  </span>
                </span>
                <span className="text-xs text-muted">{hint}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <section
        aria-labelledby="theme-preview-heading"
        className="rounded-2xl border border-border-dark bg-surface p-6"
      >
        <h2 className="text-sm font-semibold text-white" id="theme-preview-heading">
          Live preview
        </h2>
        <p className="mt-1 text-sm text-muted">
          A sample card using the same tokens as the rest of the app.
        </p>
        <div
          className="mt-4 rounded-xl border border-border-dark bg-surface-elevated p-4"
          data-testid="theme-preview"
          data-theme-state={isDark ? 'dark' : 'light'}
        >
          <p className="text-sm font-semibold text-white">Midnight Drive</p>
          <p className="mt-1 text-sm text-muted">Single · released 12 March 2026</p>
          <button
            className="mt-4 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
            type="button"
          >
            Share track
          </button>
        </div>
      </section>
    </div>
  );
}
