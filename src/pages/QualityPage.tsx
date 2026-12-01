import React from 'react';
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

export const QualityPage: React.FC = () => {
  const { t } = useAppContext();
  const qualityQuery = useQuery({ queryKey: ['quality'], queryFn: api.getQuality });

  if (qualityQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (qualityQuery.isError || !qualityQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not load resolution quality data." />;
  }

  const q = qualityQuery.data;

  return (
    <div>
      <PageHeader
        title={t.nav.quality}
        subtitle="Do not assume a closed ticket is a solved problem: audits reopening rates, repeat-after-closure patterns, and SLA adherence."
        badge={`${q.needsReviewCount} Cases Flagged for Review`}
      />

      <AdvisoryNotice
        text="Responsible Governance Policy: Resolution quality scores combine measured outcomes (reopening rate, SLA timing) with heuristic recurrence signals. JANSETU AI never triggers automated penalties against officers or citizens."
        className="mb-5"
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard label="Closed / Resolved Audited" value={q.closedCount} helper="Measured count" tone="info" />
        <KpiCard
          label="Genuine Resolution Signals"
          value={q.genuineCount}
          helper="No recurrence + evidence"
          tone="success"
        />
        <KpiCard
          label="Reopening Rate (Measured)"
          value={`${q.reopeningRatePct}%`}
          helper="Reopened / operational total"
          tone="critical"
        />
        <KpiCard
          label="Repeat After Closure (Heuristic)"
          value={`${q.repeatAfterClosureRatePct}%`}
          helper={`${q.prematureClosureCount} flagged closures`}
          tone="warning"
        />
        <KpiCard
          label="SLA Compliance (Measured)"
          value={`${q.slaCompliancePct}%`}
          helper="Resolved within service standard"
          tone="indigo"
        />
      </div>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
          Closed / Reopened Cases Requiring Human Quality Review
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">
              Closed and reopened grievances flagged for human quality review
            </caption>
            <thead className="border-b border-[#E2E8F0] text-[#475569] dark:border-slate-700">
              <tr>
                <th scope="col" className="py-2.5 pr-3">
                  ID
                </th>
                <th scope="col" className="py-2.5 pr-3">
                  District &amp; Service
                </th>
                <th scope="col" className="py-2.5 pr-3">
                  Narrative
                </th>
                <th scope="col" className="py-2.5 pr-3">
                  Quality Signal
                </th>
                <th scope="col" className="py-2.5">
                  Evidence / Closure Note
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {q.casesRequiringReview.slice(0, 25).map((item) => (
                <tr key={item.id}>
                  <td className="whitespace-nowrap py-2.5 pr-3 font-bold text-[#2563EB] dark:text-indigo-300">
                    {item.id}
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold">{item.district}</div>
                    <div className="text-[#475569]">{item.serviceCategory}</div>
                  </td>
                  <td className="max-w-sm py-2.5 pr-3">{item.redactedDescription}</td>
                  <td className="py-2.5 pr-3">
                    <StatusBadge
                      tone={item.qualityFlag === 'premature_closure' ? 'critical' : 'warning'}
                      label={`${item.qualityFlag} (${item.resolutionQualityScore ?? 'N/A'})`}
                    />
                  </td>
                  <td className="py-2.5 text-[#475569] dark:text-slate-300">
                    {item.correctiveActionEvidence ?? 'No corrective evidence logged'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
