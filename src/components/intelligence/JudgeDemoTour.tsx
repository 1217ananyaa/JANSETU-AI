import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Play, RotateCcw, Sparkles, X } from '@/components/ui/Icons';
import { useAppContext } from '@/context/AppContext';
import { Button, StatusBadge } from '@/components/ui/Primitives';

interface DemoStepDef {
  title: string;
  route: string;
  description: string;
  applyState?: (setFilters: ReturnType<typeof useAppContext>['setFilters']) => void;
}

const DEMO_STEPS: DemoStepDef[] = [
  {
    title: 'Step 1: Executive Intelligence Dashboard',
    route: '/',
    description:
      'Inspect real-time KPIs computed across 2,800 operational synthetic CM Helpline 181 grievances, repeat complaint rates, and departmental resolution quality.',
    applyState: (setFilters) => setFilters({}),
  },
  {
    title: 'Step 2: Identify Emerging Grievance Hotspot',
    route: '/alerts',
    description:
      'Review transparent statistical early-warning alerts comparing 7-day volume against 4-week rolling baselines (e.g., Water supply spike in Bhopal).',
  },
  {
    title: 'Step 3: Explore Related Grievance Records',
    route: '/explorer',
    description:
      'Drill down into de-identified Hindi, English, and Hinglish Bhopal water supply complaints with PII redaction and reopen indicators.',
    applyState: (setFilters) => setFilters({ district: 'Bhopal', serviceCategory: 'Water supply' }),
  },
  {
    title: 'Step 4: Detect Recurring & Repeat Complaints',
    route: '/repeats',
    description:
      'Distinguish exact duplicates, near-duplicates, reopened closures, and shared service failures using adjustable similarity thresholds.',
  },
  {
    title: 'Step 5: Discover Likely Root-Cause Cluster',
    route: '/root-causes',
    description:
      'Examine cluster CLU-001 linking recurring water-supply failures across wards via bilingual embeddings/TF-IDF and zone grouping.',
  },
  {
    title: 'Step 6: Review Supporting Evidence & Quality',
    route: '/quality',
    description:
      'Audit whether previously closed tickets were genuinely resolved or marked closed prematurely without corrective action.',
  },
  {
    title: 'Step 7: Generate Preventive Intervention',
    route: '/actions',
    description:
      'Inspect advisory preventive recommendations grounded in cluster evidence, expected outcomes, uncertainty notes, and success metrics.',
  },
  {
    title: 'Step 8: Approve Intervention in Synthetic Demo',
    route: '/actions',
    description:
      'Use the human-in-the-loop "Convert to Tracked Intervention" control on REC-001 to promote an advisory recommendation into an approved action.',
  },
  {
    title: 'Step 9: Track Intervention & Measure Outcomes',
    route: '/interventions',
    description:
      'Review comparable before-vs-after repeat rates in the Intervention Tracker and review model benchmarks on the Evaluation page.',
  },
];

export const JudgeDemoTour: React.FC = () => {
  const {
    demoTourOpen,
    setDemoTourOpen,
    demoStep,
    setDemoStep,
    setFilters,
    resetDemoAll,
    isResettingDemo,
  } = useAppContext();
  const navigate = useNavigate();

  if (!demoTourOpen) return null;

  const current = DEMO_STEPS[demoStep] ?? DEMO_STEPS[0]!;

  const goToStep = (idx: number) => {
    const bounded = Math.max(0, Math.min(DEMO_STEPS.length - 1, idx));
    const step = DEMO_STEPS[bounded]!;
    setDemoStep(bounded);
    if (step.applyState) step.applyState(setFilters);
    navigate(step.route);
  };

  return (
    <aside
      aria-label="Experience JANSETU AI Guided Demonstration"
      className="no-print fixed bottom-4 right-4 z-40 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#2563EB]/30 bg-white p-4 shadow-2xl dark:border-indigo-500/40 dark:bg-[#111D30]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5] dark:text-indigo-300">
            Experience JANSETU AI ({demoStep + 1}/{DEMO_STEPS.length})
          </span>
        </div>
        <div className="flex items-center gap-1">
          <StatusBadge tone="info" label="Interactive Demo" />
          <button
            type="button"
            onClick={() => setDemoTourOpen(false)}
            aria-label="Close guided demo"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <h3 className="mt-2 text-sm font-bold text-[#10233F] dark:text-slate-50">{current.title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
        {current.description}
      </p>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full bg-[#2563EB] transition-all dark:bg-indigo-400"
          style={{ width: `${((demoStep + 1) / DEMO_STEPS.length) * 100}%` }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void resetDemoAll()}
          disabled={isResettingDemo}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Demo
        </Button>

        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => goToStep(demoStep - 1)}
            disabled={demoStep === 0}
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Prev
          </Button>
          {demoStep < DEMO_STEPS.length - 1 ? (
            <Button variant="primary" size="sm" onClick={() => goToStep(demoStep + 1)}>
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                navigate('/evaluation');
                setDemoTourOpen(false);
              }}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              View Evaluation
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
};
