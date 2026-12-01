import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Sparkles } from '@/components/ui/Icons';
import { api } from '@/services/api';
import { useAppContext } from '@/context/AppContext';
import { GlobalFilterBar } from '@/components/dashboard/GlobalFilterBar';
import {
  AdvisoryNotice,
  Button,
  Card,
  ChartWithTableFallback,
  EmptyState,
  KpiCard,
  PageHeader,
  SkeletonBlock,
  StatusBadge,
} from '@/components/ui/Primitives';

export const ExecutiveDashboardPage: React.FC = () => {
  const { filters, setFilters, t, language } = useAppContext();
  const navigate = useNavigate();
  const [trendTable, setTrendTable] = useState(false);
  const [deptTable, setDeptTable] = useState(false);

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', filters],
    queryFn: () => api.getDashboard(filters),
  });

  const alertsQuery = useQuery({
    queryKey: ['alerts'],
    queryFn: api.getAlerts,
  });

  const interventionsQuery = useQuery({
    queryKey: ['interventions'],
    queryFn: api.getInterventions,
  });

  const drillDownToExplorer = (patch: Partial<typeof filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    navigate('/explorer');
  };

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonBlock className="h-16 w-full" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-24 w-full" />
          ))}
        </div>
        <SkeletonBlock className="h-72 w-full" />
      </div>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <EmptyState
        title={t.common.errorLoad}
        description="Verify the Express API server is running on port 4000."
        action={<Button onClick={() => void dashboardQuery.refetch()}>{t.common.retry}</Button>}
      />
    );
  }

  const data = dashboardQuery.data;
  const k = data.kpis;
  const alerts = alertsQuery.data?.items ?? [];
  const interventions = interventionsQuery.data?.items ?? [];

  return (
    <div>
      <PageHeader
        title={t.nav.dashboard}
        subtitle="Do not just resolve the complaint — identify and prevent the root cause creating the complaint."
        badge={`${k.totalGrievances.toLocaleString()} Active Records`}
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate('/reports')}>
            {t.nav.reports}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        }
      />

      <GlobalFilterBar />

      {/* AI Executive Briefing */}
      <Card className="mb-5 border-l-4 border-l-[#4F46E5]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#10233F] dark:text-slate-100">
              {language === 'hi' ? 'AI कार्यकारी सारांश' : 'AI-Generated Executive Briefing'}
            </h2>
          </div>
          <StatusBadge
            tone={data.executiveBriefing.mode === 'gemini' ? 'success' : 'indigo'}
            label={
              data.executiveBriefing.mode === 'gemini'
                ? 'Gemini Live Briefing'
                : 'Deterministic Demo Briefing'
            }
          />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[#0F172A] dark:text-slate-200">
          {language === 'hi' ? data.executiveBriefing.summaryHi : data.executiveBriefing.summaryEn}
        </p>
        <ul className="mt-2.5 flex flex-wrap gap-3 text-xs text-[#475569] dark:text-slate-400">
          {data.executiveBriefing.highlights.map((h) => (
            <li
              key={h}
              className="rounded-md bg-[#F5F7FA] px-2.5 py-1 dark:bg-slate-800/80"
            >
              {h}
            </li>
          ))}
        </ul>
      </Card>

      {/* 12 Dynamic KPIs */}
      <div className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <KpiCard
          label={t.kpis.totalGrievances}
          value={k.totalGrievances.toLocaleString()}
          helper="Click to explore records"
          tone="info"
          onClick={() => navigate('/explorer')}
        />
        <KpiCard
          label={t.kpis.resolvedGrievances}
          value={k.resolvedGrievances.toLocaleString()}
          helper={`SLA compliance: ${k.slaComplianceRatePct}%`}
          tone="success"
          onClick={() => drillDownToExplorer({ status: 'Resolved' })}
        />
        <KpiCard
          label={t.kpis.pendingGrievances}
          value={k.pendingGrievances.toLocaleString()}
          helper="Open / In Progress / Reopened"
          tone="warning"
          onClick={() => drillDownToExplorer({ status: 'Open' })}
        />
        <KpiCard
          label={t.kpis.repeatComplaints}
          value={k.repeatComplaints.toLocaleString()}
          helper="Click to inspect patterns"
          tone="critical"
          onClick={() => navigate('/repeats')}
        />
        <KpiCard
          label={t.kpis.repeatRate}
          value={`${k.repeatComplaintRatePct}%`}
          helper="Of filtered grievances"
          tone={k.repeatComplaintRatePct > 35 ? 'critical' : 'warning'}
          onClick={() => navigate('/repeats')}
        />
        <KpiCard
          label={t.kpis.reopenedGrievances}
          value={k.reopenedGrievances.toLocaleString()}
          helper={`Reopen rate: ${k.reopeningRatePct}%`}
          tone="critical"
          onClick={() => drillDownToExplorer({ status: 'Reopened' })}
        />
        <KpiCard
          label={t.kpis.activeClusters}
          value={k.activeRootCauseClusters}
          helper="Grouped service failures"
          tone="indigo"
          onClick={() => navigate('/root-causes')}
        />
        <KpiCard
          label={t.kpis.emergingIssues}
          value={k.emergingIssues}
          helper="Statistical spike alerts"
          tone="warning"
          onClick={() => navigate('/alerts')}
        />
        <KpiCard
          label={t.kpis.interventions}
          value={k.preventiveInterventions}
          helper="Tracked preventive actions"
          tone="info"
          onClick={() => navigate('/interventions')}
        />
        <KpiCard
          label={t.kpis.actionClosureRate}
          value={`${k.actionClosureRatePct}%`}
          helper="Completed or Monitoring"
          tone="success"
          onClick={() => navigate('/interventions')}
        />
        <KpiCard
          label={t.kpis.avgResolutionTime}
          value={`${k.avgResolutionHours}h`}
          helper="Mean submission to resolution"
          tone="neutral"
          onClick={() => navigate('/quality')}
        />
        <KpiCard
          label={t.kpis.resolutionQuality}
          value={`${k.avgResolutionQualityScore}/100`}
          helper="Heuristic + feedback composite"
          tone={k.avgResolutionQualityScore >= 70 ? 'success' : 'warning'}
          onClick={() => navigate('/quality')}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartWithTableFallback
          title="Grievance & Repeat Complaint Trend (Weekly)"
          summary="Weekly total volume versus repeat and reopened grievances."
          showTable={trendTable}
          onToggleTable={() => setTrendTable((v) => !v)}
          tableViewLabel={t.common.tableView}
          chartViewLabel={t.common.chartView}
          chart={
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.volumeTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total Grievances"
                    stroke="#2563EB"
                    fill="#2563EB"
                    fillOpacity={0.18}
                  />
                  <Area
                    type="monotone"
                    dataKey="repeats"
                    name="Repeat Complaints"
                    stroke="#EF4444"
                    fill="#EF4444"
                    fillOpacity={0.18}
                  />
                  <Area
                    type="monotone"
                    dataKey="reopened"
                    name="Reopened"
                    stroke="#F59E0B"
                    fill="#F59E0B"
                    fillOpacity={0.15}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          }
          table={
            <div className="max-h-72 overflow-auto">
              <table className="w-full text-left text-xs">
                <caption className="sr-only">Weekly grievance and repeat trend data</caption>
                <thead className="border-b border-[#E2E8F0] dark:border-slate-700">
                  <tr>
                    <th scope="col" className="py-2">
                      Week
                    </th>
                    <th scope="col" className="py-2">
                      Total
                    </th>
                    <th scope="col" className="py-2">
                      Repeats
                    </th>
                    <th scope="col" className="py-2">
                      Reopened
                    </th>
                    <th scope="col" className="py-2">
                      Resolved
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.volumeTrend.map((row) => (
                    <tr key={row.date} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="py-1.5 font-medium">{row.date}</td>
                      <td className="py-1.5">{row.total}</td>
                      <td className="py-1.5">{row.repeats}</td>
                      <td className="py-1.5">{row.reopened}</td>
                      <td className="py-1.5">{row.resolved}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          }
        />

        <ChartWithTableFallback
          title="Department-wise Volume & Repeat Complaints"
          summary="Click department rows in table or explore to filter underlying complaints."
          showTable={deptTable}
          onToggleTable={() => setDeptTable((v) => !v)}
          tableViewLabel={t.common.tableView}
          chartViewLabel={t.common.chartView}
          chart={
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.departmentDistribution.slice(0, 7)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis
                    dataKey="department"
                    type="category"
                    width={150}
                    tick={{ fontSize: 10 }}
                  />
                  <Tooltip />
                  <Bar dataKey="total" name="Total" fill="#2563EB" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="repeats" name="Repeats" fill="#0D9488" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          }
          table={
            <div className="max-h-72 overflow-auto">
              <table className="w-full text-left text-xs">
                <caption className="sr-only">Department volume and repeat complaint breakdown</caption>
                <thead className="border-b border-[#E2E8F0] dark:border-slate-700">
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
                      Repeat %
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.departmentDistribution.map((d) => (
                    <tr key={d.department} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="py-1.5">
                        <button
                          type="button"
                          onClick={() => drillDownToExplorer({ department: d.department })}
                          className="font-medium text-[#2563EB] hover:underline dark:text-indigo-300"
                        >
                          {d.department}
                        </button>
                      </td>
                      <td className="py-1.5">{d.total}</td>
                      <td className="py-1.5">{d.repeats}</td>
                      <td className="py-1.5">{d.repeatRatePct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          }
        />
      </div>

      {/* District, Root-Cause, Failures, Priority Feed, Interventions */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
              District Repeat Hotspots
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/geospatial')}>
              Map View
            </Button>
          </div>
          <div className="space-y-2.5">
            {data.districtDistribution.slice(0, 6).map((d) => (
              <button
                key={d.district}
                type="button"
                onClick={() => drillDownToExplorer({ district: d.district })}
                className="flex w-full items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2 text-left text-xs transition-colors hover:border-[#2563EB] dark:border-slate-800 dark:hover:border-indigo-400"
              >
                <div>
                  <div className="font-semibold text-[#0F172A] dark:text-slate-100">
                    {d.district}
                  </div>
                  <div className="text-[#475569] dark:text-slate-400">
                    {d.suppressed ? 'Privacy suppressed (<5)' : `Top: ${d.topCategory}`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">{d.total}</div>
                  <div className="text-[#B91C1C] dark:text-red-400">{d.repeatRatePct}% repeat</div>
                </div>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
              Top Root-Cause Clusters
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/root-causes')}>
              Explore All
            </Button>
          </div>
          <div className="space-y-2.5">
            {data.rootCauseDistribution.slice(0, 5).map((c) => (
              <button
                key={c.clusterId}
                type="button"
                onClick={() => navigate('/root-causes')}
                className="flex w-full items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2 text-left text-xs hover:border-[#2563EB] dark:border-slate-800"
              >
                <div className="min-w-0 pr-2">
                  <div className="font-semibold text-[#4F46E5] dark:text-indigo-300">
                    {c.clusterId}
                  </div>
                  <div className="truncate text-[#0F172A] dark:text-slate-100">{c.label}</div>
                </div>
                <StatusBadge
                  tone={c.trend === 'spiking' ? 'critical' : c.trend === 'rising' ? 'warning' : 'info'}
                  label={`${c.count} (${c.trend})`}
                />
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
              Top Recurring Service Failures
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/quality')}>
              Quality Audit
            </Button>
          </div>
          <div className="space-y-2.5">
            {data.topRecurringFailures.slice(0, 5).map((f) => (
              <div
                key={f.serviceCategory}
                className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs dark:border-slate-800"
              >
                <div>
                  <div className="font-semibold text-[#0F172A] dark:text-slate-100">
                    {f.serviceCategory}
                  </div>
                  <div className="text-[#475569] dark:text-slate-400">{f.department}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[#B91C1C] dark:text-red-400">{f.repeatCount} repeats</div>
                  <div className="text-[#475569]">{f.repeatRatePct}% rate</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Priority Feed & Recent Interventions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
              Priority Issue Feed (Early Warning Signals)
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/alerts')}>
              Manage Alerts
            </Button>
          </div>
          <div className="space-y-2.5">
            {alerts.slice(0, 4).map((a) => (
              <div
                key={a.id}
                className="rounded-lg border border-[#E2E8F0] p-3 text-xs dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                    {a.id}: {a.title}
                  </span>
                  <StatusBadge
                    tone={a.severity === 'critical' ? 'critical' : a.severity === 'high' ? 'warning' : 'info'}
                    label={`+${a.pctChange}% vs baseline`}
                  />
                </div>
                <p className="mt-1 text-[#475569] dark:text-slate-400">{a.detectedPattern}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
              Recent Preventive Intervention Activity
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/interventions')}>
              Tracker
            </Button>
          </div>
          <div className="space-y-2.5">
            {interventions.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[#E2E8F0] p-3 text-xs dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                    {item.id} — {item.title}
                  </span>
                  <StatusBadge
                    tone={
                      item.status === 'Completed' || item.status === 'Monitoring'
                        ? 'success'
                        : item.status === 'In Progress'
                          ? 'info'
                          : 'indigo'
                    }
                    label={item.status}
                  />
                </div>
                <p className="mt-1 text-[#475569] dark:text-slate-400">{item.outcomeEvaluation}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <AdvisoryNotice text={t.common.advisoryNotice} className="mt-5" />
    </div>
  );
};
