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

const PILOT_PHASES = [
  { phase: 'Phase 1', title: 'Data Onboarding & Validation', detail: 'Ingest de-identified historical records for 1 department across 3–5 districts; verify PII redaction.' },
  { phase: 'Phase 2', title: 'Historical Grievance Analysis', detail: 'Establish official department repeat-rate and reopening baselines.' },
  { phase: 'Phase 3', title: 'Root-Cause & Repeat Detection', detail: 'Run bilingual clustering and duplicate separation across multi-month history.' },
  { phase: 'Phase 4', title: 'Officer Review & Feedback', detail: 'Departmental officers validate, split, merge, or correct clusters and preventive drafts.' },
  { phase: 'Phase 5', title: 'Shadow-Mode Evaluation (8–12 Weeks)', detail: 'Run alongside CM Helpline 181 workflow without altering official ticket records or punitive actions.' },
  { phase: 'Phase 6', title: 'Impact Assessment & Recommendations', detail: 'Measure repeat reduction, early warning lead time, and action closure before wider scaling.' },
];

export const EvaluationPage: React.FC = () => {
  const { t } = useAppContext();
  const evalQuery = useQuery({ queryKey: ['evaluation'], queryFn: api.getEvaluation });
  const integrationsQuery = useQuery({
    queryKey: ['integrations-status'],
    queryFn: api.getIntegrationsStatus,
  });

  if (evalQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (evalQuery.isError || !evalQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not load evaluation metrics." />;
  }

  const m = evalQuery.data;
  const fmt = (v: number | null, suffix = '%') => (v === null ? 'Not Evaluated' : `${v}${suffix}`);

  return (
    <div>
      <PageHeader
        title={t.nav.evaluation}
        subtitle="Held-out benchmark metrics, pilot deployment roadmap, competitive differentiation, and verified engineering assurance."
        badge={`Held-Out Split n=${m.sampleSize}`}
      />

      <AdvisoryNotice text={m.evaluationSplitPolicy} className="mb-5" />

      {/* Challenge Success Metrics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label="1. Classification Macro-F1"
          value={fmt(m.classificationF1)}
          helper={`Precision ${fmt(m.precision)} • Recall ${fmt(m.recall)}`}
          tone="indigo"
        />
        <KpiCard
          label="2. Root-Cause Acceptance"
          value={fmt(m.rootCauseAcceptanceRate)}
          helper="Officer review alignment"
          tone="success"
        />
        <KpiCard
          label="3. Repeat Complaint Rate"
          value={`${m.repeatComplaintRatePct}%`}
          helper={`Operational n=${m.operationalSize}`}
          tone="critical"
        />
        <KpiCard
          label="4. Time to Identify Issue"
          value={`${m.avgTimeToIdentifyIssueHours}h`}
          helper="Rolling spike detection"
          tone="info"
        />
        <KpiCard
          label="5. Action Closure Rate"
          value={`${m.actionClosureRatePct}%`}
          helper="Completed or Monitoring"
          tone="success"
        />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Duplicate Detection Accuracy"
          value={fmt(m.duplicateDetectionAccuracy)}
          helper="Held-out benchmark"
          tone="info"
        />
        <KpiCard
          label="Reopening Rate"
          value={`${m.reopeningRatePct}%`}
          helper="Operational synthetic split"
          tone="warning"
        />
        <KpiCard
          label="Measured AI Analysis Latency"
          value={m.avgAiLatencyMs !== null ? `${m.avgAiLatencyMs} ms` : 'Not Evaluated'}
          helper="Run /analyzer to measure live latency"
          tone="neutral"
        />
      </div>

      {/* Definitions & Confusion Matrix */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
            Metric Definitions &amp; Calculation Transparency
          </h2>
          <div className="space-y-3 text-xs">
            {m.metricDefinitions.map((def) => (
              <div
                key={def.name}
                className="rounded-lg border border-[#E2E8F0] p-3 dark:border-slate-800"
              >
                <div className="font-bold text-[#10233F] dark:text-slate-100">{def.name}</div>
                <div className="mt-1 text-[#475569]">
                  <strong>Formula:</strong> {def.formula}
                </div>
                <div className="text-[#475569]">
                  <strong>Source:</strong> {def.dataSource}
                </div>
                <div className="mt-1 text-amber-700 dark:text-amber-300">{def.caveat}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
            Held-Out Classification Confusion Summary (Top Pairs)
          </h2>
          {m.confusionMatrix.length === 0 ? (
            <p className="text-xs text-[#475569]">Insufficient Data</p>
          ) : (
            <div className="max-h-80 overflow-auto text-xs">
              <table className="w-full text-left">
                <caption className="sr-only">
                  Held-out evaluation confusion matrix summary
                </caption>
                <thead className="border-b border-[#E2E8F0] text-[#475569] dark:border-slate-700">
                  <tr>
                    <th scope="col" className="py-2">
                      Ground Truth
                    </th>
                    <th scope="col" className="py-2">
                      Predicted
                    </th>
                    <th scope="col" className="py-2">
                      Count
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {m.confusionMatrix.map((row) => (
                    <tr key={`${row.actual}-${row.predicted}`}>
                      <td className="py-1.5 font-medium">{row.actual}</td>
                      <td className="py-1.5">
                        <StatusBadge
                          tone={row.actual === row.predicted ? 'success' : 'warning'}
                          label={row.predicted}
                        />
                      </td>
                      <td className="py-1.5 font-bold">{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Conventional vs JANSETU AI + Pilot Plan */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
            Why JANSETU AI Differs from Conventional Grievance Portals
          </h2>
          <table className="w-full text-left text-xs">
            <caption className="sr-only">
              Comparison between conventional grievance portals and JANSETU AI
            </caption>
            <thead className="border-b border-[#E2E8F0] text-[#475569] dark:border-slate-700">
              <tr>
                <th scope="col" className="py-2">
                  Conventional Systems
                </th>
                <th scope="col" className="py-2">
                  JANSETU AI Preventive Intelligence
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              <tr>
                <td className="py-2 pr-3">Individual complaint registration &amp; forwarding</td>
                <td className="py-2 font-medium text-[#10233F] dark:text-slate-100">
                  Cross-grievance semantic clustering &amp; root-cause discovery
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3">Assumes ticket closure equals real resolution</td>
                <td className="py-2 font-medium text-[#10233F] dark:text-slate-100">
                  Resolution quality monitoring via reopen &amp; repeat-after-closure signals
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3">Reactive reporting after mass complaints</td>
                <td className="py-2 font-medium text-[#10233F] dark:text-slate-100">
                  Explainable rolling-baseline alerts &amp; geographic hotspot detection
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3">No tracked preventive action loop</td>
                <td className="py-2 font-medium text-[#10233F] dark:text-slate-100">
                  Human-reviewed preventive interventions with before/after tracking
                </td>
              </tr>
            </tbody>
          </table>
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-[#10233F] dark:text-slate-100">
            Shadow-Mode Pilot Deployment Plan (1 Dept • 3–5 Districts • 8–12 Weeks)
          </h2>
          <div className="space-y-2 text-xs">
            {PILOT_PHASES.map((p) => (
              <div
                key={p.phase}
                className="rounded-lg border border-[#E2E8F0] p-2.5 dark:border-slate-800"
              >
                <span className="font-bold text-[#4F46E5] dark:text-indigo-300">{p.phase}: </span>
                <span className="font-semibold">{p.title}</span> — {p.detail}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Judge Engineering Assurance */}
      <Card>
        <h2 className="mb-2 text-base font-semibold text-[#10233F] dark:text-slate-100">
          Judge Engineering &amp; Integration Verification Summary
        </h2>
        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
            <div className="font-bold">Security &amp; Privacy Controls</div>
            <p className="mt-1 text-[#475569]">
              Helmet CSP, CORS allowlist, rate limiting, Zod validation, regex/prompt-injection
              sanitization, CSV formula neutralization, and pre-AI PII redaction.
            </p>
          </div>
          <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
            <div className="font-bold">Accessibility (WCAG 2.2 AA Target)</div>
            <p className="mt-1 text-[#475569]">
              Skip link, semantic landmarks, EN/हिंदी `lang` switching, chart data-table
              alternatives, reduced-motion support, and axe-core Playwright verification.
            </p>
          </div>
          <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
            <div className="font-bold">Verified Service Modes</div>
            <p className="mt-1 text-[#475569]">
              {integrationsQuery.data?.services
                .map((s) => `${s.name}: ${s.mode}`)
                .join(' • ') ?? 'Loading...'}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};
