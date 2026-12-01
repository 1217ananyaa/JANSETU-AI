import { Router } from 'express';
import {
  buildRecommendationsFromClusters,
  detectRepeatLinks,
  evaluateResolutionQuality,
} from '../../shared/intelligence.js';
import { redactPII } from '../../shared/redaction.js';
import type { InterventionRecord } from '../../shared/types.js';
import type { ServerConfig } from '../config/env.js';
import { ApiError, requireOfficerAuth } from '../middleware/security.js';
import { storeRepo } from '../repositories/store.js';
import {
  analyzeGrievanceWithAI,
  generateAssistantResponse,
  transcribeAudioWithGoogle,
} from '../services/googleServices.js';
import {
  AlertActionSchema,
  AnalyzeInputSchema,
  AssistantChatSchema,
  ClusterActionSchema,
  InterventionCreateSchema,
  InterventionUpdateSchema,
  RecommendationActionSchema,
  SpeechTranscribeSchema,
} from '../validators/schemas.js';

/**
 * Registers AI analysis, root-cause clustering, repeat detection, early-warning alerts,
 * resolution quality monitoring, preventive actions, interventions, assistant, and speech routes.
 */
export function createIntelligenceRouter(config: ServerConfig): Router {
  const router = Router();
  const officerGuard = requireOfficerAuth(config);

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
    res.json({ items: storeRepo.getState().clusters });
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

      const { action, updatedRootCause, mergeTargetClusterId, splitLabel, reason, actor } =
        parsed.data;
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

      storeRepo.appendAudit(
        'demo-officer',
        `CLUSTER_${action.toUpperCase()}`,
        cluster.id,
        'success',
        reason,
      );
      storeRepo.save();
      res.json({ cluster, clusters: state.clusters });
    } catch (err) {
      next(err);
    }
  });

  router.get('/repeats', (req, res) => {
    const state = storeRepo.getState();
    const thresholdRaw = Number(req.query.threshold ?? state.governance.similarityThreshold);
    const threshold = Math.min(
      0.95,
      Math.max(0.4, Number.isFinite(thresholdRaw) ? thresholdRaw : 0.72),
    );
    const links = detectRepeatLinks(state.grievances, threshold, 140);
    const countsByType = links.reduce<Record<string, number>>((acc, item) => {
      acc[item.classification] = (acc[item.classification] ?? 0) + 1;
      return acc;
    }, {});

    res.json({ threshold, totalLinks: links.length, countsByType, links });
  });

  router.get('/alerts', (_req, res) => {
    res.json({ items: storeRepo.getState().alerts });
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

      storeRepo.appendAudit(
        'demo-officer',
        'ALERT_UPDATED',
        alert.id,
        'success',
        `Status -> ${alert.status}`,
      );
      storeRepo.save();
      res.json({ alert, alerts: state.alerts });
    } catch (err) {
      next(err);
    }
  });

  router.get('/quality', (_req, res) => {
    res.json(evaluateResolutionQuality(storeRepo.getState().grievances));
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

      storeRepo.appendAudit(
        'demo-officer',
        `RECOMMENDATION_${action.toUpperCase()}`,
        rec.id,
        'success',
        rec.suggestedAction.slice(0, 80),
      );
      storeRepo.save();
      res.json({ recommendation: rec, interventions: state.interventions });
    } catch (err) {
      next(err);
    }
  });

  router.get('/interventions', (_req, res) => {
    res.json({ items: storeRepo.getState().interventions });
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
        associationDisclaimer:
          'No causal impact claimed prior to comparable post-intervention monitoring.',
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
      if (parsed.data.progressPct !== undefined) item.progressPct = parsed.data.progressPct;
      if (parsed.data.note) item.evidenceAndNotes.unshift(parsed.data.note);

      item.history.unshift({
        id: `H-${Date.now()}`,
        timestamp: new Date().toISOString(),
        fromStatus: prevStatus,
        toStatus: item.status,
        actor: parsed.data.actor ?? 'Departmental Officer (Demo)',
        note: parsed.data.note ?? `Updated status to ${item.status} (${item.progressPct}%).`,
      });

      storeRepo.appendAudit(
        'demo-officer',
        'INTERVENTION_UPDATED',
        item.id,
        'success',
        `Status -> ${item.status}`,
      );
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
      const response = await generateAssistantResponse(
        parsed.data.message,
        parsed.data.language,
        storeRepo.getState(),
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
        throw new ApiError(
          400,
          parsed.error.issues[0]?.message ?? 'Consent and valid payload required.',
        );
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

  return router;
}
