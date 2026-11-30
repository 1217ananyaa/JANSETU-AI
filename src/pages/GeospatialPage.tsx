import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MP_DISTRICTS, SERVICE_TAXONOMY } from '@shared/constants';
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
import { useNavigate } from 'react-router-dom';

export const GeospatialPage: React.FC = () => {
  const { t, setFilters } = useAppContext();
  const navigate = useNavigate();
  const [department, setDepartment] = useState('All');
  const [selectedDistrict, setSelectedDistrict] = useState('Bhopal');

  const dashQuery = useQuery({
    queryKey: ['geo-dashboard', department],
    queryFn: () => api.getDashboard({ department: department === 'All' ? undefined : department }),
  });

  const integrationsQuery = useQuery({
    queryKey: ['integrations-status'],
    queryFn: api.getIntegrationsStatus,
  });

  if (dashQuery.isLoading) return <SkeletonBlock className="h-96 w-full" />;
  if (dashQuery.isError || !dashQuery.data) {
    return <EmptyState title={t.common.errorLoad} description="Could not load geospatial data." />;
  }

  const mapsIntegration = integrationsQuery.data?.services.find((s) => s.id === 'maps');
  const districts = dashQuery.data.districtDistribution;
  const maxTotal = Math.max(1, ...districts.map((d) => d.total));
  const selected = districts.find((d) => d.district === selectedDistrict) ?? districts[0];

  return (
    <div>
      <PageHeader
        title={t.nav.geospatial}
        subtitle="District-level aggregated grievance density and repeat-complaint hotspots across Madhya Pradesh (no private citizen locations displayed)."
        badge={mapsIntegration?.mode === 'live' ? 'Google Maps Live + GeoJSON' : 'Demo District Map Fallback'}
        actions={
          <select
            aria-label="Filter map by department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="All">All Departments</option>
            {SERVICE_TAXONOMY.map((s) => (
              <option key={s.department} value={s.department}>
                {s.department}
              </option>
            ))}
          </select>
        }
      />

      <AdvisoryNotice
        text="Privacy Protection: All geospatial markers represent district-level aggregates only. Private residential coordinates are never plotted, and cohorts with fewer than 5 records are automatically suppressed."
        className="mb-5"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
              Madhya Pradesh District Hotspot Intelligence Map
            </h2>
            <StatusBadge
              tone={mapsIntegration?.mode === 'live' ? 'success' : 'info'}
              label={
                mapsIntegration?.mode === 'live'
                  ? 'Google Maps Key Configured'
                  : 'Local SVG District Fallback (Demo Data)'
              }
            />
          </div>

          {/* Interactive SVG MP Map */}
          <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-950">
            <svg
              viewBox="0 0 100 78"
              className="h-80 w-full"
              role="img"
              aria-label="Interactive Madhya Pradesh district grievance hotspot map"
            >
              {/* Stylized MP State Boundary Polygon */}
              <polygon
                points="15,48 22,38 35,34 45,10 54,12 58,28 72,30 88,35 84,52 72,62 56,64 42,68 25,70 14,60"
                fill="#E2E8F0"
                fillOpacity="0.45"
                stroke="#64748B"
                strokeWidth="0.6"
              />
              {MP_DISTRICTS.map((meta) => {
                const stat = districts.find((d) => d.district === meta.name);
                const total = stat?.total ?? 0;
                const ratio = total / maxTotal;
                const radius = 2.2 + ratio * 3.4;
                const isSelected = selected?.district === meta.name;
                const fill =
                  (stat?.repeatRatePct ?? 0) >= 44
                    ? '#EF4444'
                    : (stat?.repeatRatePct ?? 0) >= 36
                      ? '#F59E0B'
                      : '#2563EB';

                return (
                  <g
                    key={meta.name}
                    onClick={() => setSelectedDistrict(meta.name)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={meta.mapX}
                      cy={meta.mapY}
                      r={radius + 1.8}
                      fill={fill}
                      fillOpacity={0.2}
                    />
                    <circle
                      cx={meta.mapX}
                      cy={meta.mapY}
                      r={radius}
                      fill={fill}
                      stroke={isSelected ? '#0F172A' : '#FFFFFF'}
                      strokeWidth={isSelected ? 0.9 : 0.4}
                    />
                    <text
                      x={meta.mapX}
                      y={meta.mapY - radius - 1.2}
                      textAnchor="middle"
                      fontSize="2.7"
                      fontWeight={isSelected ? '700' : '600'}
                      fill="#0F172A"
                    >
                      {meta.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          {selected && (
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#10233F] dark:text-slate-50">
                  {selected.district} District Summary
                </h2>
                <StatusBadge
                  tone={selected.repeatRatePct >= 42 ? 'critical' : 'warning'}
                  label={`${selected.repeatRatePct}% Repeat Rate`}
                />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
                  <dt className="text-[#475569]">Total Grievances</dt>
                  <dd className="mt-1 text-xl font-bold">
                    {selected.suppressed ? 'Suppressed (<5)' : selected.total}
                  </dd>
                </div>
                <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
                  <dt className="text-[#475569]">Repeat Complaints</dt>
                  <dd className="mt-1 text-xl font-bold text-[#B91C1C] dark:text-red-400">
                    {selected.suppressed ? 'Suppressed' : selected.repeats}
                  </dd>
                </div>
                <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
                  <dt className="text-[#475569]">Reopened Cases</dt>
                  <dd className="mt-1 text-xl font-bold text-[#F59E0B]">
                    {selected.suppressed ? 'Suppressed' : selected.reopened}
                  </dd>
                </div>
                <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
                  <dt className="text-[#475569]">Top Recurring Service</dt>
                  <dd className="mt-1 text-sm font-bold">{selected.topCategory}</dd>
                </div>
              </dl>
              <Button
                className="mt-4 w-full"
                onClick={() => {
                  setFilters({
                    district: selected.district,
                    department: department === 'All' ? undefined : department,
                  });
                  navigate('/explorer');
                }}
              >
                Drill Down into {selected.district} Records
              </Button>
            </Card>
          )}

          <Card>
            <h3 className="mb-2 text-sm font-semibold text-[#10233F] dark:text-slate-100">
              District Comparison Table
            </h3>
            <div className="max-h-60 overflow-auto text-xs">
              <table className="w-full text-left">
                <thead className="border-b border-[#E2E8F0] dark:border-slate-700">
                  <tr>
                    <th className="py-1.5">District</th>
                    <th className="py-1.5">Total</th>
                    <th className="py-1.5">Repeat %</th>
                    <th className="py-1.5">Top Category</th>
                  </tr>
                </thead>
                <tbody>
                  {districts.map((d) => (
                    <tr
                      key={d.district}
                      onClick={() => setSelectedDistrict(d.district)}
                      className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-1.5 font-semibold">{d.district}</td>
                      <td className="py-1.5">{d.suppressed ? '<5' : d.total}</td>
                      <td className="py-1.5">{d.repeatRatePct}%</td>
                      <td className="py-1.5">{d.topCategory}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
