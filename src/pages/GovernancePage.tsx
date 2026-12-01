import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MANDATORY_GUARDRAILS } from '@shared/constants';
import { redactPII } from '@shared/redaction';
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

export const GovernancePage: React.FC = () => {
  const { t, resetDemoAll, isResettingDemo } = useAppContext();
  const queryClient = useQueryClient();
  const [samplePiiInput, setSamplePiiInput] = useState(
    'Name: Ramesh Verma, Phone: +91 9876543210, Aadhaar: 4123 5678 9012, Email: citizen@example.com, House No: 42, Kolar Road — water pipe leaking.',
  );

  const govQuery = useQuery({ queryKey: ['governance'], queryFn: api.getGovernance });
  const integrationsQuery = useQuery({
    queryKey: ['integrations-status'],
    queryFn: api.getIntegrationsStatus,
  });

  const updateMutation = useMutation({
    mutationFn: api.updateGovernance,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['governance'] });
    },
  });

  if (govQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (govQuery.isError || !govQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not load governance settings." />;
  }

  const { settings, auditLogs } = govQuery.data;
  const redactionPreview = redactPII(samplePiiInput);

  return (
    <div>
      <PageHeader
        title={t.nav.governance}
        subtitle="Responsible AI guardrails, pre-AI PII redaction verification, configurable retention policy, and transparent Google Services integration status."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void resetDemoAll()}
            disabled={isResettingDemo}
          >
            Reset Synthetic Demo Store
          </Button>
        }
      />

      <AdvisoryNotice
        text="Transparency Commitment: Google services below report live connection status ONLY when API credentials are configured and verified. Unconfigured services transparently operate in local demo fallback mode."
        className="mb-5"
      />

      {/* Google Services Integration Dashboard */}
      <Card className="mb-6">
        <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
          Google Services Integration Status
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {(integrationsQuery.data?.services ?? []).map((svc) => (
            <div
              key={svc.id}
              className="rounded-xl border border-[#E2E8F0] p-3.5 text-xs dark:border-slate-800"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#10233F] dark:text-slate-100">{svc.name}</span>
                <StatusBadge
                  tone={
                    svc.mode === 'live'
                      ? 'success'
                      : svc.mode === 'demo_fallback'
                        ? 'warning'
                        : 'neutral'
                  }
                  label={
                    svc.mode === 'live'
                      ? 'Live Verified'
                      : svc.mode === 'demo_fallback'
                        ? 'Configured / Fallback'
                        : 'Demo Mode (Not Configured)'
                  }
                />
              </div>
              <p className="mt-1.5 text-[#475569] dark:text-slate-400">{svc.purpose}</p>
              <div className="mt-2 rounded bg-[#F5F7FA] p-2 dark:bg-slate-900">
                <div>
                  <strong>Status:</strong> {svc.detail}
                </div>
                <div className="mt-0.5 text-[#475569]">
                  <strong>Fallback:</strong> {svc.fallbackBehavior}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Mandatory Guardrails */}
        <Card>
          <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
            Mandatory Responsible AI &amp; Privacy Guardrails
          </h2>
          <ul className="space-y-2 text-xs">
            {MANDATORY_GUARDRAILS.map((g) => (
              <li
                key={g}
                className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-2.5 dark:border-slate-800 dark:bg-slate-900"
              >
                {g}
              </li>
            ))}
          </ul>
        </Card>

        {/* Retention & Policy Config + PII Redaction Tester */}
        <div className="space-y-5">
          <Card>
            <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
              Configurable Retention &amp; Privacy Controls
            </h2>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="ret-days" className="font-semibold">
                  Data Retention Policy (Days)
                </label>
                <input
                  id="ret-days"
                  type="number"
                  min={30}
                  max={1825}
                  value={settings.retentionDays}
                  onChange={(e) =>
                    updateMutation.mutate({ retentionDays: Number(e.target.value) || 365 })
                  }
                  className="w-24 rounded-lg border border-[#E2E8F0] px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div className="flex items-center justify-between">
                <label htmlFor="supp-thresh" className="font-semibold">
                  Small-Group Geographic Suppression Threshold
                </label>
                <input
                  id="supp-thresh"
                  type="number"
                  min={3}
                  max={25}
                  value={settings.smallGroupSuppressionThreshold}
                  onChange={(e) =>
                    updateMutation.mutate({
                      smallGroupSuppressionThreshold: Number(e.target.value) || 5,
                    })
                  }
                  className="w-24 rounded-lg border border-[#E2E8F0] px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div className="text-[#475569]">
                <strong>Data Provenance:</strong> {settings.dataProvenanceLabel}
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="mb-2 text-base font-semibold text-[#10233F] dark:text-slate-100">
              Live Pre-AI PII Redaction Gate Tester
            </h2>
            <textarea
              aria-label="Test PII redaction input"
              rows={3}
              value={samplePiiInput}
              onChange={(e) => setSamplePiiInput(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="font-semibold text-emerald-900 dark:text-emerald-200">
                Redacted Output ({redactionPreview.redactionCount} items masked:{' '}
                {redactionPreview.detectedTypes.join(', ') || 'none'})
              </div>
              <p className="mt-1">{redactionPreview.redactedText}</p>
            </div>
          </Card>
        </div>
      </div>

      {/* Audit Trail */}
      <Card>
        <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
          Structured Security &amp; Governance Audit Log (Recent)
        </h2>
        <div className="max-h-64 overflow-auto text-xs">
          <table className="w-full text-left">
            <caption className="sr-only">Recent security and governance audit log entries</caption>
            <thead className="border-b border-[#E2E8F0] text-[#475569] dark:border-slate-700">
              <tr>
                <th scope="col" className="py-2">
                  Timestamp
                </th>
                <th scope="col" className="py-2">
                  Actor
                </th>
                <th scope="col" className="py-2">
                  Action
                </th>
                <th scope="col" className="py-2">
                  Resource
                </th>
                <th scope="col" className="py-2">
                  Detail
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {auditLogs.slice(0, 20).map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap py-1.5 pr-3 text-[#475569]">
                    {log.timestamp.slice(0, 19)}
                  </td>
                  <td className="py-1.5 pr-3 font-medium">{log.actor}</td>
                  <td className="py-1.5 pr-3 font-mono text-[#4F46E5] dark:text-indigo-300">
                    {log.action}
                  </td>
                  <td className="py-1.5 pr-3">{log.resource}</td>
                  <td className="py-1.5 text-[#475569]">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
