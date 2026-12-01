import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppProvider } from '@/context/AppContext';
import { AppShell } from '@/components/layout/AppShell';
import { SkeletonBlock } from '@/components/ui/Primitives';

// Route-based code splitting for fast initial load in low-bandwidth government offices
const ExecutiveDashboardPage = lazy(() =>
  import('@/pages/ExecutiveDashboardPage').then((m) => ({ default: m.ExecutiveDashboardPage })),
);
const CitizenComplaintPage = lazy(() =>
  import('@/pages/CitizenComplaintPage').then((m) => ({ default: m.CitizenComplaintPage })),
);
const GrievanceExplorerPage = lazy(() =>
  import('@/pages/GrievanceExplorerPage').then((m) => ({ default: m.GrievanceExplorerPage })),
);
const AnalyzerPage = lazy(() =>
  import('@/pages/AnalyzerPage').then((m) => ({ default: m.AnalyzerPage })),
);
const RootCausesPage = lazy(() =>
  import('@/pages/RootCausesPage').then((m) => ({ default: m.RootCausesPage })),
);
const RepeatsPage = lazy(() =>
  import('@/pages/RepeatsPage').then((m) => ({ default: m.RepeatsPage })),
);
const GeospatialPage = lazy(() =>
  import('@/pages/GeospatialPage').then((m) => ({ default: m.GeospatialPage })),
);
const AlertsPage = lazy(() =>
  import('@/pages/AlertsPage').then((m) => ({ default: m.AlertsPage })),
);
const QualityPage = lazy(() =>
  import('@/pages/QualityPage').then((m) => ({ default: m.QualityPage })),
);
const ActionsPage = lazy(() =>
  import('@/pages/ActionsPage').then((m) => ({ default: m.ActionsPage })),
);
const InterventionTrackerPage = lazy(() =>
  import('@/pages/InterventionTrackerPage').then((m) => ({ default: m.InterventionTrackerPage })),
);
const AssistantPage = lazy(() =>
  import('@/pages/AssistantPage').then((m) => ({ default: m.AssistantPage })),
);
const ReportsPage = lazy(() =>
  import('@/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })),
);
const FeedbackPage = lazy(() =>
  import('@/pages/FeedbackPage').then((m) => ({ default: m.FeedbackPage })),
);
const EvaluationPage = lazy(() =>
  import('@/pages/EvaluationPage').then((m) => ({ default: m.EvaluationPage })),
);
const GovernancePage = lazy(() =>
  import('@/pages/GovernancePage').then((m) => ({ default: m.GovernancePage })),
);
const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <AppProvider>
      <BrowserRouter>
        <AppShell>
          <Suspense
            fallback={
              <div className="space-y-4">
                <SkeletonBlock className="h-14 w-full" />
                <SkeletonBlock className="h-72 w-full" />
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<ExecutiveDashboardPage />} />
              <Route path="/complaint" element={<CitizenComplaintPage />} />
              <Route path="/explorer" element={<GrievanceExplorerPage />} />
              <Route path="/analyzer" element={<AnalyzerPage />} />
              <Route path="/root-causes" element={<RootCausesPage />} />
              <Route path="/repeats" element={<RepeatsPage />} />
              <Route path="/geospatial" element={<GeospatialPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/quality" element={<QualityPage />} />
              <Route path="/actions" element={<ActionsPage />} />
              <Route path="/interventions" element={<InterventionTrackerPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="/evaluation" element={<EvaluationPage />} />
              <Route path="/governance" element={<GovernancePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AppShell>
      </BrowserRouter>
    </AppProvider>
  </QueryClientProvider>
);

export default App;
