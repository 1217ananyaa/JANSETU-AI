import { z } from 'zod';

export const AnalyzeInputSchema = z.object({
  text: z.string().min(5, 'Please enter at least 5 characters of grievance text.').max(4000),
});

export const CreateGrievanceSchema = z.object({
  description: z.string().min(8).max(3000),
  district: z.string().min(2).max(60),
  zone: z.string().min(2).max(80).optional(),
  department: z.string().min(2).max(120).optional(),
  serviceCategory: z.string().min(2).max(80).optional(),
  subcategory: z.string().min(2).max(100).optional(),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  isRepeat: z.boolean().optional(),
});

export const ImportDatasetSchema = z.object({
  format: z.enum(['csv', 'json']),
  content: z.string().min(2).max(2_500_000),
  replaceExisting: z.boolean().optional(),
});

export const ClusterActionSchema = z.object({
  action: z.enum(['accepted', 'rejected', 'corrected', 'merged', 'split']),
  updatedRootCause: z.string().min(5).max(500).optional(),
  mergeTargetClusterId: z.string().optional(),
  splitLabel: z.string().min(3).max(200).optional(),
  reason: z.string().min(3, 'Please provide a brief audit reason.').max(500),
  actor: z.string().min(2).max(80).default('Officer Review (Demo)'),
});

export const AlertActionSchema = z.object({
  status: z.enum(['acknowledged', 'under_review', 'dismissed', 'intervention_created']),
  note: z.string().max(400).optional(),
});

export const RecommendationActionSchema = z.object({
  action: z.enum(['approve', 'edit', 'reject', 'convert']),
  suggestedAction: z.string().min(5).max(600).optional(),
  assignedOfficer: z.string().min(2).max(100).optional(),
  targetCompletionDate: z.string().optional(),
});

export const InterventionCreateSchema = z.object({
  clusterId: z.string().min(2),
  recommendationId: z.string().optional(),
  title: z.string().min(5).max(220),
  responsibleDepartment: z.string().min(2).max(120),
  assignedOfficer: z.string().min(2).max(100),
  districts: z.array(z.string()).min(1),
  serviceCategory: z.string().min(2),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
  targetCompletionDate: z.string().min(4),
});

export const InterventionUpdateSchema = z.object({
  status: z
    .enum(['Proposed', 'Under Review', 'Approved', 'In Progress', 'Completed', 'Monitoring', 'Closed'])
    .optional(),
  progressPct: z.number().min(0).max(100).optional(),
  note: z.string().min(2).max(500).optional(),
  actor: z.string().max(80).optional(),
});

export const FeedbackCreateSchema = z.object({
  targetType: z.enum(['classification', 'root_cause', 'duplicate', 'recommendation']),
  targetId: z.string().min(2).max(60),
  decision: z.enum(['accepted', 'rejected', 'corrected']),
  originalValue: z.string().min(1).max(300),
  correctedValue: z.string().min(1).max(300),
  reason: z.string().min(3).max(500),
  officerRole: z.string().min(2).max(80).default('Departmental Officer (Demo)'),
});

export const AssistantChatSchema = z.object({
  message: z.string().min(2).max(1500),
  language: z.enum(['en', 'hi']).default('en'),
});

export const SpeechTranscribeSchema = z.object({
  consentGranted: z.literal(true, {
    errorMap: () => ({ message: 'Explicit user consent is required before processing audio.' }),
  }),
  languageCode: z.enum(['hi-IN', 'en-IN']).default('hi-IN'),
  audioBase64: z.string().min(10).max(5_000_000).optional(),
  fallbackTranscript: z.string().max(2000).optional(),
});

export const GovernanceUpdateSchema = z.object({
  retentionDays: z.number().int().min(30).max(1825).optional(),
  piiRedactionEnabled: z.boolean().optional(),
  requireHumanReviewForActions: z.boolean().optional(),
  smallGroupSuppressionThreshold: z.number().int().min(3).max(25).optional(),
  similarityThreshold: z.number().min(0.4).max(0.95).optional(),
});
