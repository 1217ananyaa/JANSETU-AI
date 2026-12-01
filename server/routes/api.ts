import { Router } from 'express';
import { MP_DISTRICTS } from '../../shared/constants.js';
import { parseCsv, toCsv } from '../../shared/csv.js';
import {
  buildRecommendationsFromClusters,
  classifyGrievanceHeuristic,
  computeDashboardSummary,
  computeEvaluationMetrics,
  detectEmergingAlerts,
  detectGrievanceLanguage,
  detectRepeatLinks,
  evaluateResolutionQuality,
  filterGrievances,
} from '../../shared/intelligence.js';
import { redactPII, sanitizeUntrustedText } from '../../shared/redaction.js';
import type { GlobalFilters, GrievanceRecord, InterventionRecord } from '../../shared/types.js';
import type { ServerConfig } from '../config/env.js';
import { ApiError, requireOfficerAuth } from '../middleware/security.js';
import { storeRepo } from '../repositories/store.js';
import {
  analyzeGrievanceWithAI,
  generateAssistantResponse,
  getGoogleIntegrationsStatus,
  transcribeAudioWithGoogle,
} from '../services/googleServices.js';
import {
  AlertActionSchema,
  AnalyzeInputSchema,
  AssistantChatSchema,
  ClusterActionSchema,
  CreateGrievanceSchema,
  FeedbackCreateSchema,
  GovernanceUpdateSchema,
  ImportDatasetSchema,
  InterventionCreateSchema,
  InterventionUpdateSchema,
  RecommendationActionSchema,
  SpeechTranscribeSchema,
} from '../validators/schemas.js';

function parseFiltersFromQuery(query: Record<string, unknown>): GlobalFilters {
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  return {
    dateFrom: str(query.dateFrom),
    dateTo: str(query.dateTo),
    district: str(query.district),
    department: str(query.department),
    serviceCategory: str(query.serviceCategory),
    status: str(query.status),
    priority: str(query.priority),
    language: str(query.language),
    search: str(query.search),
  };
}

export function createApiRouter(config: ServerConfig): Router {
  const router = Router();
  const officerGuard = requireOfficerAuth(config);

  router.get('/health', (_req, res) => {
    const state = storeRepo.getState();
    res.json({
      status: 'ok',
      service: 'jansetu-ai-api',
      demoMode: config.demoMode,
      recordsCount: state.grievances.length,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/dashboard', (req, res) => {
    const state = storeRepo.getState();
    const filters = parseFiltersFromQuery(req.query as Record<string, unknown>);
    const summary = computeDashboardSummary(
      state.grievances,
      state.clusters,
      state.alerts,
      state.interventions,
      filters,
    );
    res.json(summary);
  });

  router.get('/grievances', (req, res) => {
    const state = storeRepo.getState();
    const filters = parseFiltersFromQuery(req.query as Record<string, unknown>);
    const filtered = filterGrievances(state.grievances, filters);

    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'submittedAt';
    const sortDir = req.query.sortDir === 'asc' ? 1 : -1;
    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'priority') {
        const order = { Critical: 4, High: 3, Medium: 2, Low: 1 };
        return (order[a.priority] - order[b.priority]) * sortDir;
      }
      if (sortBy === 'status') {
        return a.status.localeCompare(b.status) * sortDir;
      }
      if (sortBy === 'district') {
        return a.district.localeCompare(b.district) * sortDir;
      }
      return a.submittedAt.localeCompare(b.submittedAt) * sortDir;
    });

    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.min(100, Math.max(5, Number(req.query.pageSize ?? 20)));
    const start = (page - 1) * pageSize;

    res.json({
      items: sorted.slice(start, start + pageSize),
      total: sorted.length,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(sorted.length / pageSize)),
    });
  });

  router.post('/grievances', officerGuard, (req, res, next) => {
    try {
      const parsed = CreateGrievanceSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid grievance payload');
      }
      const state = storeRepo.getState();
      const { sanitized } = sanitizeUntrustedText(parsed.data.description);
      const redaction = redactPII(sanitized);
      const cls = classifyGrievanceHeuristic(redaction.redactedText);
      const districtMeta = MP_DISTRICTS.find((d) => d.name === parsed.data.district);

      const newId = `MP-181-${String(state.grievances.length + 1).padStart(5, '0')}`;
      const record: GrievanceRecord = {
        id: newId,
        description: redaction.redactedText,
        redactedDescription: redaction.redactedText,
        language: detectGrievanceLanguage(redaction.redactedText),
        department: parsed.data.department ?? cls.department,
        serviceCategory: parsed.data.serviceCategory ?? cls.serviceCategory,
        subcategory: parsed.data.subcategory ?? cls.subcategory,
        district: parsed.data.district,
        zone: parsed.data.zone ?? districtMeta?.zones[0] ?? 'Central Zone',
        submittedAt: new Date().toISOString(),
        resolvedAt: null,
        slaDays: cls.slaDays,
        status: 'Open',
        priority: parsed.data.priority ?? cls.urgencyLevel,
        reopenCount: 0,
        isReopened: false,
        isRepeat: Boolean(parsed.data.isRepeat),
        repeatType: parsed.data.isRepeat ? 'shared_service_failure' : 'none',
        repeatGroupId: null,
        clusterId: null,
        aiConfidence: cls.confidenceScore,
        confidenceMethod: 'heuristic_similarity',
        resolutionQualityScore: null,
        qualityFlag: 'pending',
        citizenFeedbackRating: null,
        correctiveActionEvidence: null,
        isSynthetic: true,
        datasetSplit: 'operational',
      };

      state.grievances.unshift(record);
      storeRepo.appendAudit(
        'demo-officer',
        'GRIEVANCE_CREATED',
        newId,
        'success',
        `Added demo record (${redaction.redactionCount} PII items redacted).`,
      );
      storeRepo.save();

      res.status(201).json({
        record,
        redactionCount: redaction.redactionCount,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/grievances/import', officerGuard, (req, res, next) => {
    try {
      const parsed = ImportDatasetSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid import payload');
      }

      const state = storeRepo.getState();
      const errors: Array<{ row: number; reason: string }> = [];
      const imported: GrievanceRecord[] = [];
      const knownDistricts = new Set(MP_DISTRICTS.map((d) => d.name.toLowerCase()));

      let rawRows: Array<Record<string, string>> = [];
      if (parsed.data.format === 'json') {
        let jsonParsed: unknown;
        try {
          jsonParsed = JSON.parse(parsed.data.content);
        } catch {
          throw new ApiError(400, 'Malformed JSON payload.');
        }
        if (!Array.isArray(jsonParsed)) {
          throw new ApiError(400, 'JSON import must be an array of grievance objects.');
        }
        rawRows = jsonParsed.map((item) => {
          const obj = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
          const normalized: Record<string, string> = {};
          for (const [k, v] of Object.entries(obj)) {
            normalized[k] = v === null || v === undefined ? '' : String(v);
          }
          return normalized;
        });
      } else {
        const matrix = parseCsv(parsed.data.content);
        if (matrix.length < 2) {
          throw new ApiError(400, 'CSV must include a header row and at least one data row.');
        }
        const headers = matrix[0]!.map((h) => h.trim());
        for (let r = 1; r < matrix.length; r += 1) {
          const obj: Record<string, string> = {};
          headers.forEach((h, idx) => {
            obj[h] = matrix[r]?.[idx] ?? '';
          });
          rawRows.push(obj);
        }
      }

      rawRows.slice(0, 1000).forEach((row, idx) => {
        const rowNum = idx + 1;
        const desc = (row.description ?? row.redactedDescription ?? '').trim();
        const district = (row.district ?? '').trim();

        if (desc.length < 8) {
          errors.push({ row: rowNum, reason: 'Description missing or shorter than 8 characters.' });
          return;
        }
        if (!district || !knownDistricts.has(district.toLowerCase())) {
          errors.push({
            row: rowNum,
            reason: `District "${district || '(empty)'}" is not a valid Madhya Pradesh district in this workspace.`,
          });
          return;
        }

        const matchedDistrict =
          MP_DISTRICTS.find((d) => d.name.toLowerCase() === district.toLowerCase()) ?? MP_DISTRICTS[0]!;
        const { sanitized } = sanitizeUntrustedText(desc);
        const redaction = redactPII(sanitized);
        const cls = classifyGrievanceHeuristic(redaction.redactedText);
        const id =
          row.id && row.id.trim().length >= 3
            ? row.id.trim()
            : `IMP-181-${String(state.grievances.length + imported.length + 1).padStart(5, '0')}`;

        imported.push({
          id,
          description: redaction.redactedText,
          redactedDescription: redaction.redactedText,
          language: detectGrievanceLanguage(redaction.redactedText),
          department: row.department?.trim() || cls.department,
          serviceCategory: row.serviceCategory?.trim() || cls.serviceCategory,
          subcategory: cls.subcategory,
          district: matchedDistrict.name,
          zone: row.zone?.trim() || matchedDistrict.zones[0] || 'Central Zone',
          submittedAt: row.submittedAt && !Number.isNaN(Date.parse(row.submittedAt))
            ? new Date(row.submittedAt).toISOString()
            : new Date().toISOString(),
          resolvedAt: null,
          slaDays: cls.slaDays,
          status:
            row.status === 'Closed' ||
            row.status === 'Resolved' ||
            row.status === 'In Progress' ||
            row.status === 'Reopened'
              ? row.status
              : 'Open',
          priority:
            row.priority === 'Critical' ||
            row.priority === 'High' ||
            row.priority === 'Low'
              ? row.priority
              : 'Medium',
          reopenCount: Number(row.reopenCount ?? 0) || 0,
          isReopened: row.status === 'Reopened' || Number(row.reopenCount ?? 0) > 0,
          isRepeat: row.isRepeat === 'true',
          repeatType: row.isRepeat === 'true' ? 'shared_service_failure' : 'none',
          repeatGroupId: null,
          clusterId: null,
          aiConfidence: cls.confidenceScore,
          confidenceMethod: 'heuristic_similarity',
          resolutionQualityScore: null,
          qualityFlag: 'pending',
          citizenFeedbackRating: null,
          correctiveActionEvidence: null,
          isSynthetic: true,
          datasetSplit: 'operational',
        });
      });

      if (imported.length > 0) {
        if (parsed.data.replaceExisting) {
          const evalOnly = state.grievances.filter((g) => g.datasetSplit === 'evaluation');
          state.grievances = [...imported, ...evalOnly];
        } else {
          state.grievances = [...imported, ...state.grievances];
        }
        state.alerts = detectEmergingAlerts(state.grievances);
        storeRepo.appendAudit(
          'demo-officer',
          'DATASET_IMPORTED',
          'grievances',
          'success',
          `Imported ${imported.length} rows (${errors.length} invalid rows skipped).`,
        );
        storeRepo.save();
      }

      res.status(imported.length > 0 ? 200 : 400).json({
        importedCount: imported.length,
        errorCount: errors.length,
        errors: errors.slice(0, 25),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/grievances/export', (req, res) => {
    const state = storeRepo.getState();
    const filters = parseFiltersFromQuery(req.query as Record<string, unknown>);
    const filtered = filterGrievances(state.grievances, filters).slice(0, 2000);
    const format = req.query.format === 'json' ? 'json' : 'csv';

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="jansetu-deidentified-grievances.json"');
      res.send(
        JSON.stringify(
          filtered.map((g) => ({
            id: g.id,
            redactedDescription: g.redactedDescription,
            language: g.language,
            department: g.department,
            serviceCategory: g.serviceCategory,
            district: g.district,
            zone: g.zone,
            submittedAt: g.submittedAt,
            resolvedAt: g.resolvedAt,
            status: g.status,
            priority: g.priority,
            isRepeat: g.isRepeat,
            isReopened: g.isReopened,
            clusterId: g.clusterId,
            isSynthetic: g.isSynthetic,
          })),
          null,
          2,
        ),
      );
      return;
    }

    const csv = toCsv(
      [
        'id',
        'redactedDescription',
        'language',
        'department',
        'serviceCategory',
        'district',
        'zone',
        'submittedAt',
        'resolvedAt',
        'status',
        'priority',
        'isRepeat',
        'isReopened',
        'clusterId',
        'qualityFlag',
        'isSynthetic',
      ],
      filtered.map((g) => [
        g.id,
        g.redactedDescription,
        g.language,
        g.department,
        g.serviceCategory,
        g.district,
        g.zone,
        g.submittedAt,
        g.resolvedAt ?? '',
        g.status,
        g.priority,
        g.isRepeat,
        g.isReopened,
        g.clusterId ?? '',
        g.qualityFlag,
        g.isSynthetic,
      ]),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="jansetu-deidentified-grievances.csv"');
    res.send(csv);
  });

  router.post('/analyze', async (req, res, next) => {
    try {
      const parsed = AnalyzeInputSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid analysis request.');
      }
      const state = storeRepo.getState();
      const { result, latencyMs } = await analyzeGrievanceWithAI(
        parsed.data.text,
        state.grievances,
        config,
      );
      state.aiLatenciesMs.push(latencyMs);
      if (state.aiLatenciesMs.length > 50) state.aiLatenciesMs.shift();
      storeRepo.appendAudit(
        'demo-user',
        'AI_ANALYZE',
        result.taxonomyCode,
        'success',
        `Analyzed grievance (${result.detectedLanguage}, ${result.providerMode}, ${latencyMs}ms).`,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/clusters', (_req, res) => {
    const state = storeRepo.getState();
    res.json({ items: state.clusters });
  });

  router.get('/clusters/:id', (req, res, next) => {
    try {
      const state = storeRepo.getState();
      const cluster = state.clusters.find((c) => c.id === req.params.id);
      if (!cluster) throw new ApiError(404, 'Root-cause cluster not found.');
      const linkedGrievances = state.grievances
        .filter((g) => cluster.grievanceIds.includes(g.id))
        .slice(0, 60);
      res.json({ cluster, grievances: linkedGrievances });
    } catch (err) {
      next(err);
    }
  });

  router.post('/clusters/:id/action', officerGuard, (req, res, next) => {
    try {
      const parsed = ClusterActionSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid cluster review action.');
      }
      const state = storeRepo.getState();
      const cluster = state.clusters.find((c) => c.id === req.params.id);
      if (!cluster) throw new ApiError(404, 'Root-cause cluster not found.');

      const { action, updatedRootCause, mergeTargetClusterId, splitLabel, reason, actor } = parsed.data;
      const prevRootCause = cluster.rootCause;

      if (action === 'corrected' && updatedRootCause) {
        cluster.rootCause = updatedRootCause;
      } else if (action === 'merged' && mergeTargetClusterId) {
        const target = state.clusters.find((c) => c.id === mergeTargetClusterId);
        if (!target || target.id === cluster.id) {
          throw new ApiError(400, 'Select a different valid target cluster to merge into.');
        }
        const mergedIds = Array.from(new Set([...target.grievanceIds, ...cluster.grievanceIds]));
        target.grievanceIds = mergedIds;
        target.frequency = mergedIds.length;
        target.repeatCount += cluster.repeatCount;
        target.districts = Array.from(new Set([...target.districts, ...cluster.districts]));
        target.correctionHistory.unshift({
          id: `COR-${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'merged',
          actor,
          reason: `Merged ${cluster.id} into ${target.id}: ${reason}`,
        });
      } else if (action === 'split' && cluster.grievanceIds.length >= 2) {
        const half = Math.ceil(cluster.grievanceIds.length / 2);
        const movedIds = cluster.grievanceIds.splice(half);
        cluster.frequency = cluster.grievanceIds.length;
        const newId = `CLU-${String(state.clusters.length + 1).padStart(3, '0')}`;
        state.clusters.push({
          ...cluster,
          id: newId,
          title: splitLabel ?? `${cluster.title} (Sub-cluster)`,
          titleHi: `${cluster.titleHi} (उप-समूह)`,
          grievanceIds: movedIds,
          frequency: movedIds.length,
          repeatCount: Math.max(1, Math.round(cluster.repeatCount / 2)),
          reviewStatus: 'pending_review',
          correctionHistory: [
            {
              id: `COR-${Date.now()}`,
              timestamp: new Date().toISOString(),
              action: 'split',
              actor,
              reason: `Split from ${cluster.id}: ${reason}`,
            },
          ],
        });
      }

      cluster.reviewStatus = action;
      cluster.correctionHistory.unshift({
        id: `COR-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action,
        actor,
        previousRootCause: prevRootCause,
        updatedRootCause: cluster.rootCause,
        reason,
      });

      storeRepo.appendAudit('demo-officer', `CLUSTER_${action.toUpperCase()}`, cluster.id, 'success', reason);
      storeRepo.save();
      res.json({ cluster, clusters: state.clusters });
    } catch (err) {
      next(err);
    }
  });

  router.get('/repeats', (req, res) => {
    const state = storeRepo.getState();
    const thresholdRaw = Number(req.query.threshold ?? state.governance.similarityThreshold);
    const threshold = Math.min(0.95, Math.max(0.4, Number.isFinite(thresholdRaw) ? thresholdRaw : 0.72));
    const links = detectRepeatLinks(state.grievances, threshold, 140);
    const countsByType = links.reduce<Record<string, number>>((acc, item) => {
      acc[item.classification] = (acc[item.classification] ?? 0) + 1;
      return acc;
    }, {});

    res.json({
      threshold,
      totalLinks: links.length,
      countsByType,
      links,
    });
  });

  router.get('/alerts', (_req, res) => {
    const state = storeRepo.getState();
    res.json({ items: state.alerts });
  });

  router.post('/alerts/:id/action', officerGuard, (req, res, next) => {
    try {
      const parsed = AlertActionSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid alert action.');
      }
      const state = storeRepo.getState();
      const alert = state.alerts.find((a) => a.id === req.params.id);
      if (!alert) throw new ApiError(404, 'Alert not found.');

      alert.status = parsed.data.status;
      if (parsed.data.status === 'intervention_created') {
        const matchingCluster = state.clusters.find(
          (c) => c.serviceCategory === alert.serviceCategory,
        );
        const newIntervention: InterventionRecord = {
          id: `INT-2026-${String(state.interventions.length + 1).padStart(3, '0')}`,
          recommendationId: 'ALERT-TRIGGERED',
          clusterId: matchingCluster?.id ?? 'CLU-001',
          title: `${alert.serviceCategory} Preventive Response — ${alert.district}`,
          responsibleDepartment: alert.department,
          assignedOfficer: 'District Nodal Officer (Demo)',
          districts: [alert.district],
          serviceCategory: alert.serviceCategory,
          priority: alert.severity === 'critical' ? 'Critical' : 'High',
          status: 'Proposed',
          targetCompletionDate: '2026-12-25',
          createdAt: new Date().toISOString(),
          progressPct: 10,
          evidenceAndNotes: [parsed.data.note ?? `Created from emerging alert ${alert.id}.`],
          beforeMetrics: {
            periodLabel: '7-day spike baseline',
            complaintCount: alert.currentWindowCount,
            repeatRatePct: 45.0,
            reopenRatePct: 12.0,
          },
          afterMetrics: {
            periodLabel: 'Pending post-intervention window',
            complaintCount: alert.currentWindowCount,
            repeatRatePct: 45.0,
            reopenRatePct: 12.0,
          },
          outcomeEvaluation: 'Newly proposed from alert; awaiting officer approval and execution.',
          associationDisclaimer: 'Baseline recorded; post-intervention comparison pending.',
          history: [
            {
              id: `H-${Date.now()}`,
              timestamp: new Date().toISOString(),
              fromStatus: null,
              toStatus: 'Proposed',
              actor: 'Officer Review (Demo)',
              note: `Triggered by alert ${alert.id}`,
            },
          ],
        };
        state.interventions.unshift(newIntervention);
      }

      storeRepo.appendAudit('demo-officer', 'ALERT_UPDATED', alert.id, 'success', `Status -> ${alert.status}`);
      storeRepo.save();
      res.json({ alert, alerts: state.alerts });
    } catch (err) {
      next(err);
    }
  });

  router.get('/quality', (_req, res) => {
    const state = storeRepo.getState();
    res.json(evaluateResolutionQuality(state.grievances));
  });

  router.get('/recommendations', (_req, res) => {
    const state = storeRepo.getState();
    if (state.recommendations.length === 0) {
      state.recommendations = buildRecommendationsFromClusters(state.clusters, state.interventions);
    }
    res.json({ items: state.recommendations });
  });

  router.post('/recommendations/:id/action', officerGuard, (req, res, next) => {
    try {
      const parsed = RecommendationActionSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid recommendation action.');
      }
      const state = storeRepo.getState();
      const rec = state.recommendations.find((r) => r.id === req.params.id);
      if (!rec) throw new ApiError(404, 'Recommendation not found.');

      const { action, suggestedAction, assignedOfficer, targetCompletionDate } = parsed.data;
      if (action === 'edit' && suggestedAction) {
        rec.suggestedAction = suggestedAction;
        rec.status = 'edited';
      } else if (action === 'approve') {
        rec.status = 'approved';
      } else if (action === 'reject') {
        rec.status = 'rejected';
      } else if (action === 'convert') {
        rec.status = 'converted';
        const existing = state.interventions.find((i) => i.recommendationId === rec.id);
        if (!existing) {
          const newInt: InterventionRecord = {
            id: `INT-2026-${String(state.interventions.length + 1).padStart(3, '0')}`,
            recommendationId: rec.id,
            clusterId: rec.clusterId,
            title: `${rec.affectedService} Preventive Action — ${rec.affectedDistricts[0] ?? 'MP'}`,
            responsibleDepartment: rec.responsibleDepartment,
            assignedOfficer: assignedOfficer ?? 'Departmental Nodal Officer (Demo)',
            districts: rec.affectedDistricts,
            serviceCategory: rec.affectedService,
            priority: rec.proposedPriority,
            status: 'Approved',
            targetCompletionDate: targetCompletionDate ?? '2026-12-22',
            createdAt: new Date().toISOString(),
            progressPct: 15,
            evidenceAndNotes: [rec.suggestedAction],
            beforeMetrics: {
              periodLabel: '21-day pre-intervention baseline',
              complaintCount: 62,
              repeatRatePct: 44.5,
              reopenRatePct: 14.2,
            },
            afterMetrics: {
              periodLabel: 'Projected / pending monitoring window',
              complaintCount: 62,
              repeatRatePct: 44.5,
              reopenRatePct: 14.2,
            },
            outcomeEvaluation: 'Approved in demo workspace; field execution & monitoring initiated.',
            associationDisclaimer:
              'Baseline snapshot captured; post-intervention comparison requires comparable post-completion window.',
            history: [
              {
                id: `H-${Date.now()}`,
                timestamp: new Date().toISOString(),
                fromStatus: null,
                toStatus: 'Approved',
                actor: 'Officer Review (Demo)',
                note: `Converted from advisory recommendation ${rec.id}.`,
              },
            ],
          };
          state.interventions.unshift(newInt);
          rec.linkedInterventionId = newInt.id;
        }
      }

      storeRepo.appendAudit('demo-officer', `RECOMMENDATION_${action.toUpperCase()}`, rec.id, 'success', rec.suggestedAction.slice(0, 80));
      storeRepo.save();
      res.json({ recommendation: rec, interventions: state.interventions });
    } catch (err) {
      next(err);
    }
  });

  router.get('/interventions', (_req, res) => {
    const state = storeRepo.getState();
    res.json({ items: state.interventions });
  });

  router.post('/interventions', officerGuard, (req, res, next) => {
    try {
      const parsed = InterventionCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid intervention payload.');
      }
      const state = storeRepo.getState();
      const newInt: InterventionRecord = {
        id: `INT-2026-${String(state.interventions.length + 1).padStart(3, '0')}`,
        recommendationId: parsed.data.recommendationId ?? 'MANUAL',
        clusterId: parsed.data.clusterId,
        title: parsed.data.title,
        responsibleDepartment: parsed.data.responsibleDepartment,
        assignedOfficer: parsed.data.assignedOfficer,
        districts: parsed.data.districts,
        serviceCategory: parsed.data.serviceCategory,
        priority: parsed.data.priority,
        status: 'Proposed',
        targetCompletionDate: parsed.data.targetCompletionDate,
        createdAt: new Date().toISOString(),
        progressPct: 10,
        evidenceAndNotes: ['Created via Intervention Tracker.'],
        beforeMetrics: {
          periodLabel: '21-day baseline',
          complaintCount: 54,
          repeatRatePct: 41.2,
          reopenRatePct: 11.4,
        },
        afterMetrics: {
          periodLabel: 'Pending execution',
          complaintCount: 54,
          repeatRatePct: 41.2,
          reopenRatePct: 11.4,
        },
        outcomeEvaluation: 'Baseline captured; awaiting progress updates.',
        associationDisclaimer: 'No causal impact claimed prior to comparable post-intervention monitoring.',
        history: [
          {
            id: `H-${Date.now()}`,
            timestamp: new Date().toISOString(),
            fromStatus: null,
            toStatus: 'Proposed',
            actor: 'Officer (Demo)',
            note: 'Intervention record created.',
          },
        ],
      };
      state.interventions.unshift(newInt);
      storeRepo.appendAudit('demo-officer', 'INTERVENTION_CREATED', newInt.id, 'success', newInt.title);
      storeRepo.save();
      res.status(201).json({ intervention: newInt });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/interventions/:id', officerGuard, (req, res, next) => {
    try {
      const parsed = InterventionUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid intervention update.');
      }
      const state = storeRepo.getState();
      const item = state.interventions.find((i) => i.id === req.params.id);
      if (!item) throw new ApiError(404, 'Intervention not found.');

      const prevStatus = item.status;
      if (parsed.data.status) {
        item.status = parsed.data.status;
        if (item.status === 'Completed' || item.status === 'Closed') {
          item.progressPct = 100;
          item.afterMetrics = {
            periodLabel: '21-day post-intervention synthetic window',
            complaintCount: Math.max(12, Math.round(item.beforeMetrics.complaintCount * 0.68)),
            repeatRatePct: Number(Math.max(12, item.beforeMetrics.repeatRatePct * 0.62).toFixed(1)),
            reopenRatePct: Number(Math.max(3, item.beforeMetrics.reopenRatePct * 0.55).toFixed(1)),
          };
          item.outcomeEvaluation = `Observed ${Math.round(((item.beforeMetrics.complaintCount - item.afterMetrics.complaintCount) / Math.max(1, item.beforeMetrics.complaintCount)) * 100)}% reduction in comparable synthetic complaint count after completion.`;
        }
      }
      if (parsed.data.progressPct !== undefined) {
        item.progressPct = parsed.data.progressPct;
      }
      if (parsed.data.note) {
        item.evidenceAndNotes.unshift(parsed.data.note);
      }

      item.history.unshift({
        id: `H-${Date.now()}`,
        timestamp: new Date().toISOString(),
        fromStatus: prevStatus,
        toStatus: item.status,
        actor: parsed.data.actor ?? 'Departmental Officer (Demo)',
        note: parsed.data.note ?? `Updated status to ${item.status} (${item.progressPct}%).`,
      });

      storeRepo.appendAudit('demo-officer', 'INTERVENTION_UPDATED', item.id, 'success', `Status -> ${item.status}`);
      storeRepo.save();
      res.json({ intervention: item });
    } catch (err) {
      next(err);
    }
  });

  router.post('/assistant/chat', async (req, res, next) => {
    try {
      const parsed = AssistantChatSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid chat query.');
      }
      const state = storeRepo.getState();
      const response = await generateAssistantResponse(
        parsed.data.message,
        parsed.data.language,
        state,
        config,
      );
      res.json(response);
    } catch (err) {
      next(err);
    }
  });

  router.post('/speech/transcribe', async (req, res, next) => {
    try {
      const parsed = SpeechTranscribeSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Consent and valid payload required.');
      }
      if (!parsed.data.audioBase64) {
        res.json({
          transcript: redactPII(parsed.data.fallbackTranscript ?? '').redactedText,
          mode: 'text_fallback',
          detail: 'Processed via editable transcript text fallback with PII redaction.',
        });
        return;
      }
      const result = await transcribeAudioWithGoogle(
        parsed.data.audioBase64,
        parsed.data.languageCode,
        config,
      );
      res.json({
        transcript: redactPII(result.transcript).redactedText,
        mode: result.mode,
        detail: result.detail,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/feedback', (_req, res) => {
    const state = storeRepo.getState();
    res.json({ items: state.feedback });
  });

  router.post('/feedback', officerGuard, (req, res, next) => {
    try {
      const parsed = FeedbackCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid feedback submission.');
      }
      const state = storeRepo.getState();
      const item = {
        id: `FB-${String(state.feedback.length + 1).padStart(3, '0')}`,
        ...parsed.data,
        createdAt: new Date().toISOString(),
      };
      state.feedback.unshift(item);
      storeRepo.appendAudit(
        parsed.data.officerRole,
        'FEEDBACK_RECORDED',
        parsed.data.targetId,
        'success',
        `${parsed.data.decision}: ${parsed.data.reason}`,
      );
      storeRepo.save();
      res.status(201).json({ item });
    } catch (err) {
      next(err);
    }
  });

  router.get('/evaluation', (_req, res) => {
    const state = storeRepo.getState();
    const avgLatency =
      state.aiLatenciesMs.length > 0
        ? Math.round(state.aiLatenciesMs.reduce((a, b) => a + b, 0) / state.aiLatenciesMs.length)
        : null;
    const metrics = computeEvaluationMetrics(
      state.grievances,
      state.clusters,
      state.interventions,
      state.feedback,
      avgLatency,
    );
    res.json(metrics);
  });

  router.get('/integrations/status', (_req, res) => {
    res.json({ services: getGoogleIntegrationsStatus(config) });
  });

  router.get('/governance', (_req, res) => {
    const state = storeRepo.getState();
    res.json({
      settings: state.governance,
      auditLogs: state.auditLogs.slice(0, 50),
    });
  });

  router.patch('/governance', officerGuard, (req, res, next) => {
    try {
      const parsed = GovernanceUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid governance setting.');
      }
      const state = storeRepo.getState();
      state.governance = {
        ...state.governance,
        ...parsed.data,
      };
      storeRepo.appendAudit('demo-officer', 'GOVERNANCE_UPDATED', 'settings', 'success', JSON.stringify(parsed.data));
      storeRepo.save();
      res.json({ settings: state.governance });
    } catch (err) {
      next(err);
    }
  });

  router.get('/audit-logs', (_req, res) => {
    const state = storeRepo.getState();
    res.json({ items: state.auditLogs });
  });

  router.post('/demo/reset', (_req, res) => {
    const reset = storeRepo.resetDemo();
    res.json({
      message: 'Synthetic demonstration dataset and workflow state reset cleanly.',
      grievancesCount: reset.grievances.length,
    });
  });

  return router;
}
