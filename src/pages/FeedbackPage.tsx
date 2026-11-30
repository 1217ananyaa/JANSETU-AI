import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { OfficerFeedbackItem } from '@shared/types';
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

export const FeedbackPage: React.FC = () => {
  const { t } = useAppContext();
  const queryClient = useQueryClient();

  const [targetType, setTargetType] =
    useState<OfficerFeedbackItem['targetType']>('classification');
  const [targetId, setTargetId] = useState('MP-181-00010');
  const [decision, setDecision] = useState<OfficerFeedbackItem['decision']>('corrected');
  const [originalValue, setOriginalValue] = useState('Municipal services');
  const [correctedValue, setCorrectedValue] = useState('Water supply');
  const [reason, setReason] = useState('Ward pipeline blockage falls under Urban Water supply.');

  const feedbackQuery = useQuery({ queryKey: ['feedback'], queryFn: api.getFeedback });

  const submitMutation = useMutation({
    mutationFn: api.createFeedback,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['feedback'] });
      void queryClient.invalidateQueries({ queryKey: ['evaluation'] });
    },
  });

  if (feedbackQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (feedbackQuery.isError || !feedbackQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not load feedback log." />;
  }

  return (
    <div>
      <PageHeader
        title={t.nav.feedback}
        subtitle="Human-in-the-loop audit system allowing officers to validate, reject, or correct AI classifications, clusters, duplicate links, and preventive actions."
        badge={`${feedbackQuery.data.items.length} Audit Entries`}
      />

      <AdvisoryNotice
        text="Model Governance Transparency: Submitted officer corrections are stored in the audit log and evaluation review dataset. JANSETU AI does NOT claim that the underlying Gemini or heuristic classifier automatically retrains in real time."
        className="mb-5"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
            Submit Officer Review / Correction
          </h2>
          <form
            className="mt-4 space-y-3 text-xs"
            onSubmit={(e) => {
              e.preventDefault();
              submitMutation.mutate({
                targetType,
                targetId,
                decision,
                originalValue,
                correctedValue,
                reason,
              });
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fb-type" className="mb-1 block font-semibold">
                  Review Target Type
                </label>
                <select
                  id="fb-type"
                  value={targetType}
                  onChange={(e) =>
                    setTargetType(e.target.value as OfficerFeedbackItem['targetType'])
                  }
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="classification">AI Classification</option>
                  <option value="root_cause">Root-Cause Cluster</option>
                  <option value="duplicate">Duplicate Detection</option>
                  <option value="recommendation">Preventive Action</option>
                </select>
              </div>
              <div>
                <label htmlFor="fb-decision" className="mb-1 block font-semibold">
                  Decision
                </label>
                <select
                  id="fb-decision"
                  value={decision}
                  onChange={(e) => setDecision(e.target.value as OfficerFeedbackItem['decision'])}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="accepted">Accept</option>
                  <option value="corrected">Correct</option>
                  <option value="rejected">Reject</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="fb-target-id" className="mb-1 block font-semibold">
                Target Record / Cluster / Link ID
              </label>
              <input
                id="fb-target-id"
                type="text"
                required
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fb-orig" className="mb-1 block font-semibold">
                  Original AI Output
                </label>
                <input
                  id="fb-orig"
                  type="text"
                  required
                  value={originalValue}
                  onChange={(e) => setOriginalValue(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label htmlFor="fb-corr" className="mb-1 block font-semibold">
                  Verified / Corrected Value
                </label>
                <input
                  id="fb-corr"
                  type="text"
                  required
                  value={correctedValue}
                  onChange={(e) => setCorrectedValue(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="fb-reason" className="mb-1 block font-semibold">
                Officer Justification / Field Reason
              </label>
              <textarea
                id="fb-reason"
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] p-2.5 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <Button type="submit" disabled={submitMutation.isPending}>
              {submitMutation.isPending ? 'Recording Audit Entry...' : 'Record Officer Feedback'}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
            Human-in-the-Loop Correction Audit History
          </h2>
          <div className="space-y-3">
            {feedbackQuery.data.items.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[#E2E8F0] p-3 text-xs dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#10233F] dark:text-slate-100">
                    {item.id} • {item.targetType} ({item.targetId})
                  </span>
                  <StatusBadge
                    tone={
                      item.decision === 'accepted'
                        ? 'success'
                        : item.decision === 'corrected'
                          ? 'warning'
                          : 'critical'
                    }
                    label={item.decision.toUpperCase()}
                  />
                </div>
                <div className="mt-1.5 text-[#475569] dark:text-slate-300">
                  <span>{item.originalValue}</span> →{' '}
                  <strong className="text-[#0F172A] dark:text-slate-100">
                    {item.correctedValue}
                  </strong>
                </div>
                <p className="mt-1 text-[#475569]">{item.reason}</p>
                <div className="mt-1 text-[11px] text-slate-400">
                  {item.officerRole} • {item.createdAt.slice(0, 16)}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
