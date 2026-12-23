'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Check, Link2, Plus, Star, Trash2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import {
  isHandleTaken,
  isStellarAddress,
  SOCIAL_PLATFORMS,
  socialProfileUrl,
  validateHandle,
  type SocialPlatformId,
} from '@/lib/linkedAccounts';
import {
  addSocialLink,
  addWalletLink,
  getSocialLinks,
  getWalletLinks,
  setPrimaryWallet,
  unlinkAccount,
  type LinkedAccount,
} from '@/lib/linkedAccountsService';

const platformLabel = (platform?: SocialPlatformId) =>
  SOCIAL_PLATFORMS.find((entry) => entry.id === platform)?.label ?? 'Social';

export default function LinkedAccountsPage() {
  const [social, setSocial] = useState<LinkedAccount[]>([]);
  const [wallets, setWallets] = useState<LinkedAccount[]>([]);
  const [platform, setPlatform] = useState<SocialPlatformId>('x');
  const [handle, setHandle] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<LinkedAccount | null>(null);

  const hydrate = () => {
    setSocial(getSocialLinks());
    setWallets(getWalletLinks());
  };

  useEffect(() => {
    hydrate();
  }, []);

  const meta = SOCIAL_PLATFORMS.find((entry) => entry.id === platform)!;

  const socialError = useMemo(() => {
    if (!handle.trim()) return null;
    const result = validateHandle(platform, handle);
    if (!result.ok) return result.message;
    if (isHandleTaken(platform, result.handle, social)) {
      return `You already link ${platformLabel(platform)} as @${result.handle}.`;
    }
    return null;
  }, [handle, platform, social]);

  const walletError = useMemo(() => {
    const trimmed = walletAddress.trim();
    if (!trimmed) return null;
    if (!isStellarAddress(trimmed)) {
      return 'Enter a valid Stellar address that starts with G.';
    }
    if (wallets.some((entry) => entry.address === trimmed)) {
      return 'This wallet is already linked.';
    }
    return null;
  }, [walletAddress, wallets]);

  const handleAddSocial = () => {
    const result = validateHandle(platform, handle);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (isHandleTaken(platform, result.handle, social)) {
      setError(`You already link ${platformLabel(platform)} as @${result.handle}.`);
      return;
    }
    const added = addSocialLink(platform, meta.label, result.handle);
    if (!added.ok) {
      setError(added.message);
      return;
    }
    setHandle('');
    setError(null);
    toast.success(`${meta.label} linked.`);
    hydrate();
  };

  const handleAddWallet = () => {
    const added = addWalletLink('Payout wallet', walletAddress);
    if (!added.ok) {
      setError(added.message);
      return;
    }
    setWalletAddress('');
    setError(null);
    toast.success('Wallet linked.');
    hydrate();
  };

  const handleRemove = () => {
    if (!pendingRemoval) return;
    unlinkAccount(pendingRemoval.id);
    setPendingRemoval(null);
    toast.success('Account unlinked.');
    hydrate();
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
        <h1 className="text-2xl font-bold text-foreground">Linked accounts</h1>
        <p className="text-sm text-on-muted">
          Connect the social profiles and payout wallets fans and collaborators should find you on.
        </p>
      </div>

      <section
        aria-labelledby="linked-social-heading"
        className="space-y-4 rounded-2xl border border-border-dark bg-surface p-6"
      >
        <h2
          className="text-sm font-semibold uppercase tracking-wide text-white flex items-center gap-2"
          id="linked-social-heading"
        >
          <Link2 aria-hidden="true" size={16} />
          Social profiles
        </h2>

        {social.length === 0 ? (
          <EmptyState
            className="min-h-[160px] py-6"
            description="Link a profile so fans can follow and share your music."
            headingLevel={3}
            title="No socials linked"
          />
        ) : (
          <ul className="divide-y divide-border-dark">
            {social.map((account) => (
              <li key={account.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">{account.label}</span>
                  <a
                    className="block truncate text-xs text-brand hover:underline"
                    href={socialProfileUrl(account.platform!, account.handle)}
                    rel="noreferrer noopener"
                    target="_blank"
                  >
                    @{account.handle}
                  </a>
                </span>
                <button
                  aria-label={`Unlink ${account.label}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:text-red-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  type="button"
                  onClick={() => setPendingRemoval(account)}
                >
                  <Trash2 aria-hidden="true" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-3 border-t border-border-dark pt-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="linked-platform">
              Platform
            </label>
            <select
              className="rounded-full border border-border-dark bg-surface-input px-4 py-2 text-sm text-white focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              id="linked-platform"
              value={platform}
              onChange={(event) => {
                setPlatform(event.target.value as SocialPlatformId);
                setError(null);
              }}
            >
              {SOCIAL_PLATFORMS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="linked-handle">
              Handle or profile URL
            </label>
            <input
              aria-describedby={socialError ? 'linked-social-error' : undefined}
              aria-invalid={socialError ? true : undefined}
              className="flex-1 rounded-full border border-border-dark bg-surface-input px-4 py-2 text-sm text-white placeholder:text-muted focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              id="linked-handle"
              placeholder={meta.placeholder}
              type="text"
              value={handle}
              onChange={(event) => {
                setHandle(event.target.value);
                setError(null);
              }}
            />
            <button
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              disabled={Boolean(socialError)}
              type="button"
              onClick={handleAddSocial}
            >
              <Plus aria-hidden="true" size={16} />
              Link social
            </button>
          </div>
          {socialError && (
            <p className="text-xs text-red-400" id="linked-social-error" role="alert">
              {socialError}
            </p>
          )}
        </div>
      </section>

      <section
        aria-labelledby="linked-wallet-heading"
        className="space-y-4 rounded-2xl border border-border-dark bg-surface p-6"
      >
        <h2
          className="text-sm font-semibold uppercase tracking-wide text-white flex items-center gap-2"
          id="linked-wallet-heading"
        >
          <Wallet aria-hidden="true" size={16} />
          Wallets
        </h2>

        {wallets.length === 0 ? (
          <EmptyState
            className="min-h-[160px] py-6"
            description="Add a Stellar address to receive royalties and payouts."
            headingLevel={3}
            title="No wallets linked"
          />
        ) : (
          <ul className="divide-y divide-border-dark">
            {wallets.map((account) => (
              <li key={account.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">{account.label}</span>
                  <span className="block truncate font-mono text-xs text-muted">
                    {account.address}
                  </span>
                </span>
                {account.isPrimary ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-3 py-1 text-xs font-semibold text-brand">
                    <Star aria-hidden="true" size={12} /> Primary
                  </span>
                ) : (
                  <button
                    className="rounded-full border border-border-dark px-3 py-1 text-xs font-semibold text-muted transition-colors hover:text-white"
                    type="button"
                    onClick={() => {
                      setPrimaryWallet(account.id);
                      hydrate();
                    }}
                  >
                    Make primary
                  </button>
                )}
                <button
                  aria-label={`Unlink ${account.label}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:text-red-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  type="button"
                  onClick={() => setPendingRemoval(account)}
                >
                  <Trash2 aria-hidden="true" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-3 border-t border-border-dark pt-4">
          <label className="block text-sm font-medium text-white" htmlFor="linked-wallet">
            Stellar address
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              aria-describedby={walletError ? 'linked-wallet-error' : undefined}
              aria-invalid={walletError ? true : undefined}
              className="flex-1 rounded-full border border-border-dark bg-surface-input px-4 py-2 font-mono text-xs text-white placeholder:text-muted focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              id="linked-wallet"
              placeholder="G…"
              type="text"
              value={walletAddress}
              onChange={(event) => {
                setWalletAddress(event.target.value);
                setError(null);
              }}
            />
            <button
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              disabled={Boolean(walletError)}
              type="button"
              onClick={handleAddWallet}
            >
              <Plus aria-hidden="true" size={16} />
              Link wallet
            </button>
          </div>
          {walletError && (
            <p className="text-xs text-red-400" id="linked-wallet-error" role="alert">
              {walletError}
            </p>
          )}
        </div>
      </section>

      {error && (
        <p
          className="flex items-start gap-2 rounded-xl border border-border-dark bg-surface px-4 py-3 text-sm text-red-400"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 flex-shrink-0" size={16} />
          {error}
        </p>
      )}

      <p className="flex items-center gap-2 text-xs text-on-muted">
        <Check aria-hidden="true" size={14} />
        Only accounts you own are shown. Unlinking never affects your releases or payouts.
      </p>

      <Modal
        description={
          pendingRemoval
            ? `${pendingRemoval.label} (${pendingRemoval.handle}) will be removed from your linked accounts.`
            : ''
        }
        open={Boolean(pendingRemoval)}
        size="sm"
        title="Unlink this account?"
        onClose={() => setPendingRemoval(null)}
      >
        <div className="flex justify-end gap-2 pt-2">
          <button
            className="rounded-full border border-border-dark px-4 py-2 text-sm font-semibold text-muted hover:text-white"
            type="button"
            onClick={() => setPendingRemoval(null)}
          >
            Cancel
          </button>
          <button
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
            type="button"
            onClick={handleRemove}
          >
            Unlink
          </button>
        </div>
      </Modal>
    </div>
  );
}
