import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useAppContext } from '@/context/AppContext';
import {
  AdvisoryNotice,
  Card,
  EmptyState,
  KpiCard,
  PageHeader,
  SkeletonBlock,
  StatusBadge,
} from '@/components/ui/Primitives';

export const RepeatsPage: React.FC = () => {
  const { t } = useAppContext();
  const [threshold, setThreshold] = useState(0.72);
  const [typeFilter, setTypeFilter] = useState('All');

  const repeatsQuery = useQuery({
    queryKey: ['repeats', threshold],
    queryFn: () => api.getRepeats(threshold),
  });

  if (repeatsQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (repeatsQuery.isError || !repeatsQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not analyze repeat complaints." />;
  }

  const data = repeatsQuery.data;
  const visibleLinks =
    typeFilter === 'All'
      ? data.links
      : data.links.filter((l) => l.classification === typeFilter);

  return (
    <div>
      <PageHeader
        title={t.nav.repeats}
        subtitle="Distinguishes exact duplicates, near-duplicates, reopened grievances, shared service failures, and chronic infrastructure problems."
        badge={`${data.totalLinks} Detected Pairs`}
      />

      <AdvisoryNotice
        text="Privacy Guardrail: JANSETU AI groups complaints by normalized narrative similarity, service category, aggregated zone, and temporal proximity. It never infers that two complaints originated from the same citizen unless an authorized privacy-preserving identifier exists."
        className="mb-5"
      />

      <Card className="mb-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            <label
              htmlFor="similarity-slider"
              className="block text-sm font-semibold text-[#10233F] dark:text-slate-100"
            >
              Cosine Similarity Threshold: {Math.round(threshold * 100)}%
            </label>
            <p className="text-xs text-[#475569]">
              Adjust threshold for evaluation sensitivity (higher threshold isolates exact/near duplicates).
            </p>
            <input
              id="similarity-slider"
              type="range"
              min={0.45}
              max={0.95}
              step={0.05}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="mt-2 w-full max-w-md"
            />
          </div>

          <div>
            <label htmlFor="repeat-type-filter" className="mb-1 block text-xs font-semibold">
              Relationship Type
            </label>
            <select
              id="repeat-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="All">All Classifications</option>
              <option value="exact_duplicate">Exact Duplicate</option>
              <option value="near_duplicate">Near Duplicate</option>
              <option value="reopened">Reopened Grievance</option>
              <option value="shared_service_failure">Shared Service Failure</option>
              <option value="chronic_infrastructure">Chronic Infrastructure</option>
            </select>
          </div>
        </div>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-3.5 md:grid-cols-5">
        <KpiCard label="Exact Duplicates" value={data.countsByType.exact_duplicate ?? 0} tone="critical" />
        <KpiCard label="Near Duplicates" value={data.countsByType.near_duplicate ?? 0} tone="warning" />
        <KpiCard label="Reopened Cases" value={data.countsByType.reopened ?? 0} tone="critical" />
        <KpiCard
          label="Shared Service Failure"
          value={data.countsByType.shared_service_failure ?? 0}
          tone="indigo"
        />
        <KpiCard
          label="Chronic Infrastructure"
          value={data.countsByType.chronic_infrastructure ?? 0}
          tone="info"
        />
      </div>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
          Explainable Recurring Complaint Relationships ({visibleLinks.length})
        </h2>
        <div className="space-y-3">
          {visibleLinks.slice(0, 40).map((link) => (
            <div
              key={link.id}
              className="rounded-lg border border-[#E2E8F0] p-3.5 text-xs dark:border-slate-800"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[#10233F] dark:text-slate-100">
                  {link.sourceId} ↔ {link.targetId} • {link.district} ({link.serviceCategory})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <StatusBadge
                    tone={
                      link.classification === 'reopened' || link.classification === 'exact_duplicate'
                        ? 'critical'
                        : 'warning'
                    }
                    label={link.classification}
                  />
                  <StatusBadge
                    tone="indigo"
                    label={`${Math.round(link.similarityScore * 100)}% similarity • ${link.temporalGapDays}d gap`}
                  />
                </div>
              </div>
              <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[#475569] dark:text-slate-300">
                {link.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-5">
        <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
          Recurring Issue &amp; Resolution History Timeline
        </h2>
        <ol className="relative ml-3 space-y-3 border-l-2 border-[#E2E8F0] pl-5 text-xs dark:border-slate-700">
          {visibleLinks.slice(0, 6).map((link) => (
            <li key={`tl-${link.id}`} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-[#2563EB] dark:border-slate-900 dark:bg-indigo-400"
              />
              <div className="font-semibold text-[#10233F] dark:text-slate-100">
                {link.district} — {link.serviceCategory} ({link.classification})
              </div>
              <div className="text-[#475569] dark:text-slate-400">
                {link.sourceId} followed by {link.targetId} after {link.temporalGapDays} day(s) •{' '}
                {link.privacyNote}
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
};
