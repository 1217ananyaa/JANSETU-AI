import { Router } from 'express';
import { toCsv } from '../../shared/csv.js';
import {
  buildCreatedGrievanceRecord,
  parseAndValidateImportDataset,
} from '../../shared/grievanceOps.js';
import {
  computeDashboardSummary,
  detectEmergingAlerts,
  filterGrievances,
} from '../../shared/intelligence.js';
import type { GlobalFilters } from '../../shared/types.js';
import type { ServerConfig } from '../config/env.js';
import { ApiError, requireOfficerAuth } from '../middleware/security.js';
import { storeRepo } from '../repositories/store.js';
import { CreateGrievanceSchema, ImportDatasetSchema } from '../validators/schemas.js';

export function parseFiltersFromQuery(query: Record<string, unknown>): GlobalFilters {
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

/**
 * Registers dashboard aggregation, grievance exploration, validated import,
 * manual demo submission, and de-identified export routes.
 */
export function createGrievanceRouter(config: ServerConfig): Router {
  const router = Router();
  const officerGuard = requireOfficerAuth(config);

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
      if (sortBy === 'status') return a.status.localeCompare(b.status) * sortDir;
      if (sortBy === 'district') return a.district.localeCompare(b.district) * sortDir;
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
      const { record, redactionCount } = buildCreatedGrievanceRecord(
        parsed.data,
        state.grievances.length + 1,
      );

      state.grievances.unshift(record);
      storeRepo.appendAudit(
        'demo-officer',
        'GRIEVANCE_CREATED',
        record.id,
        'success',
        `Added demo record (${redactionCount} PII items redacted).`,
      );
      storeRepo.save();

      res.status(201).json({ record, redactionCount });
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
      const result = parseAndValidateImportDataset(
        parsed.data.format,
        parsed.data.content,
        state.grievances.length,
      );
      if (result.fatalError) {
        throw new ApiError(400, result.fatalError);
      }

      if (result.imported.length > 0) {
        if (parsed.data.replaceExisting) {
          const evalOnly = state.grievances.filter((g) => g.datasetSplit === 'evaluation');
          state.grievances = [...result.imported, ...evalOnly];
        } else {
          state.grievances = [...result.imported, ...state.grievances];
        }
        state.alerts = detectEmergingAlerts(state.grievances);
        storeRepo.appendAudit(
          'demo-officer',
          'DATASET_IMPORTED',
          'grievances',
          'success',
          `Imported ${result.imported.length} rows (${result.errors.length} invalid rows skipped).`,
        );
        storeRepo.save();
      }

      res.status(result.imported.length > 0 ? 200 : 400).json({
        importedCount: result.imported.length,
        errorCount: result.errors.length,
        errors: result.errors.slice(0, 25),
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
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="jansetu-deidentified-grievances.json"',
      );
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
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="jansetu-deidentified-grievances.csv"',
    );
    res.send(csv);
  });

  return router;
}
