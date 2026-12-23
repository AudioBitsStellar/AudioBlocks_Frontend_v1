'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, Plus, Save, Scale, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import {
  formatPercent,
  MAX_COLLABORATORS,
  totalPercent,
  validateSplitDraft,
  type SplitParticipant,
} from '@/lib/royaltySplits';
import {
  addSplitRow,
  deleteSplit,
  distributeEqually,
  draftForRelease,
  isSplitSaved,
  listCollabReleases,
  removeSplitRow,
  saveSplit,
  setRowField,
  setSplitPercent,
} from '@/lib/royaltySplitService';

const PERCENT_CHANGE = 5;

export default function RoyaltySplitsPage() {
  const releases = listCollabReleases();
  const [releaseId, setReleaseId] = useState(releases[0]?.id ?? '');
  const [rows, setRows] = useState<SplitParticipant[]>(() =>
    draftForRelease(releases[0]?.id ?? '')
  );
  const [resetTarget, setResetTarget] = useState<string | null>(null);

  const errors = useMemo(() => validateSplitDraft(rows), [rows]);
  const total = totalPercent(rows);
  const isBalanced = Math.abs(total - 100) < 0.0001;
  const saved = isSplitSaved(releaseId, rows);

  const updateRows = (next: SplitParticipant[]) => setRows(next);

  const handleReleaseChange = (nextId: string) => {
    setReleaseId(nextId);
    setRows(draftForRelease(nextId));
  };

  const handleSave = () => {
    const result = saveSplit(releaseId, rows);
    if (result.ok) {
      toast.success('Royalty split saved for this release.');
      return;
    }
    toast.error('Fix the highlighted rows before saving.');
  };

  const handleReset = () => {
    if (!resetTarget) return;
    deleteSplit(resetTarget);
    setRows(draftForRelease(resetTarget));
    setResetTarget(null);
    toast.success('Saved split cleared.');
  };

  const release = releases.find((entry) => entry.id === releaseId);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-foreground">Split royalties</h1>
        <p className="max-w-2xl text-sm text-on-muted">
          Decide who gets what before a collaboration goes out. Shares are stored as basis points
          and must add up to exactly 100% — the same rule the on-chain contract enforces.
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] flex-1">
          <label
            className="mb-1 block text-sm font-medium text-foreground"
            htmlFor="split-release"
          >
            Release
          </label>
          <select
            className="w-full rounded-full border border-border-dark bg-surface px-4 py-2 text-sm text-white focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            id="split-release"
            value={releaseId}
            onChange={(event) => handleReleaseChange(event.target.value)}
          >
            {releases.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title}
              </option>
            ))}
          </select>
        </div>
        <button
          className="inline-flex items-center gap-2 rounded-full border border-border-dark px-4 py-2 text-sm font-semibold text-on-muted transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
          disabled={rows.length === 0}
          type="button"
          onClick={() => updateRows(distributeEqually(rows))}
        >
          <Scale aria-hidden="true" size={16} />
          Split evenly
        </button>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          description="Add the people you collaborated with, then give each of them a share."
          primaryAction={{
            label: 'Add collaborator',
            onClick: () => updateRows(addSplitRow(rows)),
          }}
          title="No collaborators on this release"
        />
      ) : (
        <section
          aria-labelledby="split-rows-heading"
          className="overflow-x-auto rounded-2xl border border-border-dark bg-surface"
        >
          <h2 className="sr-only" id="split-rows-heading">
            Collaborator shares
          </h2>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Royalty share per collaborator. Shares must total 100 percent.
            </caption>
            <thead className="border-b border-border-dark text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3" scope="col">
                  Collaborator
                </th>
                <th className="px-4 py-3" scope="col">
                  Stellar address
                </th>
                <th className="px-4 py-3" scope="col">
                  Share
                </th>
                <th className="px-4 py-3 text-right" scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-dark">
              {rows.map((row) => {
                const rowError = errors.rows[row.id];
                return (
                  <tr key={row.id}>
                    <td className="px-4 py-3 align-top">
                      <label className="sr-only" htmlFor={`split-name-${row.id}`}>
                        Collaborator name
                      </label>
                      <input
                        aria-invalid={rowError ? true : undefined}
                        className="w-full min-w-[10rem] rounded-lg border border-border-dark bg-surface-input px-3 py-2 text-sm text-white placeholder:text-muted focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        id={`split-name-${row.id}`}
                        placeholder="Stage name"
                        type="text"
                        value={row.name}
                        onChange={(event) =>
                          updateRows(setRowField(rows, row.id, 'name', event.target.value))
                        }
                      />
                    </td>
                    <td className="px-4 py-3 align-top">
                      <label className="sr-only" htmlFor={`split-address-${row.id}`}>
                        Stellar address for {row.name || 'collaborator'}
                      </label>
                      <input
                        aria-invalid={rowError ? true : undefined}
                        className="w-full min-w-[16rem] rounded-lg border border-border-dark bg-surface-input px-3 py-2 font-mono text-xs text-white placeholder:text-muted focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        id={`split-address-${row.id}`}
                        placeholder="G…"
                        type="text"
                        value={row.address}
                        onChange={(event) =>
                          updateRows(setRowField(rows, row.id, 'address', event.target.value))
                        }
                      />
                      {rowError && (
                        <p className="mt-1 text-xs text-red-400" role="alert">
                          {rowError}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center gap-2">
                        <button
                          aria-label={`Decrease ${row.name || 'collaborator'} share by 5%`}
                          className="h-8 w-8 rounded-full border border-border-dark text-muted transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                          type="button"
                          onClick={() =>
                            updateRows(setSplitPercent(rows, row.id, row.percent - PERCENT_CHANGE))
                          }
                        >
                          −
                        </button>
                        <span
                          className="w-16 text-center font-semibold text-white"
                          data-testid={`split-percent-${row.id}`}
                        >
                          {formatPercent(row.percent)}%
                        </span>
                        <button
                          aria-label={`Increase ${row.name || 'collaborator'} share by 5%`}
                          className="h-8 w-8 rounded-full border border-border-dark text-muted transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                          type="button"
                          onClick={() =>
                            updateRows(setSplitPercent(rows, row.id, row.percent + PERCENT_CHANGE))
                          }
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-right">
                      <button
                        aria-label={`Remove ${row.name || 'collaborator'} from the split`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:text-red-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        type="button"
                        onClick={() => updateRows(removeSplitRow(rows, row.id))}
                      >
                        <Trash2 aria-hidden="true" size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-dark px-4 py-3">
            <button
              className="inline-flex items-center gap-2 rounded-full border border-border-dark px-4 py-2 text-sm font-semibold text-muted transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={rows.length >= MAX_COLLABORATORS}
              type="button"
              onClick={() => updateRows(addSplitRow(rows))}
            >
              <Plus aria-hidden="true" size={16} />
              Add collaborator
            </button>
            <p
              className={`text-sm font-semibold ${isBalanced ? 'text-emerald-400' : 'text-amber-400'}`}
              role="status"
            >
              Total: {formatPercent(total)}%
            </p>
          </div>
        </section>
      )}

      {(errors.total || Object.keys(errors.rows).length > 0) && (
        <p
          className="flex items-start gap-2 rounded-xl border border-red-900 bg-surface px-4 py-3 text-sm text-red-400"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 flex-shrink-0" size={16} />
          <span>
            {errors.total ??
              Object.values(errors.rows).find(Boolean) ??
              'Check the highlighted rows.'}
          </span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          type="button"
          onClick={handleSave}
        >
          <Save aria-hidden="true" size={16} />
          Save split for {release?.title ?? 'this release'}
        </button>
        <button
          className="rounded-full border border-border-dark px-5 py-2 text-sm font-semibold text-on-muted transition-colors hover:text-foreground"
          type="button"
          onClick={() => setResetTarget(releaseId)}
        >
          Clear saved split
        </button>
        {saved && (
          <span className="text-sm font-semibold text-emerald-500" role="status">
            Saved
          </span>
        )}
      </div>

      <Modal
        description="The saved shares for this release will be removed and the form reset to its defaults."
        open={Boolean(resetTarget)}
        size="sm"
        title="Clear this split?"
        onClose={() => setResetTarget(null)}
      >
        <div className="flex justify-end gap-2 pt-2">
          <button
            className="rounded-full border border-border-dark px-4 py-2 text-sm font-semibold text-muted hover:text-white"
            type="button"
            onClick={() => setResetTarget(null)}
          >
            Cancel
          </button>
          <button
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
            type="button"
            onClick={handleReset}
          >
            Clear split
          </button>
        </div>
      </Modal>
    </div>
  );
}
