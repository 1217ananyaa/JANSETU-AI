import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Plus, Search, Upload } from '@/components/ui/Icons';
import { MP_DISTRICTS, SERVICE_TAXONOMY } from '@shared/constants';
import type { GrievanceRecord } from '@shared/types';
import { api, buildFilterParams } from '@/services/api';
import { useAppContext } from '@/context/AppContext';
import { GlobalFilterBar } from '@/components/dashboard/GlobalFilterBar';
import {
  Button,
  Card,
  EmptyState,
  ModalDrawer,
  PageHeader,
  SkeletonBlock,
  StatusBadge,
} from '@/components/ui/Primitives';

export const GrievanceExplorerPage: React.FC = () => {
  const { filters, setFilters, t } = useAppContext();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState(filters.search ?? '');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<'submittedAt' | 'priority' | 'status' | 'district'>(
    'submittedAt',
  );
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selected, setSelected] = useState<GrievanceRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // Form states
  const [newDesc, setNewDesc] = useState('');
  const [newDistrict, setNewDistrict] = useState('Bhopal');
  const [newZone, setNewZone] = useState(MP_DISTRICTS[0]!.zones[0]!);
  const [newCategory, setNewCategory] = useState('Water supply');
  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [importText, setImportText] = useState(
    'id,description,district,serviceCategory,status,priority\nDEMO-901,"Low water pressure in Kolar zone for 4 days",Bhopal,Water supply,Open,High\nDEMO-902,"Invalid row missing description",Bhopal,Water supply,Open,Low',
  );
  const [importFeedback, setImportFeedback] = useState<{
    importedCount: number;
    errorCount: number;
    errors: Array<{ row: number; reason: string }>;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setFilters((prev) => ({
        ...prev,
        search: searchInput.trim() || undefined,
      }));
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput, setFilters]);

  const listQuery = useQuery({
    queryKey: ['grievances', filters, page, sortBy, sortDir],
    queryFn: () => api.getGrievances(filters, page, 15, sortBy, sortDir),
  });

  const createMutation = useMutation({
    mutationFn: api.createGrievance,
    onSuccess: () => {
      setNewDesc('');
      setCreateOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['grievances'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const importMutation = useMutation({
    mutationFn: api.importDataset,
    onSuccess: (res) => {
      setImportFeedback(res);
      void queryClient.invalidateQueries({ queryKey: ['grievances'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const exportRecords = (format: 'csv' | 'json') => {
    const qs = buildFilterParams(filters);
    window.open(`/api/grievances/export?format=${format}${qs ? `&${qs}` : ''}`, '_blank');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setImportFeedback({
        importedCount: 0,
        errorCount: 1,
        errors: [{ row: 0, reason: 'File exceeds 2 MB demonstration upload limit.' }],
      });
      return;
    }
    const text = await file.text();
    setImportFormat(file.name.toLowerCase().endsWith('.json') ? 'json' : 'csv');
    setImportText(text);
  };

  return (
    <div>
      <PageHeader
        title={t.nav.explorer}
        subtitle="Search, filter, import, validate, and export de-identified CM Helpline 181 grievance records."
        badge={`${listQuery.data?.total ?? 0} ${t.common.records}`}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import CSV / JSON
            </Button>
            <Button variant="secondary" size="sm" onClick={() => exportRecords('csv')}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.exportCsv}
            </Button>
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Demo Grievance
            </Button>
          </>
        }
      />

      <GlobalFilterBar />

      <Card className="mb-4 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search grievances"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="sort-by" className="font-medium text-[#475569]">
              Sort:
            </label>
            <select
              id="sort-by"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'submittedAt' | 'priority' | 'status' | 'district')
              }
              className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="submittedAt">Submission Date</option>
              <option value="priority">Priority</option>
              <option value="status">Status</option>
              <option value="district">District</option>
            </select>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            >
              {sortDir === 'desc' ? 'Newest / High' : 'Oldest / Low'}
            </Button>
          </div>
        </div>
      </Card>

      {listQuery.isLoading ? (
        <SkeletonBlock className="h-96 w-full" />
      ) : listQuery.isError || !listQuery.data ? (
        <EmptyState
          title={t.common.errorLoad}
          description="Could not load grievance records."
          action={<Button onClick={() => void listQuery.refetch()}>{t.common.retry}</Button>}
        />
      ) : listQuery.data.items.length === 0 ? (
        <EmptyState
          title="No matching grievances"
          description="Adjust or reset your global filters to view records."
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">
                Filtered de-identified CM Helpline 181 grievance records
              </caption>
              <thead className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-[#475569] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    ID &amp; Date
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Redacted Narrative
                  </th>
                  <th scope="col" className="px-4 py-3">
                    District &amp; Dept
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status &amp; Signals
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Cluster &amp; Confidence
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {listQuery.data.items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelected(item)}
                    className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <div className="font-bold text-[#2563EB] dark:text-indigo-300">
                        {item.id}
                      </div>
                      <div className="text-[#475569] dark:text-slate-400">
                        {item.submittedAt.slice(0, 10)}
                      </div>
                      <div className="mt-1 text-[11px] uppercase text-slate-500">
                        {item.language}
                      </div>
                    </td>
                    <td className="max-w-md px-4 py-3 align-top">
                      <p className="line-clamp-2 text-[#0F172A] dark:text-slate-100">
                        {item.redactedDescription}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="font-semibold">{item.district}</div>
                      <div className="text-[#475569] dark:text-slate-400">
                        {item.serviceCategory}
                      </div>
                      <div className="text-[11px] text-slate-500">{item.zone}</div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-wrap gap-1">
                        <StatusBadge
                          tone={
                            item.status === 'Resolved' || item.status === 'Closed'
                              ? 'success'
                              : item.status === 'Reopened'
                                ? 'critical'
                                : 'warning'
                          }
                          label={item.status}
                        />
                        {item.isRepeat && <StatusBadge tone="critical" label={item.repeatType} />}
                        {item.isReopened && (
                          <StatusBadge tone="warning" label={`Reopened x${item.reopenCount}`} />
                        )}
                      </div>
                      {item.qualityFlag !== 'pending' && (
                        <div className="mt-1 text-[11px] text-[#475569]">
                          Quality: {item.qualityFlag} ({item.resolutionQualityScore ?? 'N/A'})
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <div className="font-medium text-[#4F46E5] dark:text-indigo-300">
                        {item.clusterId ?? 'Unclustered'}
                      </div>
                      <div className="text-[11px] text-[#475569]">
                        {item.aiConfidence !== null
                          ? `Heuristic ${Math.round(item.aiConfidence * 100)}%`
                          : 'Not evaluated'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] px-4 py-3 text-xs dark:border-slate-800">
            <div>
              Page {listQuery.data.page} of {listQuery.data.totalPages} ({listQuery.data.total}{' '}
              total)
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= listQuery.data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Detail Modal */}
      <ModalDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Grievance Detail: ${selected.id}` : 'Grievance Detail'}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge tone="indigo" label={selected.serviceCategory} />
              <StatusBadge tone="info" label={selected.district} />
              <StatusBadge
                tone={selected.isReopened ? 'critical' : 'success'}
                label={selected.status}
              />
            </div>
            <div className="rounded-lg bg-[#F5F7FA] p-3.5 dark:bg-slate-900">
              <div className="text-xs font-semibold uppercase text-[#475569]">
                De-identified Grievance Narrative
              </div>
              <p className="mt-1.5 leading-relaxed">{selected.redactedDescription}</p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#475569]">Department</dt>
                <dd className="font-semibold">{selected.department}</dd>
              </div>
              <div>
                <dt className="text-[#475569]">Aggregated Zone</dt>
                <dd className="font-semibold">{selected.zone}</dd>
              </div>
              <div>
                <dt className="text-[#475569]">Submitted</dt>
                <dd className="font-semibold">{selected.submittedAt.slice(0, 16)}</dd>
              </div>
              <div>
                <dt className="text-[#475569]">Resolved</dt>
                <dd className="font-semibold">{selected.resolvedAt?.slice(0, 16) ?? 'Pending'}</dd>
              </div>
              <div>
                <dt className="text-[#475569]">Repeat Pattern</dt>
                <dd className="font-semibold">{selected.repeatType}</dd>
              </div>
              <div>
                <dt className="text-[#475569]">Resolution Quality</dt>
                <dd className="font-semibold">
                  {selected.qualityFlag} ({selected.resolutionQualityScore ?? 'N/A'})
                </dd>
              </div>
            </dl>
            {selected.correctiveActionEvidence && (
              <div className="rounded-lg border border-[#E2E8F0] p-3 text-xs dark:border-slate-700">
                <span className="font-semibold">Corrective Action Note: </span>
                {selected.correctiveActionEvidence}
              </div>
            )}
          </div>
        )}
      </ModalDrawer>

      {/* Manual Demo Entry Modal */}
      <ModalDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Synthetic Demonstration Grievance"
      >
        <form
          className="space-y-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate({
              description: newDesc,
              district: newDistrict,
              zone: newZone,
              serviceCategory: newCategory,
            });
          }}
        >
          <div>
            <label htmlFor="demo-desc" className="mb-1 block text-xs font-semibold">
              Grievance Narrative (Hindi / English / Hinglish; PII is auto-redacted)
            </label>
            <textarea
              id="demo-desc"
              rows={4}
              required
              minLength={8}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="e.g., Ward zone mein 5 din se paani nahi aa raha hai. Contact: 9876543210"
              className="w-full rounded-lg border border-[#E2E8F0] p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="demo-district" className="mb-1 block text-xs font-semibold">
                District
              </label>
              <select
                id="demo-district"
                value={newDistrict}
                onChange={(e) => {
                  const d = e.target.value;
                  setNewDistrict(d);
                  const meta = MP_DISTRICTS.find((m) => m.name === d);
                  setNewZone(meta?.zones[0] ?? 'Central Zone');
                }}
                className="w-full rounded-lg border border-[#E2E8F0] p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {MP_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="demo-zone" className="mb-1 block text-xs font-semibold">
                Area / Zone
              </label>
              <select
                id="demo-zone"
                value={newZone}
                onChange={(e) => setNewZone(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {(MP_DISTRICTS.find((m) => m.name === newDistrict)?.zones ?? ['Central Zone']).map(
                  (z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div>
              <label htmlFor="demo-cat" className="mb-1 block text-xs font-semibold">
                Service Category
              </label>
              <select
                id="demo-cat"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {SERVICE_TAXONOMY.map((s) => (
                  <option key={s.category} value={s.category}>
                    {s.category}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Saving & Redacting...' : 'Save Synthetic Record'}
          </Button>
        </form>
      </ModalDrawer>

      {/* CSV/JSON Import Modal */}
      <ModalDrawer
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import & Validate CSV / JSON Dataset"
      >
        <div className="space-y-4 text-sm">
          <div>
            <label htmlFor="file-upload" className="mb-1 block text-xs font-semibold">
              Upload `.csv` or `.json` file (max 2 MB)
            </label>
            <input
              id="file-upload"
              type="file"
              accept=".csv,.json"
              onChange={(e) => void handleFileUpload(e)}
              className="block w-full text-xs"
            />
          </div>
          <div>
            <label htmlFor="import-format" className="mb-1 block text-xs font-semibold">
              Format
            </label>
            <select
              id="import-format"
              value={importFormat}
              onChange={(e) => setImportFormat(e.target.value as 'csv' | 'json')}
              className="w-full rounded-lg border border-[#E2E8F0] p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="csv">CSV</option>
              <option value="json">JSON Array</option>
            </select>
          </div>
          <div>
            <label htmlFor="import-content" className="mb-1 block text-xs font-semibold">
              Dataset Content
            </label>
            <textarea
              id="import-content"
              rows={7}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] p-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
              className="h-4 w-4"
            />
            <span>
              Replace existing operational synthetic dataset (keeps isolated evaluation split)
            </span>
          </label>
          <Button
            onClick={() =>
              importMutation.mutate({
                format: importFormat,
                content: importText,
                replaceExisting,
              })
            }
            disabled={importMutation.isPending}
          >
            {importMutation.isPending ? 'Validating & Importing...' : 'Validate & Import'}
          </Button>

          {importFeedback && (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-3 text-xs dark:border-slate-700 dark:bg-slate-900">
              <div className="font-semibold">
                Imported: {importFeedback.importedCount} rows | Invalid rows skipped:{' '}
                {importFeedback.errorCount}
              </div>
              {importFeedback.errors.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-red-600 dark:text-red-400">
                  {importFeedback.errors.map((err) => (
                    <li key={`${err.row}-${err.reason}`}>
                      Row {err.row}: {err.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </ModalDrawer>
    </div>
  );
};
