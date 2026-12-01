import React from 'react';
import { Filter, RotateCcw } from '@/components/ui/Icons';
import { MP_DISTRICTS, SERVICE_TAXONOMY } from '@shared/constants';
import { useAppContext } from '@/context/AppContext';
import { Button, Card } from '@/components/ui/Primitives';

export const GlobalFilterBar: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { filters, setFilters, resetFilters, t } = useAppContext();

  const update = (key: keyof typeof filters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value === 'All' || value === '' ? undefined : value,
    }));
  };

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <Card className="mb-5 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F] dark:text-slate-100">
          <Filter className="h-4 w-4 text-[#2563EB] dark:text-indigo-400" aria-hidden="true" />
          <span>{t.filters.title}</span>
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t.filters.clearAll}
          </Button>
        )}
      </div>

      <div
        className={`grid gap-3 ${compact ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7'}`}
      >
        <div>
          <label
            htmlFor="filter-district"
            className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400"
          >
            {t.filters.district}
          </label>
          <select
            id="filter-district"
            value={filters.district ?? 'All'}
            onChange={(e) => update('district', e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="All">{t.filters.all}</option>
            {MP_DISTRICTS.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-department"
            className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400"
          >
            {t.filters.department}
          </label>
          <select
            id="filter-department"
            value={filters.department ?? 'All'}
            onChange={(e) => update('department', e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="All">{t.filters.all}</option>
            {SERVICE_TAXONOMY.map((item) => (
              <option key={item.taxonomyCode} value={item.department}>
                {item.department}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400"
          >
            {t.filters.category}
          </label>
          <select
            id="filter-category"
            value={filters.serviceCategory ?? 'All'}
            onChange={(e) => update('serviceCategory', e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="All">{t.filters.all}</option>
            {SERVICE_TAXONOMY.map((item) => (
              <option key={item.category} value={item.category}>
                {item.category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-status"
            className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400"
          >
            {t.filters.status}
          </label>
          <select
            id="filter-status"
            value={filters.status ?? 'All'}
            onChange={(e) => update('status', e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="All">{t.filters.all}</option>
            {['Open', 'In Progress', 'Resolved', 'Closed', 'Reopened'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-priority"
            className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400"
          >
            {t.filters.priority}
          </label>
          <select
            id="filter-priority"
            value={filters.priority ?? 'All'}
            onChange={(e) => update('priority', e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="All">{t.filters.all}</option>
            {['Critical', 'High', 'Medium', 'Low'].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-language"
            className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400"
          >
            {t.filters.language}
          </label>
          <select
            id="filter-language"
            value={filters.language ?? 'All'}
            onChange={(e) => update('language', e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="All">{t.filters.all}</option>
            <option value="hi">Hindi (हिंदी)</option>
            <option value="en">English</option>
            <option value="hinglish">Hinglish</option>
            <option value="mixed">Mixed</option>
          </select>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor="filter-date-from"
              className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400"
            >
              {t.filters.dateFrom}
            </label>
            <input
              id="filter-date-from"
              type="date"
              value={filters.dateFrom ?? ''}
              onChange={(e) => update('dateFrom', e.target.value)}
              className="w-full min-w-0 rounded-lg border border-[#E2E8F0] bg-white px-1.5 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="min-w-0">
            <label
              htmlFor="filter-date-to"
              className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400"
            >
              {t.filters.dateTo}
            </label>
            <input
              id="filter-date-to"
              type="date"
              value={filters.dateTo ?? ''}
              onChange={(e) => update('dateTo', e.target.value)}
              className="w-full min-w-0 rounded-lg border border-[#E2E8F0] bg-white px-1.5 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>
    </Card>
  );
};
