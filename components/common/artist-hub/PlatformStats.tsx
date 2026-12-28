'use client';

import { usePlatformStats } from '@/hooks/usePlatformStats';

const StatItem = ({ label, value }: { label: string; value: string | number }) => (
  <div className="flex flex-col items-center">
    <span className="text-4xl font-bold text-white font-['Poppins']">{value}</span>
    <span className="text-sm text-[#A3A3A3] font-['Inter']">{label}</span>
  </div>
);

function formatCount(value: number | null): string {
  if (value === null) return '...';
  return value.toLocaleString('en-US');
}

/**
 * Platform statistics for the Artist Hub, backed by the real backend counts
 * (#54). A count that is unavailable stays as `...` rather than a fabricated
 * number, and a total outage offers a retry action.
 */
const PlatformStats = () => {
  const { stats, isLoading, isError, refetch } = usePlatformStats();

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap justify-center gap-12 mt-16 text-sm text-[#A3A3A3] font-['Inter']"
      >
        Loading platform stats…
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="mt-16 flex flex-col items-center gap-3 text-sm text-[#A3A3A3] font-['Inter']"
      >
        <p>Platform stats are unavailable right now.</p>
        <button
          type="button"
          onClick={refetch}
          className="rounded-full border border-[#885FA8] px-4 py-2 text-white hover:bg-[#B8043F] transition-colors"
        >
          Retry platform stats
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap justify-center gap-12 mt-16">
      <StatItem label="Artists" value={formatCount(stats.artists)} />
      <StatItem label="Songs" value={formatCount(stats.songs)} />
      <StatItem label="Albums" value={formatCount(stats.albums)} />
      <StatItem label="Streamers" value={formatCount(stats.streamers)} />
    </div>
  );
};

export default PlatformStats;
