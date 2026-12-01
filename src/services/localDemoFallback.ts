import { generateSyntheticDataset } from '@shared/dataset';
import {
  buildCreatedGrievanceRecord,
  parseAndValidateImportDataset,
  type CreateGrievanceInput,
} from '@shared/grievanceOps';
import {
  analyzeGrievanceDeterministic,
  buildRecommendationsFromClusters,
  computeDashboardSummary,
  computeEvaluationMetrics,
  detectEmergingAlerts,
  detectRepeatLinks,
  evaluateResolutionQuality,
  filterGrievances,
} from '@shared/intelligence';
import { redactPII, sanitizeUntrustedText } from '@shared/redaction';
import type {
  AuditLogEntry,
  EmergingAlert,
  GlobalFilters,
  GoogleServiceIntegration,
  GovernanceSettings,
  GrievanceRecord,
  InterventionRecord,
  OfficerFeedbackItem,
  PreventiveRecommendation,
  RootCauseCluster,
} from '@shared/types';

interface LocalDemoState {
  grievances: GrievanceRecord[];
  clusters: RootCauseCluster[];
  alerts: EmergingAlert[];
  recommendations: PreventiveRecommendation[];
  interventions: InterventionRecord[];
  feedback: OfficerFeedbackItem[];
  governance: GovernanceSettings;
  auditLogs: AuditLogEntry[];
  aiLatenciesMs: number[];
}

let state: LocalDemoState | null = null;

function initState(): LocalDemoState {
  const bundle = generateSyntheticDataset(1812026);
  const grievances = bundle.grievances.map((g) => ({ ...g }));
  const clusters = bundle.clusters.map((c) => ({
    ...c,
    grievanceIds: [...c.grievanceIds],
    correctionHistory: [...c.correctionHistory],
  }));
  const interventions = bundle.interventions.map((i) => ({
    ...i,
    history: [...i.history],
    evidenceAndNotes: [...i.evidenceAndNotes],
  }));
  const alerts = detectEmergingAlerts(grievances);
  const recommendations = buildRecommendationsFromClusters(clusters, interventions);

  return {
    grievances,
    clusters,
    alerts,
    recommendations,
    interventions,
    feedback: bundle.feedback.map((f) => ({ ...f })),
    governance: {
      retentionDays: 365,
      piiRedactionEnabled: true,
      requireHumanReviewForActions: true,
      smallGroupSuppressionThreshold: 5,
      similarityThreshold: 0.72,
      demoMode: true,
      dataProvenanceLabel: 'Synthetic CM Helpline 181 Demonstration Dataset (Client Demo Fallback)',
    },
    auditLogs: [
      {
        id: 'AUD-001',
        timestamp: new Date().toISOString(),
        actor: 'system',
        action: 'CLIENT_DEMO_INITIALIZED',
        resource: 'synthetic-dataset',
        outcome: 'success',
        detail: `Loaded ${grievances.length} seeded synthetic records in browser demo mode.`,
      },
    ],
    aiLatenciesMs: [],
  };
}

function getState(): LocalDemoState {
  if (!state) state = initState();
  return state;
}

/**
 * Browser-side demonstration fallback that reuses shared intelligence and validation
 * modules when the Express/Vercel serverless API is unreachable.
 */
export const localDemoApi = {
  getDashboard(filters: GlobalFilters) {
    const s = getState();
    return computeDashboardSummary(s.grievances, s.clusters, s.alerts, s.interventions, filters);
  },
  getGrievances(
    filters: GlobalFilters,
    page: number,
    pageSize: number,
    sortBy: string,
    sortDir: 'asc' | 'desc',
  ) {
    const s = getState();
    const filtered = filterGrievances(s.grievances, filters);
    const dir = sortDir === 'asc' ? 1 : -1;
    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'priority') {
        const order = { Critical: 4, High: 3, Medium: 2, Low: 1 };
        return (order[a.priority] - order[b.priority]) * dir;
      }
      if (sortBy === 'status') return a.status.localeCompare(b.status) * dir;
      if (sortBy === 'district') return a.district.localeCompare(b.district) * dir;
      return a.submittedAt.localeCompare(b.submittedAt) * dir;
    });
    const start = (page - 1) * pageSize;
    return {
      items: sorted.slice(start, start + pageSize),
      total: sorted.length,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(sorted.length / pageSize)),
    };
  },
  createGrievance(payload: CreateGrievanceInput) {
    const s = getState();
    const created = buildCreatedGrievanceRecord(payload, s.grievances.length + 1);
    s.grievances.unshift(created.record);
    return created;
  },
  importDataset(payload: { format: 'csv' | 'json'; content: string; replaceExisting?: boolean }) {
    const s = getState();
    const result = parseAndValidateImportDataset(
      payload.format,
      payload.content,
      s.grievances.length,
    );
    if (result.imported.length > 0) {
      if (payload.replaceExisting) {
        const evalOnly = s.grievances.filter((g) => g.datasetSplit === 'evaluation');
        s.grievances = [...result.imported, ...evalOnly];
      } else {
        s.grievances = [...result.imported, ...s.grievances];
      }
      s.alerts = detectEmergingAlerts(s.grievances);
    }
    return {
      importedCount: result.imported.length,
      errorCount: result.errors.length,
      errors: result.errors.slice(0, 25),
    };
  },
  analyzeText(text: string) {
    const s = getState();
    const t0 = Date.now();
    const res = analyzeGrievanceDeterministic(text, s.grievances);
    s.aiLatenciesMs.push(Date.now() - t0);
    return res;
  },
  getClusters() {
    return { items: getState().clusters };
  },
  getClusterDetail(id: string) {
    const s = getState();
    const cluster = s.clusters.find((c) => c.id === id) ?? s.clusters[0]!;
    return {
      cluster,
      grievances: s.grievances.filter((g) => cluster.grievanceIds.includes(g.id)).slice(0, 60),
    };
  },
  actOnCluster(
    id: string,
    payload: {
      action: 'accepted' | 'rejected' | 'corrected' | 'merged' | 'split';
      updatedRootCause?: string;
      reason: string;
      actor?: string;
    },
  ) {
    const s = getState();
    const cluster = s.clusters.find((c) => c.id === id) ?? s.clusters[0]!;
    if (payload.action === 'corrected' && payload.updatedRootCause) {
      cluster.rootCause = payload.updatedRootCause;
    }
    cluster.reviewStatus = payload.action;
    cluster.correctionHistory.unshift({
      id: `COR-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: payload.action,
      actor: payload.actor ?? 'Officer Review (Demo)',
      reason: payload.reason,
    });
    return { cluster, clusters: s.clusters };
  },
  getRepeats(threshold: number) {
    const s = getState();
    const links = detectRepeatLinks(s.grievances, threshold, 140);
    const countsByType = links.reduce<Record<string, number>>((acc, item) => {
      acc[item.classification] = (acc[item.classification] ?? 0) + 1;
      return acc;
    }, {});
    return { threshold, totalLinks: links.length, countsByType, links };
  },
  getAlerts() {
    return { items: getState().alerts };
  },
  actOnAlert(
    id: string,
    payload: { status: 'acknowledged' | 'under_review' | 'dismissed' | 'intervention_created' },
  ) {
    const s = getState();
    const alert = s.alerts.find((a) => a.id === id) ?? s.alerts[0]!;
    alert.status = payload.status;
    return { alert, alerts: s.alerts };
  },
  getQuality() {
    return evaluateResolutionQuality(getState().grievances);
  },
  getRecommendations() {
    return { items: getState().recommendations };
  },
  actOnRecommendation(
    id: string,
    payload: { action: 'approve' | 'edit' | 'reject' | 'convert'; suggestedAction?: string },
  ) {
    const s = getState();
    const rec = s.recommendations.find((r) => r.id === id) ?? s.recommendations[0]!;
    if (payload.action === 'edit' && payload.suggestedAction) {
      rec.suggestedAction = payload.suggestedAction;
      rec.status = 'edited';
    } else if (payload.action === 'approve') rec.status = 'approved';
    else if (payload.action === 'reject') rec.status = 'rejected';
    else if (payload.action === 'convert') rec.status = 'converted';
    return { recommendation: rec, interventions: s.interventions };
  },
  getInterventions() {
    return { items: getState().interventions };
  },
  updateIntervention(
    id: string,
    payload: { status?: InterventionRecord['status']; progressPct?: number; note?: string },
  ) {
    const s = getState();
    const item = s.interventions.find((i) => i.id === id) ?? s.interventions[0]!;
    if (payload.status) item.status = payload.status;
    if (payload.progressPct !== undefined) item.progressPct = payload.progressPct;
    if (payload.note) item.evidenceAndNotes.unshift(payload.note);
    return { intervention: item };
  },
  assistantChat(message: string, language: 'en' | 'hi') {
    const s = getState();
    const summary = computeDashboardSummary(s.grievances, s.clusters, s.alerts, s.interventions);
    const { flaggedInjection } = sanitizeUntrustedText(message);
    if (flaggedInjection) {
      return {
        reply: 'Security guard triggered: only dataset-grounded queries are permitted.',
        references: [],
        providerMode: 'deterministic_demo' as const,
      };
    }
    return {
      reply:
        language === 'hi'
          ? `सिंथेटिक डेमो सारांश (${summary.kpis.totalGrievances} शिकायतें): रिपीट दर ${summary.kpis.repeatComplaintRatePct}%, प्रमुख जिला ${summary.districtDistribution[0]?.district ?? 'Bhopal'}।`
          : `Active synthetic dataset snapshot (${summary.kpis.totalGrievances} grievances): ${summary.kpis.repeatComplaintRatePct}% repeat rate; top district is ${summary.districtDistribution[0]?.district ?? 'Bhopal'} (${summary.districtDistribution[0]?.repeatRatePct ?? 0}% repeat rate).`,
      references: [s.clusters[0]?.id ?? 'CLU-001', s.alerts[0]?.id ?? 'ALT-001'],
      providerMode: 'deterministic_demo' as const,
    };
  },
  transcribeSpeech(payload: { fallbackTranscript?: string }) {
    return {
      transcript: redactPII(payload.fallbackTranscript ?? '').redactedText,
      mode: 'text_fallback' as const,
      detail: 'Processed via editable transcript fallback with PII redaction.',
    };
  },
  getFeedback() {
    return { items: getState().feedback };
  },
  createFeedback(
    payload: Omit<OfficerFeedbackItem, 'id' | 'createdAt' | 'officerRole'> & {
      officerRole?: string;
    },
  ) {
    const s = getState();
    const item: OfficerFeedbackItem = {
      id: `FB-${String(s.feedback.length + 1).padStart(3, '0')}`,
      ...payload,
      officerRole: payload.officerRole ?? 'Departmental Officer (Demo)',
      createdAt: new Date().toISOString(),
    };
    s.feedback.unshift(item);
    return { item };
  },
  getEvaluation() {
    const s = getState();
    const avg =
      s.aiLatenciesMs.length > 0
        ? Math.round(s.aiLatenciesMs.reduce((a, b) => a + b, 0) / s.aiLatenciesMs.length)
        : null;
    return computeEvaluationMetrics(s.grievances, s.clusters, s.interventions, s.feedback, avg);
  },
  getIntegrationsStatus(): { services: GoogleServiceIntegration[] } {
    return {
      services: [
        {
          id: 'gemini',
          name: 'Google Gemini API',
          purpose: 'Bilingual analysis & grounded intelligence assistant',
          configured: false,
          connected: false,
          mode: 'not_configured',
          lastVerifiedAt: null,
          detail: 'Running deterministic TF-IDF/heuristic fallback in demo mode',
          fallbackBehavior: 'Deterministic bilingual TF-IDF & heuristic intelligence',
        },
        {
          id: 'maps',
          name: 'Google Maps Platform',
          purpose: 'Madhya Pradesh district hotspot visualization',
          configured: Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY),
          connected: Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY),
          mode: import.meta.env.VITE_GOOGLE_MAPS_API_KEY ? 'live' : 'demo_fallback',
          lastVerifiedAt: null,
          detail: 'Interactive SVG Madhya Pradesh district map active',
          fallbackBehavior: 'Offline Madhya Pradesh district SVG map',
        },
      ],
    };
  },
  getGovernance() {
    const s = getState();
    return { settings: s.governance, auditLogs: s.auditLogs };
  },
  updateGovernance(payload: Partial<GovernanceSettings>) {
    const s = getState();
    s.governance = { ...s.governance, ...payload };
    return { settings: s.governance };
  },
  resetDemo() {
    state = initState();
    return {
      message: 'Synthetic demonstration dataset reset cleanly.',
      grievancesCount: state.grievances.length,
    };
  },
};
