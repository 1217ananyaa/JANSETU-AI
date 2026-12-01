import React, { useEffect, useId, useRef } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  Table2,
  BarChart3,
  X,
} from '@/components/ui/Icons';
import { cn } from '@/utils/cn';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  id?: string;
}> = ({ children, className, id }) => (
  <section
    id={id}
    className={cn(
      'rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm transition-shadow dark:border-slate-800 dark:bg-[#111D30]',
      className,
    )}
  >
    {children}
  </section>
);

export type SemanticTone = 'success' | 'warning' | 'critical' | 'info' | 'neutral' | 'indigo';

export const StatusBadge: React.FC<{
  tone: SemanticTone;
  label: string;
  className?: string;
}> = ({ tone, label, className }) => {
  const styles: Record<SemanticTone, string> = {
    success:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300',
    warning:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300',
    critical:
      'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300',
    info: 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-300',
    indigo:
      'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300',
    neutral:
      'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  };

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'critical'
          ? AlertCircle
          : Info;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        styles[tone],
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md';
  }
> = ({ variant = 'primary', size = 'md', className, children, ...props }) => {
  const variants = {
    primary:
      'bg-[#2563EB] text-white hover:bg-blue-700 dark:bg-indigo-500 dark:hover:bg-indigo-400',
    secondary:
      'border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
    ghost:
      'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800',
    danger: 'bg-[#EF4444] text-white hover:bg-red-600',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[40px]',
    md: 'px-4 py-2 text-sm min-h-[40px]',
  };
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </button>
  );
};

export const KpiCard: React.FC<{
  label: string;
  value: string | number;
  helper?: string;
  tone?: SemanticTone;
  onClick?: () => void;
}> = ({ label, value, helper, tone = 'info', onClick }) => {
  const accentMap: Record<SemanticTone, string> = {
    success: 'border-l-[#10B981]',
    warning: 'border-l-[#F59E0B]',
    critical: 'border-l-[#EF4444]',
    info: 'border-l-[#2563EB]',
    indigo: 'border-l-[#4F46E5]',
    neutral: 'border-l-slate-400',
  };

  const inner = (
    <div
      className={cn(
        'rounded-xl border border-[#E2E8F0] border-l-4 bg-white p-4 text-left shadow-sm transition-all dark:border-slate-800 dark:bg-[#111D30]',
        accentMap[tone],
        onClick && 'cursor-pointer hover:border-[#2563EB] hover:shadow-md',
      )}
    >
      <div className="text-xs font-medium uppercase tracking-wide text-[#475569] dark:text-slate-400">
        {label}
      </div>
      <div className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] dark:text-slate-50">
        {value}
      </div>
      {helper && (
        <div className="mt-1 text-xs text-[#475569] dark:text-slate-400">{helper}</div>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="w-full text-left">
        {inner}
      </button>
    );
  }
  return inner;
};

export const PageHeader: React.FC<{
  title: string;
  subtitle: string;
  badge?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, badge, actions }) => (
  <div className="mb-6 flex flex-col gap-4 border-b border-[#E2E8F0] pb-4 dark:border-slate-800 md:flex-row md:items-center md:justify-between">
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#10233F] dark:text-slate-50">
          {title}
        </h1>
        {badge && <StatusBadge tone="indigo" label={badge} />}
      </div>
      <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">{subtitle}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const AdvisoryNotice: React.FC<{ text: string; className?: string }> = ({
  text,
  className,
}) => (
  <div
    role="note"
    className={cn(
      'flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200',
      className,
    )}
  >
    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
    <span>{text}</span>
  </div>
);

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className }) => (
  <div
    aria-hidden="true"
    className={cn('animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800', className)}
  />
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-white/60 p-8 text-center dark:border-slate-700 dark:bg-[#111D30]/60">
    <Info className="h-8 w-8 text-[#475569] dark:text-slate-400" aria-hidden="true" />
    <h3 className="mt-3 text-base font-semibold text-[#0F172A] dark:text-slate-100">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-[#475569] dark:text-slate-400">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ChartWithTableFallback: React.FC<{
  title: string;
  summary: string;
  showTable: boolean;
  onToggleTable: () => void;
  tableViewLabel: string;
  chartViewLabel: string;
  chart: React.ReactNode;
  table: React.ReactNode;
}> = ({
  title,
  summary,
  showTable,
  onToggleTable,
  tableViewLabel,
  chartViewLabel,
  chart,
  table,
}) => (
  <Card>
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">{title}</h2>
        <p className="text-xs text-[#475569] dark:text-slate-400">{summary}</p>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={onToggleTable}
        aria-pressed={showTable}
        aria-label={`${title}: ${showTable ? chartViewLabel : tableViewLabel}`}
      >
        {showTable ? (
          <>
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            {chartViewLabel}
          </>
        ) : (
          <>
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            {tableViewLabel}
          </>
        )}
      </Button>
    </div>
    <div role="region" aria-label={title}>
      {showTable ? table : chart}
    </div>
  </Card>
);

export const ModalDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prevFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[#E2E8F0] bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0D1728]">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
          <h2 id={titleId} className="text-lg font-semibold text-[#10233F] dark:text-slate-50">
            {title}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#475569] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};
