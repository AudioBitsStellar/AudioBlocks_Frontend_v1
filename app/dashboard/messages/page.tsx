'use client';

import FanInbox from '@/components/fanMessaging/FanInbox';

export default function MessagesPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-foreground">Messages</h1>
        <p className="text-sm text-on-muted">
          Reply directly to fans, filter unread or muted threads, and start new conversations.
        </p>
      </header>
      <FanInbox />
    </div>
  );
}
