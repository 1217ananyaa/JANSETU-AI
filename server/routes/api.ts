import { Router } from 'express';
import type { ServerConfig } from '../config/env.js';
import { createGovernanceRouter } from './governanceRoutes.js';
import { createGrievanceRouter } from './grievanceRoutes.js';
import { createIntelligenceRouter } from './intelligenceRoutes.js';

/**
 * Composes modular grievance, intelligence, and governance REST sub-routers under `/api`.
 */
export function createApiRouter(config: ServerConfig): Router {
  const router = Router();
  router.use(createGovernanceRouter(config));
  router.use(createGrievanceRouter(config));
  router.use(createIntelligenceRouter(config));
  return router;
}
