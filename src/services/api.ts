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

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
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
    return requestJson<DashboardSummary>(`/api/dashboard${qs ? `?${qs}` : ''}`);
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
    return requestJson<{
      items: GrievanceRecord[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }>(`/api/grievances?${params.toString()}`);
  },
  createGrievance: (payload: {
    description: string;
    district: string;
    zone?: string;
    department?: string;
    serviceCategory?: string;
    priority?: string;
  }) =>
    requestJson<{ record: GrievanceRecord; redactionCount: number }>('/api/grievances', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  importDataset: (payload: { format: 'csv' | 'json'; content: string; replaceExisting?: boolean }) =>
    requestJson<{
      importedCount: number;
      errorCount: number;
      errors: Array<{ row: number; reason: string }>;
    }>('/api/grievances/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  analyzeText: (text: string) =>
    requestJson<AnalyzerResult>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  getClusters: () => requestJson<{ items: RootCauseCluster[] }>('/api/clusters'),
  getClusterDetail: (id: string) =>
    requestJson<{ cluster: RootCauseCluster; grievances: GrievanceRecord[] }>(
      `/api/clusters/${encodeURIComponent(id)}`,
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
    requestJson<{ cluster: RootCauseCluster; clusters: RootCauseCluster[] }>(
      `/api/clusters/${encodeURIComponent(id)}/action`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  getRepeats: (threshold: number) =>
    requestJson<{
      threshold: number;
      totalLinks: number;
      countsByType: Record<string, number>;
      links: RepeatLink[];
    }>(`/api/repeats?threshold=${threshold}`),
  getAlerts: () => requestJson<{ items: EmergingAlert[] }>('/api/alerts'),
  actOnAlert: (
    id: string,
    payload: {
      status: 'acknowledged' | 'under_review' | 'dismissed' | 'intervention_created';
      note?: string;
    },
  ) =>
    requestJson<{ alert: EmergingAlert; alerts: EmergingAlert[] }>(
      `/api/alerts/${encodeURIComponent(id)}/action`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  getQuality: () =>
    requestJson<{
      closedCount: number;
      genuineCount: number;
      needsReviewCount: number;
      prematureClosureCount: number;
      reopeningRatePct: number;
      repeatAfterClosureRatePct: number;
      slaCompliancePct: number;
      casesRequiringReview: GrievanceRecord[];
    }>('/api/quality'),
  getRecommendations: () => requestJson<{ items: PreventiveRecommendation[] }>('/api/recommendations'),
  actOnRecommendation: (
    id: string,
    payload: {
      action: 'approve' | 'edit' | 'reject' | 'convert';
      suggestedAction?: string;
      assignedOfficer?: string;
      targetCompletionDate?: string;
    },
  ) =>
    requestJson<{ recommendation: PreventiveRecommendation; interventions: InterventionRecord[] }>(
      `/api/recommendations/${encodeURIComponent(id)}/action`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  getInterventions: () => requestJson<{ items: InterventionRecord[] }>('/api/interventions'),
  updateIntervention: (
    id: string,
    payload: {
      status?: InterventionRecord['status'];
      progressPct?: number;
      note?: string;
      actor?: string;
    },
  ) =>
    requestJson<{ intervention: InterventionRecord }>(
      `/api/interventions/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
    ),
  assistantChat: (message: string, language: 'en' | 'hi') =>
    requestJson<{
      reply: string;
      references: string[];
      providerMode: 'gemini' | 'deterministic_demo';
    }>('/api/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ message, language }),
    }),
  transcribeSpeech: (payload: {
    consentGranted: true;
    languageCode: 'hi-IN' | 'en-IN';
    audioBase64?: string;
    fallbackTranscript?: string;
  }) =>
    requestJson<{
      transcript: string;
      mode: 'live_google_stt' | 'unavailable' | 'text_fallback';
      detail: string;
    }>('/api/speech/transcribe', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getFeedback: () => requestJson<{ items: OfficerFeedbackItem[] }>('/api/feedback'),
  createFeedback: (payload: {
    targetType: OfficerFeedbackItem['targetType'];
    targetId: string;
    decision: OfficerFeedbackItem['decision'];
    originalValue: string;
    correctedValue: string;
    reason: string;
    officerRole?: string;
  }) =>
    requestJson<{ item: OfficerFeedbackItem }>('/api/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getEvaluation: () => requestJson<EvaluationMetrics>('/api/evaluation'),
  getIntegrationsStatus: () =>
    requestJson<{ services: GoogleServiceIntegration[] }>('/api/integrations/status'),
  getGovernance: () =>
    requestJson<{ settings: GovernanceSettings; auditLogs: AuditLogEntry[] }>('/api/governance'),
  updateGovernance: (payload: Partial<GovernanceSettings>) =>
    requestJson<{ settings: GovernanceSettings }>('/api/governance', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  resetDemo: () =>
    requestJson<{ message: string; grievancesCount: number }>('/api/demo/reset', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};
