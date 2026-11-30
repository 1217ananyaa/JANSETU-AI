export type LanguageCode = 'en' | 'hi';
export type GrievanceLanguage = 'en' | 'hi' | 'hinglish' | 'mixed';

export type GrievanceStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed' | 'Reopened';
export type GrievancePriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type RepeatType =
  | 'none'
  | 'exact_duplicate'
  | 'near_duplicate'
  | 'reopened'
  | 'shared_service_failure'
  | 'chronic_infrastructure';

export type ConfidenceMethod = 'gemini_structured' | 'heuristic_similarity' | 'not_evaluated';
export type QualityFlag = 'genuine' | 'needs_review' | 'premature_closure' | 'pending';

export interface GrievanceRecord {
  id: string;
  description: string;
  redactedDescription: string;
  language: GrievanceLanguage;
  department: string;
  serviceCategory: string;
  subcategory: string;
  district: string;
  zone: string;
  submittedAt: string;
  resolvedAt: string | null;
  slaDays: number;
  status: GrievanceStatus;
  priority: GrievancePriority;
  reopenCount: number;
  isReopened: boolean;
  isRepeat: boolean;
  repeatType: RepeatType;
  repeatGroupId: string | null;
  clusterId: string | null;
  aiConfidence: number | null;
  confidenceMethod: ConfidenceMethod;
  resolutionQualityScore: number | null;
  qualityFlag: QualityFlag;
  citizenFeedbackRating: number | null;
  correctiveActionEvidence: string | null;
  isSynthetic: boolean;
  datasetSplit: 'operational' | 'evaluation';
  groundTruthCategory?: string;
}

export type ClusterReviewStatus =
  | 'pending_review'
  | 'accepted'
  | 'rejected'
  | 'corrected'
  | 'merged'
  | 'split';

export interface ClusterCorrectionEntry {
  id: string;
  timestamp: string;
  action: ClusterReviewStatus;
  actor: string;
  previousRootCause?: string;
  updatedRootCause?: string;
  reason: string;
}

export interface RootCauseCluster {
  id: string;
  title: string;
  titleHi: string;
  rootCause: string;
  rootCauseHi: string;
  departments: string[];
  districts: string[];
  serviceCategory: string;
  grievanceIds: string[];
  frequency: number;
  repeatCount: number;
  reopenCount: number;
  firstObservedAt: string;
  latestOccurrenceAt: string;
  supportingEvidence: string[];
  emergingTrend: 'spiking' | 'rising' | 'stable' | 'declining';
  growthRatePct: number;
  suggestedIntervention: string;
  reviewStatus: ClusterReviewStatus;
  similarityMethod: 'gemini_embedding' | 'deterministic_tfidf';
  confidenceNote: string;
  correctionHistory: ClusterCorrectionEntry[];
}

export interface RepeatLink {
  id: string;
  sourceId: string;
  targetId: string;
  similarityScore: number;
  serviceCategory: string;
  district: string;
  temporalGapDays: number;
  classification: Exclude<RepeatType, 'none'>;
  reasons: string[];
  privacyNote: string;
}

export type AlertStatus =
  | 'new'
  | 'acknowledged'
  | 'under_review'
  | 'dismissed'
  | 'intervention_created';

export interface EmergingAlert {
  id: string;
  title: string;
  titleHi: string;
  severity: 'critical' | 'high' | 'medium';
  district: string;
  department: string;
  serviceCategory: string;
  detectedPattern: string;
  baselineAvg: number;
  currentWindowCount: number;
  pctChange: number;
  sampleSize: number;
  supportingGrievanceIds: string[];
  suggestedNextSteps: string;
  detectedAt: string;
  status: AlertStatus;
  correlationDisclaimer: string;
}

export type InterventionStatus =
  | 'Proposed'
  | 'Under Review'
  | 'Approved'
  | 'In Progress'
  | 'Completed'
  | 'Monitoring'
  | 'Closed';

export interface PreventiveRecommendation {
  id: string;
  clusterId: string;
  identifiedProblem: string;
  likelyRootCause: string;
  supportingEvidence: string[];
  suggestedAction: string;
  responsibleDepartment: string;
  affectedService: string;
  affectedDistricts: string[];
  proposedPriority: GrievancePriority;
  suggestedTimelineDays: number;
  expectedOutcome: string;
  assumptionsAndUncertainty: string;
  successMetric: string;
  status: 'advisory' | 'approved' | 'edited' | 'rejected' | 'converted';
  linkedInterventionId?: string;
}

export interface InterventionHistoryEntry {
  id: string;
  timestamp: string;
  fromStatus: InterventionStatus | null;
  toStatus: InterventionStatus;
  actor: string;
  note: string;
}

export interface InterventionRecord {
  id: string;
  recommendationId: string;
  clusterId: string;
  title: string;
  responsibleDepartment: string;
  assignedOfficer: string;
  districts: string[];
  serviceCategory: string;
  priority: GrievancePriority;
  status: InterventionStatus;
  targetCompletionDate: string;
  createdAt: string;
  progressPct: number;
  evidenceAndNotes: string[];
  beforeMetrics: {
    periodLabel: string;
    complaintCount: number;
    repeatRatePct: number;
    reopenRatePct: number;
  };
  afterMetrics: {
    periodLabel: string;
    complaintCount: number;
    repeatRatePct: number;
    reopenRatePct: number;
  };
  outcomeEvaluation: string;
  associationDisclaimer: string;
  history: InterventionHistoryEntry[];
}

export interface OfficerFeedbackItem {
  id: string;
  targetType: 'classification' | 'root_cause' | 'duplicate' | 'recommendation';
  targetId: string;
  decision: 'accepted' | 'rejected' | 'corrected';
  originalValue: string;
  correctedValue: string;
  reason: string;
  officerRole: string;
  createdAt: string;
}

export interface GlobalFilters {
  dateFrom?: string;
  dateTo?: string;
  district?: string;
  department?: string;
  serviceCategory?: string;
  status?: string;
  priority?: string;
  language?: string;
  search?: string;
}

export interface DashboardKpis {
  totalGrievances: number;
  resolvedGrievances: number;
  pendingGrievances: number;
  repeatComplaints: number;
  repeatComplaintRatePct: number;
  reopenedGrievances: number;
  reopeningRatePct: number;
  activeRootCauseClusters: number;
  emergingIssues: number;
  preventiveInterventions: number;
  actionClosureRatePct: number;
  avgResolutionHours: number;
  avgResolutionQualityScore: number;
  slaComplianceRatePct: number;
}

export interface DashboardSummary {
  kpis: DashboardKpis;
  volumeTrend: Array<{
    date: string;
    total: number;
    repeats: number;
    resolved: number;
    reopened: number;
  }>;
  departmentDistribution: Array<{
    department: string;
    total: number;
    repeats: number;
    repeatRatePct: number;
    avgQuality: number;
  }>;
  districtDistribution: Array<{
    district: string;
    total: number;
    repeats: number;
    reopened: number;
    repeatRatePct: number;
    topCategory: string;
    lat: number;
    lng: number;
    suppressed: boolean;
  }>;
  resolutionPerformance: Array<{
    department: string;
    slaCompliantPct: number;
    avgHours: number;
    reopenRatePct: number;
  }>;
  rootCauseDistribution: Array<{
    clusterId: string;
    label: string;
    count: number;
    repeatCount: number;
    trend: string;
  }>;
  topRecurringFailures: Array<{
    serviceCategory: string;
    department: string;
    count: number;
    repeatCount: number;
    repeatRatePct: number;
  }>;
  executiveBriefing: {
    mode: 'gemini' | 'deterministic_demo';
    generatedAt: string;
    summaryEn: string;
    summaryHi: string;
    highlights: string[];
  };
}

export interface AnalyzerResult {
  redactedInput: string;
  redactionStats: {
    totalRedacted: number;
    types: string[];
  };
  detectedLanguage: GrievanceLanguage;
  suggestedDepartment: string;
  serviceCategory: string;
  subcategory: string;
  keyIssue: string;
  likelyRootCause: string;
  taxonomyCode: string;
  urgencyLevel: GrievancePriority;
  urgencyIndicators: string[];
  potentialDuplicates: Array<{
    id: string;
    similarity: number;
    district: string;
    serviceCategory: string;
    excerpt: string;
    relationship: Exclude<RepeatType, 'none'>;
  }>;
  suggestedPreventiveActions: string[];
  supportingEvidence: string[];
  confidenceScore: number | null;
  confidenceLabel: string;
  uncertaintyNote: string;
  reasoningExplanation: string;
  humanReviewRequired: true;
  providerMode: 'gemini' | 'deterministic_demo';
}

export interface EvaluationMetrics {
  sampleSize: number;
  operationalSize: number;
  evaluationSplitPolicy: string;
  classificationF1: number | null;
  precision: number | null;
  recall: number | null;
  duplicateDetectionAccuracy: number | null;
  rootCauseAcceptanceRate: number | null;
  repeatComplaintRatePct: number;
  avgTimeToIdentifyIssueHours: number;
  actionClosureRatePct: number;
  reopeningRatePct: number;
  avgAiLatencyMs: number | null;
  confusionMatrix: Array<{
    actual: string;
    predicted: string;
    count: number;
  }>;
  metricDefinitions: Array<{
    name: string;
    formula: string;
    dataSource: string;
    caveat: string;
  }>;
}

export interface GoogleServiceIntegration {
  id: string;
  name: string;
  purpose: string;
  configured: boolean;
  connected: boolean;
  mode: 'live' | 'demo_fallback' | 'not_configured';
  lastVerifiedAt: string | null;
  detail: string;
  fallbackBehavior: string;
}

export interface GovernanceSettings {
  retentionDays: number;
  piiRedactionEnabled: boolean;
  requireHumanReviewForActions: boolean;
  smallGroupSuppressionThreshold: number;
  similarityThreshold: number;
  demoMode: boolean;
  dataProvenanceLabel: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  resource: string;
  outcome: 'success' | 'blocked' | 'error';
  detail: string;
}
