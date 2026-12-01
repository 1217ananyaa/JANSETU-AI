import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Printer } from '@/components/ui/Icons';
import { MP_DISTRICTS, SERVICE_TAXONOMY } from '@shared/constants';
import { toCsv } from '@shared/csv';
import { buildSimplePdfBlob } from '@/utils/pdf';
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

const REPORT_TYPES = [
  'Executive grievance summary',
  'District performance report',
  'Department performance report',
  'Repeat complaint analysis',
  'Root-cause intelligence report',
  'Resolution quality report',
  'Preventive intervention report',
  'Emerging issue report',
  'Model evaluation report',
] as const;

export const ReportsPage: React.FC = () => {
  const { t, language } = useAppContext();
  const [reportType, setReportType] = useState<(typeof REPORT_TYPES)[number]>(REPORT_TYPES[0]);
  const [district, setDistrict] = useState('All');
  const [department, setDepartment] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const dashQuery = useQuery({
    queryKey: ['report-dash', district, department, dateFrom, dateTo],
    queryFn: () =>
      api.getDashboard({
        district: district === 'All' ? undefined : district,
        department: department === 'All' ? undefined : department,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
  });

  const evalQuery = useQuery({ queryKey: ['evaluation'], queryFn: api.getEvaluation });
  const clustersQuery = useQuery({ queryKey: ['clusters'], queryFn: api.getClusters });

  if (dashQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (dashQuery.isError || !dashQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not generate report metrics." />;
  }

  const d = dashQuery.data;
  const generatedAt = new Date().toISOString();

  const exportCsv = () => {
    const csv = toCsv(
      ['Report Type', 'District', 'Department', 'Total', 'Repeats', 'Repeat Rate %', 'Avg Quality'],
      d.departmentDistribution.map((row) => [
        reportType,
        district,
        row.department,
        row.total,
        row.repeats,
        row.repeatRatePct,
        row.avgQuality,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jansetu-report-${reportType.toLowerCase().replace(/\s+/g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const lines = [
      'SYNTHETIC DEMONSTRATION REPORT - NOT OFFICIAL CM HELPLINE 181 DATA',
      `JANSETU AI - ${reportType}`,
      `Generated: ${generatedAt}`,
      `Filters: District=${district} | Department=${department}`,
      '',
      `Total Operational Grievances: ${d.kpis.totalGrievances}`,
      `Resolved / Closed: ${d.kpis.resolvedGrievances} | Pending: ${d.kpis.pendingGrievances}`,
      `Repeat Complaints: ${d.kpis.repeatComplaints} (${d.kpis.repeatComplaintRatePct}%)`,
      `Reopened Grievances: ${d.kpis.reopenedGrievances} (${d.kpis.reopeningRatePct}%)`,
      `Active Root-Cause Clusters: ${d.kpis.activeRootCauseClusters} | Emerging Alerts: ${d.kpis.emergingIssues}`,
      `Preventive Interventions: ${d.kpis.preventiveInterventions} (Closure Rate: ${d.kpis.actionClosureRatePct}%)`,
      `Avg Resolution Time: ${d.kpis.avgResolutionHours}h | Quality Score: ${d.kpis.avgResolutionQualityScore}/100`,
      '',
      'Executive Summary:',
      d.executiveBriefing.summaryEn,
      '',
      'Top Recurring Service Failures:',
      ...d.topRecurringFailures
        .slice(0, 6)
        .map(
          (f) => `- ${f.serviceCategory} (${f.department}): ${f.repeatCount} repeats (${f.repeatRatePct}%)`,
        ),
    ];
    const blob = buildSimplePdfBlob(lines);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jansetu-${reportType.toLowerCase().replace(/\s+/g, '-')}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title={t.nav.reports}
        subtitle="Generate official-format bilingual governance reports with CSV/PDF export and synthetic-data provenance watermark."
        badge="Synthetic Demo Watermarked"
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.exportCsv}
            </Button>
            <Button variant="primary" size="sm" onClick={exportPdf}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.exportPdf}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.print}
            </Button>
          </>
        }
      />

      <Card className="no-print mb-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="md:col-span-2">
            <label htmlFor="report-type" className="mb-1 block text-xs font-semibold">
              Report Template
            </label>
            <select
              id="report-type"
              value={reportType}
              onChange={(e) => setReportType(e.target.value as (typeof REPORT_TYPES)[number])}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              {REPORT_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rep-dist" className="mb-1 block text-xs font-semibold">
              District
            </label>
            <select
              id="rep-dist"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="All">All Districts</option>
              {MP_DISTRICTS.map((dist) => (
                <option key={dist.name} value={dist.name}>
                  {dist.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rep-dept" className="mb-1 block text-xs font-semibold">
              Department
            </label>
            <select
              id="rep-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="All">All Departments</option>
              {SERVICE_TAXONOMY.map((s) => (
                <option key={s.department} value={s.department}>
                  {s.department}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label htmlFor="rep-from" className="mb-1 block text-xs font-semibold">
                From
              </label>
              <input
                id="rep-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label htmlFor="rep-to" className="mb-1 block text-xs font-semibold">
                To
              </label>
              <input
                id="rep-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Printable Report Surface */}
      <Card className="relative overflow-hidden">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-slate-800">
          <div>
            <StatusBadge tone="warning" label="SYNTHETIC DEMONSTRATION REPORT" />
            <h2 className="mt-2 text-xl font-bold text-[#10233F] dark:text-slate-50">
              JANSETU AI — {reportType}
            </h2>
            <p className="text-xs text-[#475569]">
              Source: Seeded Synthetic Demonstration Dataset (n={d.kpis.totalGrievances}) •
              Generated: {generatedAt}
            </p>
          </div>
          <div className="text-right text-xs text-[#475569]">
            <div>District: {district}</div>
            <div>Department: {department}</div>
          </div>
        </div>

        <div className="mb-4 rounded-lg bg-[#F5F7FA] p-3.5 text-sm dark:bg-slate-900">
          <div className="text-xs font-bold uppercase text-[#4F46E5] dark:text-indigo-300">
            {language === 'hi' ? 'द्विभाषी कार्यकारी सारांश' : 'Bilingual Executive Summary'}
          </div>
          <p className="mt-1.5">{d.executiveBriefing.summaryEn}</p>
          <p className="mt-2 font-devanagari text-xs text-[#475569] dark:text-slate-300">
            {d.executiveBriefing.summaryHi}
          </p>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div className="rounded-lg border border-[#E2E8F0] p-3 dark:border-slate-800">
            <div className="text-[#475569]">Total Grievances</div>
            <div className="text-lg font-bold">{d.kpis.totalGrievances}</div>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] p-3 dark:border-slate-800">
            <div className="text-[#475569]">Repeat Rate</div>
            <div className="text-lg font-bold text-[#B91C1C] dark:text-red-400">
              {d.kpis.repeatComplaintRatePct}%
            </div>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] p-3 dark:border-slate-800">
            <div className="text-[#475569]">SLA Compliance</div>
            <div className="text-lg font-bold text-[#10B981]">
              {d.kpis.slaComplianceRatePct}%
            </div>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] p-3 dark:border-slate-800">
            <div className="text-[#475569]">Evaluation Macro-F1</div>
            <div className="text-lg font-bold text-[#4F46E5]">
              {evalQuery.data?.classificationF1 !== null && evalQuery.data?.classificationF1 !== undefined
                ? `${evalQuery.data.classificationF1}%`
                : 'Not Evaluated'}
            </div>
          </div>
        </div>

        <h3 className="mb-2 text-sm font-semibold text-[#10233F] dark:text-slate-100">
          Department &amp; Cluster Metrics Breakdown
        </h3>
        <div className="overflow-x-auto text-xs">
          <table className="w-full text-left">
            <caption className="sr-only">Department and cluster metrics breakdown</caption>
            <thead className="border-b border-[#E2E8F0] text-[#475569] dark:border-slate-700">
              <tr>
                <th scope="col" className="py-2">
                  Department
                </th>
                <th scope="col" className="py-2">
                  Total
                </th>
                <th scope="col" className="py-2">
                  Repeats
                </th>
                <th scope="col" className="py-2">
                  Repeat Rate
                </th>
                <th scope="col" className="py-2">
                  Avg Quality Score
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {d.departmentDistribution.map((row) => (
                <tr key={row.department}>
                  <td className="py-2 font-medium">{row.department}</td>
                  <td className="py-2">{row.total}</td>
                  <td className="py-2">{row.repeats}</td>
                  <td className="py-2">{row.repeatRatePct}%</td>
                  <td className="py-2">{row.avgQuality}/100</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {clustersQuery.data && (
          <div className="mt-4 border-t border-[#E2E8F0] pt-3 text-xs dark:border-slate-800">
            <strong>Active Root-Cause Clusters Covered:</strong>{' '}
            {clustersQuery.data.items.map((c) => `${c.id} (${c.serviceCategory})`).join(' • ')}
          </div>
        )}

        <AdvisoryNotice
          text="Disclaimer: Synthetic demonstration report generated for hackathon evaluation. Official CM Helpline 181 baseline figures must be sourced directly from the Public Service Management Department."
          className="mt-4"
        />
      </Card>
    </div>
  );
};
