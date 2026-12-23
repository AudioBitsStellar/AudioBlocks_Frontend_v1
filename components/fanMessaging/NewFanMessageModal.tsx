'use client';

import { useState } from 'react';
import { Search, UserRound } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { searchFans, type FanConversation } from '@/lib/fanMessaging';
import {
  getFansWithoutConversation,
  openConversationWithFan,
} from '@/lib/fanMessagingService';

interface NewFanMessageModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpened: (conversation: FanConversation) => void;
}

/**
 * "New message" entry point for the fan inbox (#419). Lists the fans the artist
 * has not written to yet, with a search box, and opens (or re-opens) the
 * resulting thread.
 */
export default function NewFanMessageModal({
  open,
  onOpenChange,
  onOpened,
}: NewFanMessageModalProps) {
  const [query, setQuery] = useState('');

  const candidates = searchFans(getFansWithoutConversation(), query);

  const handleSelect = (fanId: string) => {
    const conversation = openConversationWithFan(fanId);
    if (!conversation) return;
    setQuery('');
    onOpenChange(false);
    onOpened(conversation);
  };

  return (
    <Modal
      description="Start a direct conversation with a fan."
      open={open}
      size="lg"
      title="New message"
      onClose={() => onOpenChange(false)}
    >
      <div className="space-y-4">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            size={16}
          />
          <label className="sr-only" htmlFor="fan-picker-search">
            Search fans
          </label>
          <input
            className="w-full rounded-full border border-border-dark bg-surface-input py-2.5 pl-9 pr-4 text-sm text-white placeholder:text-muted focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            id="fan-picker-search"
            placeholder="Search fans by name or handle"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        {candidates.length === 0 ? (
          <p
            className="rounded-xl border border-border-dark bg-surface-elevated p-4 text-sm text-muted"
            role="status"
          >
            {query
              ? `No fan matches “${query}”.`
              : 'You have already messaged every fan in your directory.'}
          </p>
        ) : (
          <ul className="max-h-72 divide-y divide-border-dark overflow-y-auto rounded-xl border border-border-dark">
            {candidates.map((fan) => (
              <li key={fan.id}>
                <button
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  type="button"
                  onClick={() => handleSelect(fan.id)}
                >
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-surface-input">
                    <UserRound aria-hidden="true" className="text-muted" size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">
                      {fan.displayName}
                    </span>
                    <span className="block truncate text-xs text-muted">{fan.handle}</span>
                  </span>
                  {fan.isFollower && (
                    <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand">
                      Follower
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
