import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Edit3, GitMerge, Scissors, XCircle } from '@/components/ui/Icons';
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

export const RootCausesPage: React.FC = () => {
  const { t, language } = useAppContext();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string>('CLU-001');
  const [reason, setReason] = useState('Verified against departmental field log (Demo)');
  const [correctedRootCause, setCorrectedRootCause] = useState('');
  const [mergeTarget, setMergeTarget] = useState('');
  const [splitLabel, setSplitLabel] = useState('');

  const clustersQuery = useQuery({
    queryKey: ['clusters'],
    queryFn: api.getClusters,
  });

  const detailQuery = useQuery({
    queryKey: ['cluster-detail', selectedId],
    queryFn: () => api.getClusterDetail(selectedId),
    enabled: Boolean(selectedId),
  });

  const actionMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      action: 'accepted' | 'rejected' | 'corrected' | 'merged' | 'split';
      updatedRootCause?: string;
      mergeTargetClusterId?: string;
      splitLabel?: string;
      reason: string;
    }) => api.actOnCluster(payload.id, payload),
    onSuccess: (res) => {
      setCorrectedRootCause('');
      setSplitLabel('');
      void queryClient.invalidateQueries({ queryKey: ['clusters'] });
      void queryClient.invalidateQueries({ queryKey: ['cluster-detail', res.cluster.id] });
      void queryClient.invalidateQueries({ queryKey: ['evaluation'] });
    },
  });

  if (clustersQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (clustersQuery.isError || !clustersQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not load root-cause clusters." />;
  }

  const clusters = clustersQuery.data.items;
  const activeCluster = detailQuery.data?.cluster ?? clusters.find((c) => c.id === selectedId) ?? clusters[0];
  const linkedGrievances = detailQuery.data?.grievances ?? [];

  return (
    <div>
      <PageHeader
        title={t.nav.rootCauses}
        subtitle="Hybrid bilingual normalization, service/zone grouping, cosine similarity & AI root-cause clustering with officer review audit."
        badge={`${clusters.length} Active Clusters`}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Cluster List */}
        <div className="space-y-3 lg:col-span-5">
          {clusters.map((cluster) => (
            <button
              key={cluster.id}
              type="button"
              onClick={() => setSelectedId(cluster.id)}
              className={`w-full rounded-xl border p-4 text-left transition-all ${
                activeCluster?.id === cluster.id
                  ? 'border-[#2563EB] bg-blue-50/40 shadow-sm dark:border-indigo-400 dark:bg-indigo-950/30'
                  : 'border-[#E2E8F0] bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#111D30]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#4F46E5] dark:text-indigo-300">
                  {cluster.id} • {cluster.serviceCategory}
                </span>
                <div className="flex gap-1.5">
                  <StatusBadge
                    tone={
                      cluster.emergingTrend === 'spiking'
                        ? 'critical'
                        : cluster.emergingTrend === 'rising'
                          ? 'warning'
                          : 'info'
                    }
                    label={`${cluster.emergingTrend} (${cluster.growthRatePct >= 0 ? '+' : ''}${cluster.growthRatePct}%)`}
                  />
                  <StatusBadge
                    tone={
                      cluster.reviewStatus === 'accepted' || cluster.reviewStatus === 'corrected'
                        ? 'success'
                        : cluster.reviewStatus === 'rejected'
                          ? 'critical'
                          : 'neutral'
                    }
                    label={cluster.reviewStatus}
                  />
                </div>
              </div>
              <h2 className="mt-1.5 text-sm font-semibold text-[#10233F] dark:text-slate-100">
                {language === 'hi' ? cluster.titleHi : cluster.title}
              </h2>
              <p className="mt-1 line-clamp-2 text-xs text-[#475569] dark:text-slate-400">
                {language === 'hi' ? cluster.rootCauseHi : cluster.rootCause}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] font-medium text-[#475569]">
                <span>{cluster.frequency} grievances</span>
                <span>{cluster.repeatCount} repeats</span>
                <span>{cluster.reopenCount} reopened</span>
                <span>Districts: {cluster.districts.join(', ')}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Cluster Detail & Relationship Visual */}
        <div className="space-y-5 lg:col-span-7">
          {activeCluster && (
            <>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#4F46E5] dark:text-indigo-300">
                      {activeCluster.id} • {activeCluster.departments.join(', ')}
                    </div>
                    <h2 className="mt-1 text-lg font-bold text-[#10233F] dark:text-slate-50">
                      {language === 'hi' ? activeCluster.titleHi : activeCluster.title}
                    </h2>
                  </div>
                  <StatusBadge tone="indigo" label={activeCluster.similarityMethod} />
                </div>

                <p className="mt-2 text-sm text-[#0F172A] dark:text-slate-200">
                  <strong>Suggested Root Cause: </strong>
                  {language === 'hi' ? activeCluster.rootCauseHi : activeCluster.rootCause}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-[#F5F7FA] p-3 text-xs dark:bg-slate-900 sm:grid-cols-4">
                  <div>
                    <span className="text-[#475569]">Frequency</span>
                    <div className="font-bold">{activeCluster.frequency}</div>
                  </div>
                  <div>
                    <span className="text-[#475569]">Repeat Count</span>
                    <div className="font-bold text-[#B91C1C] dark:text-red-400">{activeCluster.repeatCount}</div>
                  </div>
                  <div>
                    <span className="text-[#475569]">First Observed</span>
                    <div className="font-bold">{activeCluster.firstObservedAt.slice(0, 10)}</div>
                  </div>
                  <div>
                    <span className="text-[#475569]">Latest Occurrence</span>
                    <div className="font-bold">{activeCluster.latestOccurrenceAt.slice(0, 10)}</div>
                  </div>
                </div>

                {/* Visual Relationship Diagram */}
                <div className="mt-4 rounded-xl border border-[#E2E8F0] p-3 dark:border-slate-800">
                  <div className="mb-2 text-xs font-semibold text-[#475569]">
                    Cluster Causal &amp; Service Relationship Graph
                  </div>
                  <svg
                    viewBox="0 0 640 160"
                    className="h-36 w-full"
                    role="img"
                    aria-label={`Visual relationship diagram linking grievances in ${activeCluster.districts.join(', ')} to ${activeCluster.serviceCategory} and root cause ${activeCluster.id}`}
                  >
                    <line x1="140" y1="45" x2="255" y2="80" stroke="#94A3B8" strokeWidth="2" />
                    <line x1="140" y1="115" x2="255" y2="80" stroke="#94A3B8" strokeWidth="2" />
                    <line x1="395" y1="80" x2="485" y2="80" stroke="#4F46E5" strokeWidth="2.5" />

                    <rect x="10" y="20" width="135" height="44" rx="8" fill="#EFF6FF" stroke="#2563EB" />
                    <text x="77" y="39" textAnchor="middle" fontSize="10" fontWeight="700" fill="#10233F">
                      {activeCluster.frequency} Grievances
                    </text>
                    <text x="77" y="54" textAnchor="middle" fontSize="9" fill="#475569">
                      {activeCluster.repeatCount} repeats
                    </text>

                    <rect x="10" y="92" width="135" height="44" rx="8" fill="#F0FDFA" stroke="#0D9488" />
                    <text x="77" y="111" textAnchor="middle" fontSize="10" fontWeight="700" fill="#10233F">
                      Affected Districts
                    </text>
                    <text x="77" y="126" textAnchor="middle" fontSize="9" fill="#475569">
                      {activeCluster.districts.slice(0, 3).join(', ')}
                    </text>

                    <rect x="255" y="52" width="140" height="56" rx="8" fill="#EEF2FF" stroke="#4F46E5" />
                    <text x="325" y="75" textAnchor="middle" fontSize="10" fontWeight="700" fill="#312E81">
                      {activeCluster.serviceCategory}
                    </text>
                    <text x="325" y="91" textAnchor="middle" fontSize="9" fill="#4338CA">
                      {activeCluster.id}
                    </text>

                    <rect x="485" y="45" width="145" height="70" rx="8" fill="#FEF3C7" stroke="#F59E0B" />
                    <text x="557" y="70" textAnchor="middle" fontSize="10" fontWeight="700" fill="#78350F">
                      Likely Root Cause
                    </text>
                    <text x="557" y="86" textAnchor="middle" fontSize="9" fill="#92400E">
                      Advisory Hypothesis
                    </text>
                    <text x="557" y="100" textAnchor="middle" fontSize="8" fill="#92400E">
                      Human Review Required
                    </text>
                  </svg>
                </div>

                <div className="mt-3 text-xs">
                  <div className="font-semibold text-[#475569]">Supporting Evidence</div>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {activeCluster.supportingEvidence.map((ev) => (
                      <li key={ev}>{ev}</li>
                    ))}
                  </ul>
                  <div className="mt-2 rounded-lg bg-teal-50/70 p-2.5 text-teal-900 dark:bg-teal-950/30 dark:text-teal-200">
                    <strong>Suggested Preventive Action: </strong>
                    {activeCluster.suggestedIntervention}
                  </div>
                </div>

                {/* Human-in-the-loop Controls */}
                <div className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Officer Cluster Review &amp; Correction Controls
                  </div>
                  <div>
                    <label htmlFor="cluster-reason" className="mb-1 block text-xs font-medium">
                      Audit Reason (required)
                    </label>
                    <input
                      id="cluster-reason"
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() =>
                        actionMutation.mutate({
                          id: activeCluster.id,
                          action: 'accepted',
                          reason,
                        })
                      }
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Accept Cluster
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        actionMutation.mutate({
                          id: activeCluster.id,
                          action: 'rejected',
                          reason,
                        })
                      }
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div className="flex gap-1">
                      <input
                        type="text"
                        aria-label="Corrected root cause"
                        placeholder="Edit root cause..."
                        value={correctedRootCause}
                        onChange={(e) => setCorrectedRootCause(e.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={correctedRootCause.trim().length < 5}
                        onClick={() =>
                          actionMutation.mutate({
                            id: activeCluster.id,
                            action: 'corrected',
                            updatedRootCause: correctedRootCause,
                            reason,
                          })
                        }
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="flex gap-1">
                      <select
                        aria-label="Merge target cluster"
                        value={mergeTarget}
                        onChange={(e) => setMergeTarget(e.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="">Merge into...</option>
                        {clusters
                          .filter((c) => c.id !== activeCluster.id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.id}
                            </option>
                          ))}
                      </select>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!mergeTarget}
                        onClick={() =>
                          actionMutation.mutate({
                            id: activeCluster.id,
                            action: 'merged',
                            mergeTargetClusterId: mergeTarget,
                            reason,
                          })
                        }
                      >
                        <GitMerge className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="flex gap-1">
                      <input
                        type="text"
                        aria-label="Split cluster label"
                        placeholder="Split sub-cluster label..."
                        value={splitLabel}
                        onChange={(e) => setSplitLabel(e.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={activeCluster.grievanceIds.length < 2}
                        onClick={() =>
                          actionMutation.mutate({
                            id: activeCluster.id,
                            action: 'split',
                            splitLabel: splitLabel || `${activeCluster.title} (Split)`,
                            reason,
                          })
                        }
                      >
                        <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>

              <Card>
                <h3 className="text-sm font-semibold text-[#10233F] dark:text-slate-100">
                  Human Correction History ({activeCluster.correctionHistory.length})
                </h3>
                {activeCluster.correctionHistory.length === 0 ? (
                  <p className="mt-2 text-xs text-[#475569]">No officer modifications recorded yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2 text-xs">
                    {activeCluster.correctionHistory.map((h) => (
                      <li
                        key={h.id}
                        className="rounded-lg border border-[#E2E8F0] p-2.5 dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>
                            {h.action.toUpperCase()} by {h.actor}
                          </span>
                          <span className="text-[#475569]">{h.timestamp.slice(0, 16)}</span>
                        </div>
                        <p className="mt-1 text-[#475569]">{h.reason}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card>
                <h3 className="text-sm font-semibold text-[#10233F] dark:text-slate-100">
                  Sample Linked Grievances ({linkedGrievances.length} shown)
                </h3>
                <div className="mt-2 max-h-56 space-y-2 overflow-y-auto text-xs">
                  {linkedGrievances.slice(0, 10).map((g) => (
                    <div
                      key={g.id}
                      className="rounded-lg border border-[#E2E8F0] p-2.5 dark:border-slate-800"
                    >
                      <div className="flex justify-between font-semibold">
                        <span>
                          {g.id} • {g.district} ({g.zone})
                        </span>
                        <span>{g.status}</span>
                      </div>
                      <p className="mt-1 text-[#475569] dark:text-slate-300">
                        {g.redactedDescription}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              <AdvisoryNotice text={activeCluster.confidenceNote} />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
