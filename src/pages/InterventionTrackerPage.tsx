import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { InterventionStatus } from '@shared/types';
import { api } from '@/services/api';
import { useAppContext } from '@/context/AppContext';
import {
  AdvisoryNotice,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SkeletonBlock,
  StatusBadge,
} from '@/components/ui/Primitives';

const STATUS_FLOW: InterventionStatus[] = [
  'Proposed',
  'Under Review',
  'Approved',
  'In Progress',
  'Completed',
  'Monitoring',
  'Closed',
];

export const InterventionTrackerPage: React.FC = () => {
  const { t } = useAppContext();
  const queryClient = useQueryClient();
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const listQuery = useQuery({
    queryKey: ['interventions'],
    queryFn: api.getInterventions,
  });

  const updateMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      status?: InterventionStatus;
      progressPct?: number;
      note?: string;
    }) => api.updateIntervention(payload.id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['interventions'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['evaluation'] });
    },
  });

  if (listQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (listQuery.isError || !listQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not load interventions." />;
  }

  return (
    <div>
      <PageHeader
        title={t.nav.interventions}
        subtitle="Full 7-stage lifecycle tracking with before/after comparable-period metrics and evidence audit trail."
        badge={`${listQuery.data.items.length} Tracked Interventions`}
      />

      <AdvisoryNotice
        text="Outcome Measurement Policy: Before-and-after metrics show observed changes over comparable time windows. JANSETU AI labels these as observed associations rather than claiming definitive causation without departmental evaluation."
        className="mb-5"
      />

      <div className="space-y-5">
        {listQuery.data.items.map((item) => {
          const currentStageIdx = STATUS_FLOW.indexOf(item.status);
          return (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#4F46E5] dark:text-indigo-300">
                      {item.id} • Cluster {item.clusterId}
                    </span>
                    <StatusBadge
                      tone={
                        item.status === 'Completed' ||
                        item.status === 'Monitoring' ||
                        item.status === 'Closed'
                          ? 'success'
                          : 'info'
                      }
                      label={item.status}
                    />
                    <StatusBadge
                      tone={item.priority === 'Critical' ? 'critical' : 'warning'}
                      label={item.priority}
                    />
                  </div>
                  <h2 className="mt-1 text-base font-bold text-[#10233F] dark:text-slate-50">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[#475569]">
                    {item.responsibleDepartment} • Assigned: {item.assignedOfficer} • Target:{' '}
                    {item.targetCompletionDate}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor={`status-${item.id}`} className="text-xs font-semibold">
                    Stage:
                  </label>
                  <select
                    id={`status-${item.id}`}
                    value={item.status}
                    onChange={(e) =>
                      updateMutation.mutate({
                        id: item.id,
                        status: e.target.value as InterventionStatus,
                      })
                    }
                    className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {STATUS_FLOW.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Visual 7-step Progress Timeline */}
              <div className="mt-4 overflow-x-auto pb-2">
                <ol className="flex min-w-[600px] items-center justify-between gap-1 text-[11px]">
                  {STATUS_FLOW.map((stage, idx) => {
                    const reached = idx <= currentStageIdx;
                    return (
                      <li key={stage} className="flex flex-1 flex-col items-center">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                            reached
                              ? 'bg-[#2563EB] text-white dark:bg-indigo-500'
                              : 'bg-slate-200 text-slate-500 dark:bg-slate-800'
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <span
                          className={`mt-1 text-center ${
                            reached ? 'font-semibold text-[#10233F] dark:text-slate-100' : 'text-[#475569]'
                          }`}
                        >
                          {stage}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Before vs After Comparable Metrics */}
              <div className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-3 dark:border-slate-800 dark:bg-slate-900">
                  <div className="font-semibold text-[#475569]">
                    Before Intervention ({item.beforeMetrics.periodLabel})
                  </div>
                  <div className="mt-1.5 flex gap-4 font-bold">
                    <span>Complaints: {item.beforeMetrics.complaintCount}</span>
                    <span>Repeat Rate: {item.beforeMetrics.repeatRatePct}%</span>
                    <span>Reopen Rate: {item.beforeMetrics.reopenRatePct}%</span>
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <div className="font-semibold text-emerald-900 dark:text-emerald-200">
                    After / Current ({item.afterMetrics.periodLabel})
                  </div>
                  <div className="mt-1.5 flex gap-4 font-bold text-emerald-950 dark:text-emerald-100">
                    <span>Complaints: {item.afterMetrics.complaintCount}</span>
                    <span>Repeat Rate: {item.afterMetrics.repeatRatePct}%</span>
                    <span>Reopen Rate: {item.afterMetrics.reopenRatePct}%</span>
                  </div>
                </div>
              </div>

              <p className="mt-2.5 text-xs text-[#0F172A] dark:text-slate-200">
                <strong>Outcome Evaluation: </strong>
                {item.outcomeEvaluation}{' '}
                <span className="text-[#475569]">({item.associationDisclaimer})</span>
              </p>

              {/* Evidence Notes + Add Update */}
              <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3 text-xs dark:border-slate-800 sm:flex-row">
                <input
                  type="text"
                  aria-label={`Add progress evidence note for ${item.id}`}
                  placeholder="Add field verification or progress evidence note..."
                  value={noteById[item.id] ?? ''}
                  onChange={(e) => setNoteById((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={(noteById[item.id] ?? '').trim().length < 2}
                  onClick={() => {
                    const note = noteById[item.id] ?? '';
                    setNoteById((prev) => ({ ...prev, [item.id]: '' }));
                    updateMutation.mutate({ id: item.id, note });
                  }}
                >
                  Log Evidence
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
