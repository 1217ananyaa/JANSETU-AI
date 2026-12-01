import type {
  AnalyzerResult,
  AuditLogEntry,
  DashboardSummary,
  EmergingAlert,
  EvaluationMetrics,
  GlobalFilters,
  GoogleServiceIntegration,
  GovernanceSettings,
  GrievanceRecord,
  InterventionRecord,
  OfficerFeedbackItem,
  PreventiveRecommendation,
  RepeatLink,
  RootCauseCluster,
} from '@shared/types';
import { localDemoApi } from '@/services/localDemoFallback';

async function requestWithFallback<T>(
  url: string,
  init: RequestInit | undefined,
  fallback: () => T,
): Promise<T> {
  try {
    const officerToken =
      typeof sessionStorage !== 'undefined'
        ? sessionStorage.getItem('jansetu-officer-token')
        : null;
    const res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(officerToken ? { 'X-Officer-Token': officerToken } : {}),
        ...(init?.headers ?? {}),
      },
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      return fallback();
    }
    return (await res.json()) as T;
  } catch {
    return fallback();
  }
}

export function buildFilterParams(filters: GlobalFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v && v !== 'All') params.set(k, v);
  });
  return params.toString();
}

export const api = {
  getDashboard: (filters: GlobalFilters) => {
    const qs = buildFilterParams(filters);
    return requestWithFallback<DashboardSummary>(
      `/api/dashboard${qs ? `?${qs}` : ''}`,
      undefined,
      () => localDemoApi.getDashboard(filters),
    );
  },
  getGrievances: (
    filters: GlobalFilters,
    page: number,
    pageSize: number,
    sortBy: string,
    sortDir: 'asc' | 'desc',
  ) => {
    const params = new URLSearchParams(buildFilterParams(filters));
    params.set('page', String(page));
    params.set('pageSize', String(pageSize));
    params.set('sortBy', sortBy);
    params.set('sortDir', sortDir);
    return requestWithFallback<{
      items: GrievanceRecord[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }>(`/api/grievances?${params.toString()}`, undefined, () =>
      localDemoApi.getGrievances(filters, page, pageSize, sortBy, sortDir),
    );
  },
  createGrievance: (payload: {
    description: string;
    district: string;
    zone?: string;
    department?: string;
    serviceCategory?: string;
    subcategory?: string;
    priority?: string;
    isRepeat?: boolean;
  }) =>
    requestWithFallback<{ record: GrievanceRecord; redactionCount: number }>(
      '/api/grievances',
      { method: 'POST', body: JSON.stringify(payload) },
      () => localDemoApi.createGrievance(payload),
    ),
  importDataset: (payload: { format: 'csv' | 'json'; content: string; replaceExisting?: boolean }) =>
    requestWithFallback<{
      importedCount: number;
      errorCount: number;
      errors: Array<{ row: number; reason: string }>;
    }>(
      '/api/grievances/import',
      { method: 'POST', body: JSON.stringify(payload) },
      () => localDemoApi.importDataset(payload),
    ),
  analyzeText: (text: string) =>
    requestWithFallback<AnalyzerResult>(
      '/api/analyze',
      { method: 'POST', body: JSON.stringify({ text }) },
      () => localDemoApi.analyzeText(text),
    ),
  getClusters: () =>
    requestWithFallback<{ items: RootCauseCluster[] }>('/api/clusters', undefined, () =>
      localDemoApi.getClusters(),
    ),
  getClusterDetail: (id: string) =>
    requestWithFallback<{ cluster: RootCauseCluster; grievances: GrievanceRecord[] }>(
      `/api/clusters/${encodeURIComponent(id)}`,
      undefined,
      () => localDemoApi.getClusterDetail(id),
    ),
  actOnCluster: (
    id: string,
    payload: {
      action: 'accepted' | 'rejected' | 'corrected' | 'merged' | 'split';
      updatedRootCause?: string;
      mergeTargetClusterId?: string;
      splitLabel?: string;
      reason: string;
      actor?: string;
    },
  ) =>
    requestWithFallback<{ cluster: RootCauseCluster; clusters: RootCauseCluster[] }>(
      `/api/clusters/${encodeURIComponent(id)}/action`,
      { method: 'POST', body: JSON.stringify(payload) },
      () => localDemoApi.actOnCluster(id, payload),
    ),
  getRepeats: (threshold: number) =>
    requestWithFallback<{
      threshold: number;
      totalLinks: number;
      countsByType: Record<string, number>;
      links: RepeatLink[];
    }>(`/api/repeats?threshold=${threshold}`, undefined, () =>
      localDemoApi.getRepeats(threshold),
    ),
  getAlerts: () =>
    requestWithFallback<{ items: EmergingAlert[] }>('/api/alerts', undefined, () =>
      localDemoApi.getAlerts(),
    ),
  actOnAlert: (
    id: string,
    payload: {
      status: 'acknowledged' | 'under_review' | 'dismissed' | 'intervention_created';
      note?: string;
    },
  ) =>
    requestWithFallback<{ alert: EmergingAlert; alerts: EmergingAlert[] }>(
      `/api/alerts/${encodeURIComponent(id)}/action`,
      { method: 'POST', body: JSON.stringify(payload) },
      () => localDemoApi.actOnAlert(id, payload),
    ),
  getQuality: () =>
    requestWithFallback<{
      closedCount: number;
      genuineCount: number;
      needsReviewCount: number;
      prematureClosureCount: number;
      reopeningRatePct: number;
      repeatAfterClosureRatePct: number;
      slaCompliancePct: number;
      casesRequiringReview: GrievanceRecord[];
    }>('/api/quality', undefined, () => localDemoApi.getQuality()),
  getRecommendations: () =>
    requestWithFallback<{ items: PreventiveRecommendation[] }>(
      '/api/recommendations',
      undefined,
      () => localDemoApi.getRecommendations(),
    ),
  actOnRecommendation: (
    id: string,
    payload: {
      action: 'approve' | 'edit' | 'reject' | 'convert';
      suggestedAction?: string;
      assignedOfficer?: string;
      targetCompletionDate?: string;
    },
  ) =>
    requestWithFallback<{ recommendation: PreventiveRecommendation; interventions: InterventionRecord[] }>(
      `/api/recommendations/${encodeURIComponent(id)}/action`,
      { method: 'POST', body: JSON.stringify(payload) },
      () => localDemoApi.actOnRecommendation(id, payload),
    ),
  getInterventions: () =>
    requestWithFallback<{ items: InterventionRecord[] }>('/api/interventions', undefined, () =>
      localDemoApi.getInterventions(),
    ),
  updateIntervention: (
    id: string,
    payload: {
      status?: InterventionRecord['status'];
      progressPct?: number;
      note?: string;
      actor?: string;
    },
  ) =>
    requestWithFallback<{ intervention: InterventionRecord }>(
      `/api/interventions/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      () => localDemoApi.updateIntervention(id, payload),
    ),
  assistantChat: (message: string, language: 'en' | 'hi') =>
    requestWithFallback<{
      reply: string;
      references: string[];
      providerMode: 'gemini' | 'deterministic_demo';
    }>(
      '/api/assistant/chat',
      { method: 'POST', body: JSON.stringify({ message, language }) },
      () => localDemoApi.assistantChat(message, language),
    ),
  transcribeSpeech: (payload: {
    consentGranted: true;
    languageCode: 'hi-IN' | 'en-IN';
    audioBase64?: string;
    fallbackTranscript?: string;
  }) =>
    requestWithFallback<{
      transcript: string;
      mode: 'live_google_stt' | 'unavailable' | 'text_fallback';
      detail: string;
    }>(
      '/api/speech/transcribe',
      { method: 'POST', body: JSON.stringify(payload) },
      () => localDemoApi.transcribeSpeech(payload),
    ),
  getFeedback: () =>
    requestWithFallback<{ items: OfficerFeedbackItem[] }>('/api/feedback', undefined, () =>
      localDemoApi.getFeedback(),
    ),
  createFeedback: (payload: {
    targetType: OfficerFeedbackItem['targetType'];
    targetId: string;
    decision: OfficerFeedbackItem['decision'];
    originalValue: string;
    correctedValue: string;
    reason: string;
    officerRole?: string;
  }) =>
    requestWithFallback<{ item: OfficerFeedbackItem }>(
      '/api/feedback',
      { method: 'POST', body: JSON.stringify(payload) },
      () => localDemoApi.createFeedback(payload),
    ),
  getEvaluation: () =>
    requestWithFallback<EvaluationMetrics>('/api/evaluation', undefined, () =>
      localDemoApi.getEvaluation(),
    ),
  getIntegrationsStatus: () =>
    requestWithFallback<{ services: GoogleServiceIntegration[] }>(
      '/api/integrations/status',
      undefined,
      () => localDemoApi.getIntegrationsStatus(),
    ),
  getGovernance: () =>
    requestWithFallback<{ settings: GovernanceSettings; auditLogs: AuditLogEntry[] }>(
      '/api/governance',
      undefined,
      () => localDemoApi.getGovernance(),
    ),
  updateGovernance: (payload: Partial<GovernanceSettings>) =>
    requestWithFallback<{ settings: GovernanceSettings }>(
      '/api/governance',
      { method: 'PATCH', body: JSON.stringify(payload) },
      () => localDemoApi.updateGovernance(payload),
    ),
  resetDemo: () =>
    requestWithFallback<{ message: string; grievancesCount: number }>(
      '/api/demo/reset',
      { method: 'POST', body: JSON.stringify({}) },
      () => localDemoApi.resetDemo(),
    ),
};
