'use client';

import { useEffect, useReducer, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  MessageSquare,
  PenSquare,
  Search,
  Send,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import NewFanMessageModal from '@/components/fanMessaging/NewFanMessageModal';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  groupMessagesByDay,
  MAX_MESSAGE_LENGTH,
  remainingCharacters,
  validateMessageDraft,
  type ConversationFilter,
  type FanConversation,
} from '@/lib/fanMessaging';
import {
  findConversations,
  formatFanMessageTime,
  getFanConversation,
  getUnreadTotal,
  markConversationRead,
  sendFanMessage,
  setConversationMuted,
} from '@/lib/fanMessagingService';

const FILTERS: { value: ConversationFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'muted', label: 'Muted' },
];

function formatDayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date().toDateString();
  if (date.toDateString() === today) return 'Today';
  const yesterday = new Date(Date.now() - 86_400_000).toDateString();
  if (date.toDateString() === yesterday) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function ConversationRow({
  conversation,
  isActive,
  onSelect,
}: {
  conversation: FanConversation;
  isActive: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        aria-current={isActive ? 'true' : undefined}
        className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ${
          isActive ? 'bg-surface-hover' : 'hover:bg-surface-elevated'
        }`}
        type="button"
        onClick={onSelect}
      >
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-surface-input">
          <UserRound aria-hidden="true" className="text-muted" size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-white">
              {conversation.fanName}
            </span>
            <span className="flex-shrink-0 text-xs text-muted">
              {formatDayLabel(conversation.lastMessageAt)}
            </span>
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-xs text-muted">
              {conversation.lastMessage || 'No messages yet'}
            </span>
            {conversation.isMuted ? (
              <BellOff aria-label="Muted" className="flex-shrink-0 text-muted" size={14} />
            ) : (
              conversation.unreadCount > 0 && (
                <span className="ml-2 flex h-5 min-w-5 flex-shrink-0 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                  {conversation.unreadCount}
                </span>
              )
            )}
          </span>
        </span>
      </button>
    </li>
  );
}

function Thread({
  conversation,
  onBack,
  onChanged,
}: {
  conversation: FanConversation;
  onBack: () => void;
  onChanged: () => void;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const days = groupMessagesByDay(conversation.messages);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [days.length, conversation.messages.length]);

  const handleSend = () => {
    const errors = validateMessageDraft(draft, { isMuted: conversation.isMuted });
    if (errors.content) {
      setError(errors.content);
      return;
    }
    const result = sendFanMessage(conversation.id, draft);
    if (result.errors?.content) {
      setError(result.errors.content);
      return;
    }
    setDraft('');
    setError(null);
    onChanged();
  };

  const handleToggleMute = () => {
    const next = !conversation.isMuted;
    setConversationMuted(conversation.id, next);
    toast.success(next ? 'Conversation muted.' : 'Conversation unmuted.');
    onChanged();
  };

  const remaining = remainingCharacters(draft);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-border-dark px-4 py-4 sm:px-6">
        <button
          aria-label="Back to conversations"
          className="-ml-1 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"
          type="button"
          onClick={onBack}
        >
          <ArrowLeft aria-hidden="true" size={18} />
        </button>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-input">
          <UserRound aria-hidden="true" className="text-muted" size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold text-white">{conversation.fanName}</h2>
          <p className="text-xs text-muted">
            {conversation.isMuted ? 'Notifications muted' : 'Direct message'}
          </p>
        </div>
        <button
          aria-label={conversation.isMuted ? 'Unmute conversation' : 'Mute conversation'}
          aria-pressed={conversation.isMuted}
          className="inline-flex items-center gap-1.5 rounded-full border border-border-dark px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          type="button"
          onClick={handleToggleMute}
        >
          {conversation.isMuted ? (
            <>
              <Bell aria-hidden="true" size={14} /> Unmute
            </>
          ) : (
            <>
              <BellOff aria-hidden="true" size={14} /> Mute
            </>
          )}
        </button>
      </div>

      <div
        aria-label={`Conversation with ${conversation.fanName}`}
        className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6"
        role="log"
      >
        {days.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted">
            No messages yet. Say hello to start the conversation.
          </p>
        ) : (
          days.map((day) => (
            <section key={day.date} aria-label={day.label} className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border-dark" />
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {day.label}
                </span>
                <span className="h-px flex-1 bg-border-dark" />
              </div>
              {day.messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex flex-col ${message.isFromArtist ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                      message.isFromArtist
                        ? 'rounded-br-sm bg-brand text-white'
                        : 'rounded-bl-sm bg-surface-elevated text-white'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                  </div>
                  <span className="mt-1 px-1 text-[11px] text-muted">
                    {formatFanMessageTime(message.timestamp)}
                  </span>
                </div>
              ))}
            </section>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border-dark px-4 py-4 sm:px-6">
        <div className="flex items-end gap-2">
          <label className="sr-only" htmlFor="fan-message-draft">
            Message to {conversation.fanName}
          </label>
          <textarea
            aria-describedby={error ? 'fan-message-error' : 'fan-message-counter'}
            aria-invalid={error ? true : undefined}
            className="flex-1 resize-none rounded-xl border border-border-dark bg-surface-input px-4 py-3 text-sm text-white placeholder:text-muted focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-60"
            disabled={conversation.isMuted}
            id="fan-message-draft"
            placeholder={
              conversation.isMuted
                ? 'Unmute this conversation to reply.'
                : 'Write a message… (Enter to send)'
            }
            rows={2}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                handleSend();
              }
            }}
          />
          <button
            aria-label="Send message"
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-brand text-white transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            disabled={conversation.isMuted}
            type="button"
            onClick={handleSend}
          >
            <Send aria-hidden="true" size={18} />
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 text-xs">
          {error ? (
            <p className="text-red-400" id="fan-message-error" role="alert">
              {error}
            </p>
          ) : (
            <span className="text-muted" id="fan-message-counter">
              {remaining} of {MAX_MESSAGE_LENGTH} characters remaining
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function FanInbox() {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ConversationFilter>('all');
  const [selectedId, setSelectedId] = useState<number>(1);
  const [isThreadOpen, setIsThreadOpen] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const visible = findConversations(query, filter);
  const unread = getUnreadTotal();
  const selected = getFanConversation(selectedId);

  const handleSelect = (conversation: FanConversation) => {
    markConversationRead(conversation.id);
    setSelectedId(conversation.id);
    setIsThreadOpen(true);
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div aria-label="Filter conversations" className="flex flex-wrap gap-2" role="group">
          {FILTERS.map(({ value, label }) => {
            const isActive = filter === value;
            return (
              <button
                key={value}
                aria-pressed={isActive}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                  isActive
                    ? 'border-brand bg-brand text-white'
                    : 'border-border-dark bg-surface text-muted hover:text-white'
                }`}
                type="button"
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          type="button"
          onClick={() => setIsPickerOpen(true)}
        >
          <PenSquare aria-hidden="true" size={16} />
          New message
        </button>
      </div>

      <p className="text-xs text-on-muted" role="status">
        {unread === 0
          ? 'You are all caught up.'
          : `${unread} unread message${unread === 1 ? '' : 's'}.`}
      </p>

      <div className="flex h-[70vh] min-h-[420px] overflow-hidden rounded-2xl border border-border-dark bg-surface lg:h-[600px] lg:min-h-0">
        <div
          className={`w-full shrink-0 overflow-y-auto border-r border-border-dark lg:block lg:w-80 ${
            isThreadOpen ? 'hidden' : 'block'
          }`}
        >
          <div className="border-b border-border-dark p-3">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                size={16}
              />
              <label className="sr-only" htmlFor="fan-inbox-search">
                Search conversations
              </label>
              <input
                className="w-full rounded-full border border-border-dark bg-surface-input py-2 pl-9 pr-4 text-sm text-white placeholder:text-muted focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                id="fan-inbox-search"
                placeholder="Search messages"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          </div>

          {visible.length === 0 ? (
            <EmptyState
              className="min-h-[240px]"
              description={
                query
                  ? 'No fan or message matches your search.'
                  : 'Start a new message to reach out to your fans.'
              }
              headingLevel={3}
              primaryAction={{ label: 'New message', onClick: () => setIsPickerOpen(true) }}
              title="No conversations found"
            />
          ) : (
            <ul className="divide-y divide-border-dark">
              {visible.map((conversation) => (
                <ConversationRow
                  key={conversation.id}
                  conversation={conversation}
                  isActive={conversation.id === selectedId}
                  onSelect={() => handleSelect(conversation)}
                />
              ))}
            </ul>
          )}
        </div>

        <div className={`min-w-0 flex-1 lg:block ${isThreadOpen ? 'block' : 'hidden'}`}>
          {selected ? (
            <Thread
              key={selected.id}
              conversation={selected}
              onBack={() => setIsThreadOpen(false)}
              onChanged={refresh}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <MessageSquare aria-hidden="true" className="mb-3 text-muted" size={40} />
              <p className="font-semibold text-white">Select a conversation</p>
              <p className="mt-1 text-sm text-muted">
                Pick a fan from the list, or start a new message.
              </p>
            </div>
          )}
        </div>
      </div>

      <NewFanMessageModal
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        onOpened={handleSelect}
      />
    </div>
  );
}
