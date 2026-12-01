import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightCircle, Check, Edit3, XCircle } from '@/components/ui/Icons';
import { useNavigate } from 'react-router-dom';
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

export const ActionsPage: React.FC = () => {
  const { t } = useAppContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editActionText, setEditActionText] = useState('');

  const recsQuery = useQuery({
    queryKey: ['recommendations'],
    queryFn: api.getRecommendations,
  });

  const actionMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      action: 'approve' | 'edit' | 'reject' | 'convert';
      suggestedAction?: string;
    }) => api.actOnRecommendation(payload.id, payload),
    onSuccess: (_res, vars) => {
      setEditingId(null);
      void queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      void queryClient.invalidateQueries({ queryKey: ['interventions'] });
      if (vars.action === 'convert') {
        navigate('/interventions');
      }
    },
  });

  if (recsQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (recsQuery.isError || !recsQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not load preventive recommendations." />;
  }

  return (
    <div>
      <PageHeader
        title={t.nav.actions}
        subtitle="Converts root-cause clusters into structured, human-reviewed preventive interventions with measurable success criteria."
        badge={`${recsQuery.data.items.length} Recommendations`}
      />

      <AdvisoryNotice
        text="All AI-generated preventive recommendations remain strictly advisory until reviewed, edited, and approved by an authorized departmental officer."
        className="mb-5"
      />

      <div className="space-y-4">
        {recsQuery.data.items.map((rec) => (
          <Card key={rec.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#4F46E5] dark:text-indigo-300">
                    {rec.id} • Linked Cluster: {rec.clusterId}
                  </span>
                  <StatusBadge
                    tone={rec.proposedPriority === 'Critical' ? 'critical' : 'warning'}
                    label={`${rec.proposedPriority} • ${rec.suggestedTimelineDays}d timeline`}
                  />
                  <StatusBadge
                    tone={
                      rec.status === 'converted' || rec.status === 'approved'
                        ? 'success'
                        : rec.status === 'rejected'
                          ? 'critical'
                          : 'indigo'
                    }
                    label={rec.status.toUpperCase()}
                  />
                </div>
                <h2 className="mt-1.5 text-base font-bold text-[#10233F] dark:text-slate-50">
                  {rec.identifiedProblem}
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => actionMutation.mutate({ id: rec.id, action: 'approve' })}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditingId(rec.id);
                    setEditActionText(rec.suggestedAction);
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => actionMutation.mutate({ id: rec.id, action: 'convert' })}
                >
                  <ArrowRightCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  {rec.linkedInterventionId ? 'View Tracked Intervention' : 'Convert to Intervention'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => actionMutation.mutate({ id: rec.id, action: 'reject' })}
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Reject
                </Button>
              </div>
            </div>

            {editingId === rec.id && (
              <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[#2563EB]/40 p-3 sm:flex-row">
                <input
                  type="text"
                  aria-label="Edit preventive action"
                  value={editActionText}
                  onChange={(e) => setEditActionText(e.target.value)}
                  className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <Button
                  size="sm"
                  onClick={() =>
                    actionMutation.mutate({
                      id: rec.id,
                      action: 'edit',
                      suggestedAction: editActionText,
                    })
                  }
                >
                  Save Edit
                </Button>
              </div>
            )}

            <div className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
              <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
                <div className="font-semibold text-[#475569]">Likely Root Cause &amp; Department</div>
                <p className="mt-1 text-[#0F172A] dark:text-slate-100">{rec.likelyRootCause}</p>
                <p className="mt-1 text-[#4F46E5] dark:text-indigo-300">
                  {rec.responsibleDepartment} • Districts: {rec.affectedDistricts.join(', ')}
                </p>
              </div>
              <div className="rounded-lg bg-teal-50/70 p-3 dark:bg-teal-950/30">
                <div className="font-semibold text-teal-900 dark:text-teal-200">
                  Suggested Preventive Action
                </div>
                <p className="mt-1 text-teal-950 dark:text-teal-100">{rec.suggestedAction}</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-[#475569] md:grid-cols-3">
              <div>
                <strong>Expected Outcome:</strong> {rec.expectedOutcome}
              </div>
              <div>
                <strong>Success Metric:</strong> {rec.successMetric}
              </div>
              <div>
                <strong>Assumptions &amp; Uncertainty:</strong> {rec.assumptionsAndUncertainty}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
