import { Router } from 'express';
import { computeEvaluationMetrics } from '../../shared/intelligence.js';
import type { ServerConfig } from '../config/env.js';
import { ApiError, requireOfficerAuth } from '../middleware/security.js';
import { storeRepo } from '../repositories/store.js';
import { getGoogleIntegrationsStatus } from '../services/googleServices.js';
import { FeedbackCreateSchema, GovernanceUpdateSchema } from '../validators/schemas.js';

/**
 * Registers health, officer feedback, held-out model evaluation, Google integrations status,
 * governance policies, audit logs, and synthetic demo reset routes.
 */
export function createGovernanceRouter(config: ServerConfig): Router {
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

  router.get('/feedback', (_req, res) => {
    res.json({ items: storeRepo.getState().feedback });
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
    res.json(
      computeEvaluationMetrics(
        state.grievances,
        state.clusters,
        state.interventions,
        state.feedback,
        avgLatency,
      ),
    );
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
      state.governance = { ...state.governance, ...parsed.data };
      storeRepo.appendAudit(
        'demo-officer',
        'GOVERNANCE_UPDATED',
        'settings',
        'success',
        JSON.stringify(parsed.data),
      );
      storeRepo.save();
      res.json({ settings: state.governance });
    } catch (err) {
      next(err);
    }
  });

  router.get('/audit-logs', (_req, res) => {
    res.json({ items: storeRepo.getState().auditLogs });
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
