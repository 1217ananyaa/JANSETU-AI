import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, PlusCircle, XCircle } from '@/components/ui/Icons';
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

export const AlertsPage: React.FC = () => {
  const { t, language } = useAppContext();
  const queryClient = useQueryClient();

  const alertsQuery = useQuery({
    queryKey: ['alerts'],
    queryFn: api.getAlerts,
  });

  const actionMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      status: 'acknowledged' | 'under_review' | 'dismissed' | 'intervention_created';
    }) => api.actOnAlert(payload.id, { status: payload.status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
      void queryClient.invalidateQueries({ queryKey: ['interventions'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  if (alertsQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (alertsQuery.isError || !alertsQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not load emerging alerts." />;
  }

  const alerts = alertsQuery.data.items;

  return (
    <div>
      <PageHeader
        title={t.nav.alerts}
        subtitle="Explainable moving-average & baseline spike detection (minimum sample threshold >= 5) with human alert workflow."
        badge={`${alerts.filter((a) => a.status !== 'dismissed').length} Active Alerts`}
      />

      <AdvisoryNotice
        text="Statistical Warning Policy: Moving-average and rolling-baseline spikes highlight unusual correlation patterns for early officer inspection. They are never presented as confirmed causal root causes."
        className="mb-5"
      />

      <div className="space-y-4">
        {alerts.map((alert) => (
          <Card key={alert.id}>
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#4F46E5] dark:text-indigo-300">
                    {alert.id}
                  </span>
                  <StatusBadge
                    tone={
                      alert.severity === 'critical'
                        ? 'critical'
                        : alert.severity === 'high'
                          ? 'warning'
                          : 'info'
                    }
                    label={`${alert.severity.toUpperCase()} • +${alert.pctChange}% vs baseline`}
                  />
                  <StatusBadge
                    tone={alert.status === 'dismissed' ? 'neutral' : 'indigo'}
                    label={`Status: ${alert.status}`}
                  />
                </div>
                <h2 className="text-base font-bold text-[#10233F] dark:text-slate-50">
                  {language === 'hi' ? alert.titleHi : alert.title}
                </h2>
                <p className="text-xs text-[#475569] dark:text-slate-400">
                  {alert.district} • {alert.department} • Detected {alert.detectedAt.slice(0, 10)}
                </p>
                <p className="text-sm text-[#0F172A] dark:text-slate-200">{alert.detectedPattern}</p>
                <div className="text-xs text-[#475569]">
                  <strong>Baseline:</strong> {alert.baselineAvg}/wk |{' '}
                  <strong>7-day count:</strong> {alert.currentWindowCount} |{' '}
                  <strong>Supporting IDs:</strong> {alert.supportingGrievanceIds.join(', ')}
                </div>
                <div className="rounded-lg bg-[#F5F7FA] p-2.5 text-xs dark:bg-slate-900">
                  <strong>Suggested Next Step: </strong>
                  {alert.suggestedNextSteps}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2 md:flex-col">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => actionMutation.mutate({ id: alert.id, status: 'acknowledged' })}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Acknowledge
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => actionMutation.mutate({ id: alert.id, status: 'under_review' })}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Mark Reviewing
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    actionMutation.mutate({ id: alert.id, status: 'intervention_created' })
                  }
                >
                  <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Create Intervention
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => actionMutation.mutate({ id: alert.id, status: 'dismissed' })}
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Dismiss
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
