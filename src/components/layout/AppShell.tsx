import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart2,
  Bot,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  GitBranch,
  Layers,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquarePlus,
  Moon,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from '@/components/ui/Icons';
import { useAppContext } from '@/context/AppContext';
import { Button, StatusBadge } from '@/components/ui/Primitives';
import { JudgeDemoTour } from '@/components/intelligence/JudgeDemoTour';
import { cn } from '@/utils/cn';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    t,
    setDemoTourOpen,
    setDemoStep,
    resetDemoAll,
    isResettingDemo,
    session,
    logoutSession,
  } = useAppContext();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const navGroups: Array<{ title: string; items: NavItem[] }> = [
    {
      title: t.groups.core,
      items: [
        { to: '/', label: t.nav.dashboard, icon: LayoutDashboard },
        { to: '/complaint', label: t.nav.complaint, icon: MessageSquarePlus },
        { to: '/explorer', label: t.nav.explorer, icon: Database },
        { to: '/analyzer', label: t.nav.analyzer, icon: Sparkles },
      ],
    },
    {
      title: t.groups.patterns,
      items: [
        { to: '/root-causes', label: t.nav.rootCauses, icon: GitBranch },
        { to: '/repeats', label: t.nav.repeats, icon: Repeat },
        { to: '/geospatial', label: t.nav.geospatial, icon: MapPin },
        { to: '/alerts', label: t.nav.alerts, icon: AlertTriangle },
      ],
    },
    {
      title: t.groups.governance,
      items: [
        { to: '/quality', label: t.nav.quality, icon: Activity },
        { to: '/actions', label: t.nav.actions, icon: Layers },
        { to: '/interventions', label: t.nav.interventions, icon: CheckSquare },
      ],
    },
    {
      title: t.groups.assurance,
      items: [
        { to: '/assistant', label: t.nav.assistant, icon: Bot },
        { to: '/reports', label: t.nav.reports, icon: FileText },
        { to: '/feedback', label: t.nav.feedback, icon: MessageSquarePlus },
        { to: '/evaluation', label: t.nav.evaluation, icon: BarChart2 },
        { to: '/governance', label: t.nav.governance, icon: ShieldCheck },
        { to: '/login', label: t.nav.login, icon: ShieldCheck },
      ],
    },
  ];

  const routeLabel =
    navGroups.flatMap((g) => g.items).find((i) => i.to === location.pathname)?.label ??
    t.nav.dashboard;

  useEffect(() => {
    document.title = `${routeLabel} — ${t.brandName}`;
  }, [routeLabel, t.brandName]);

  const startTour = () => {
    setDemoStep(0);
    setDemoTourOpen(true);
    navigate('/');
  };

  const renderNavLinks = (isMobile = false) => (
    <nav aria-label="Primary navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {navGroups.map((group) => (
        <div key={group.title}>
          {(!collapsed || isMobile) && (
            <div className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.title}
            </div>
          )}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => isMobile && setMobileOpen(false)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-[40px] items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[#2563EB] text-white shadow-sm dark:bg-indigo-500'
                          : 'text-slate-200 hover:bg-white/10 hover:text-white',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#F5F7FA] text-[#0F172A] dark:bg-[#080F1E] dark:text-[#F1F5F9]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#2563EB] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t.skipToContent}
      </a>

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden shrink-0 flex-col border-r border-slate-800 bg-[#10233F] text-white transition-all dark:bg-[#0D1728] lg:flex',
          collapsed ? 'w-20' : 'w-68',
        )}
        style={{ width: collapsed ? '5rem' : '17rem' }}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-base font-extrabold tracking-tight text-white">
                {t.brandName}
              </div>
              <div className="truncate text-[11px] text-teal-300">{t.tagline}</div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        {renderNavLinks(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex w-72 flex-col bg-[#10233F] text-white dark:bg-[#0D1728]">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <div>
                <div className="text-base font-extrabold">{t.brandName}</div>
                <div className="text-[11px] text-teal-300">{t.tagline}</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0D1728]/95">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg border border-[#E2E8F0] p-2 text-[#10233F] dark:border-slate-700 dark:text-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#10233F] dark:text-slate-50">
                    CM Helpline 181 — Preventive Governance
                  </span>
                  <StatusBadge tone="warning" label={t.common.syntheticBadge} />
                </div>
                <p className="hidden text-xs text-[#475569] dark:text-slate-400 sm:block">
                  {t.subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" onClick={startTour}>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t.startGuidedDemo}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => void resetDemoAll()}
                disabled={isResettingDemo}
                title="Reset synthetic demo dataset"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.resetDemo}</span>
              </Button>

              {session ? (
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate('/login')}
                    title="View or switch account"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{session.displayName}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={logoutSession}
                  >
                    {language === 'hi' ? 'लॉगआउट' : 'Sign Out'}
                  </Button>
                </div>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => navigate('/login')}>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{language === 'hi' ? 'लॉगिन' : 'Sign In'}</span>
                </Button>
              )}

              <div
                role="group"
                aria-label="Language switcher"
                className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-0.5 dark:border-slate-700 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  aria-pressed={language === 'en'}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                    language === 'en'
                      ? 'bg-[#10233F] text-white dark:bg-indigo-500'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-300',
                  )}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('hi')}
                  aria-pressed={language === 'hi'}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                    language === 'hi'
                      ? 'bg-[#10233F] text-white dark:bg-indigo-500'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-300',
                  )}
                >
                  हिंदी
                </button>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="border-t border-amber-200/70 bg-amber-50/90 px-4 py-1.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 lg:px-6">
            {t.demoBanner}
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 p-4 lg:p-6">
          <div className="sr-only" aria-live="polite">
            {routeLabel}
          </div>
          {children}
        </main>
      </div>

      <JudgeDemoTour />
    </div>
  );
};
