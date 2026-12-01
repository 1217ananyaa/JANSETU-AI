import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getInitialDatasetBundle } from '../../shared/dataset.js';
import {
  buildRecommendationsFromClusters,
  detectEmergingAlerts,
} from '../../shared/intelligence.js';
import type {
  AuditLogEntry,
  EmergingAlert,
  GovernanceSettings,
  GrievanceRecord,
  InterventionRecord,
  OfficerFeedbackItem,
  PreventiveRecommendation,
  RootCauseCluster,
} from '../../shared/types.js';

export interface PersistentStoreState {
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

const RUNTIME_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'jansetu-ai')
  : path.resolve(process.cwd(), 'server', 'data');
const RUNTIME_FILE = path.join(RUNTIME_DIR, 'runtime-store.json');

function createInitialState(): PersistentStoreState {
  const bundle = getInitialDatasetBundle();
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
      dataProvenanceLabel: 'Synthetic CM Helpline 181 Demonstration Dataset (Seed 1812026)',
    },
    auditLogs: [
      {
        id: 'AUD-001',
        timestamp: new Date().toISOString(),
        actor: 'system',
        action: 'DATASET_INITIALIZED',
        resource: 'synthetic-dataset',
        outcome: 'success',
        detail: `Loaded ${grievances.length} seeded synthetic records (2,800 operational, 200 held-out evaluation).`,
      },
    ],
    aiLatenciesMs: [],
  };
}

class StoreRepository {
  private state: PersistentStoreState;
  private persistEnabled: boolean;

  constructor(persistEnabled = true) {
    this.persistEnabled = persistEnabled;
    this.state = this.load();
  }

  private load(): PersistentStoreState {
    if (this.persistEnabled && fs.existsSync(RUNTIME_FILE)) {
      try {
        const raw = fs.readFileSync(RUNTIME_FILE, 'utf8');
        const parsed = JSON.parse(raw) as PersistentStoreState;
        if (Array.isArray(parsed.grievances) && parsed.grievances.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback to fresh seeded dataset if runtime file is corrupted
      }
    }
    return createInitialState();
  }

  public save(): void {
    if (!this.persistEnabled) return;
    try {
      fs.mkdirSync(RUNTIME_DIR, { recursive: true });
      fs.writeFileSync(RUNTIME_FILE, JSON.stringify(this.state), 'utf8');
    } catch (err) {
      console.error('Failed to persist runtime store:', err);
    }
  }

  public getState(): PersistentStoreState {
    return this.state;
  }

  public resetDemo(): PersistentStoreState {
    this.state = createInitialState();
    this.appendAudit('demo-user', 'DEMO_RESET', 'runtime-store', 'success', 'Reset synthetic demo dataset to baseline.');
    this.save();
    return this.state;
  }

  public appendAudit(
    actor: string,
    action: string,
    resource: string,
    outcome: AuditLogEntry['outcome'],
    detail: string,
  ): void {
    this.state.auditLogs.unshift({
      id: `AUD-${String(this.state.auditLogs.length + 1).padStart(4, '0')}`,
      timestamp: new Date().toISOString(),
      actor,
      action,
      resource,
      outcome,
      detail,
    });
    if (this.state.auditLogs.length > 300) {
      this.state.auditLogs.length = 300;
    }
  }
}

export const storeRepo = new StoreRepository(process.env.NODE_ENV !== 'test');
