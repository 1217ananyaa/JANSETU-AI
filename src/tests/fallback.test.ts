import { describe, expect, it } from 'vitest';
import { localDemoApi } from '@/services/localDemoFallback';

describe('Client-Side Demo Fallback Engine', () => {
  it('computes dashboard, filtered explorer records, and repeats cleanly', () => {
    localDemoApi.resetDemo();
    const dash = localDemoApi.getDashboard({ district: 'Indore' });
    expect(dash.kpis.totalGrievances).toBeGreaterThan(0);

    const list = localDemoApi.getGrievances({ district: 'Indore' }, 1, 10, 'submittedAt', 'desc');
    expect(list.items.length).toBeGreaterThan(0);
    expect(list.items.every((item) => item.district === 'Indore')).toBe(true);

    const repeats = localDemoApi.getRepeats(0.7);
    expect(repeats.totalLinks).toBeGreaterThan(0);
  });

  it('creates citizen grievance with PII redaction and supports evaluation/governance', () => {
    const created = localDemoApi.createGrievance({
      description: 'Kolar Ward water pressure low for 4 days. Phone 9876543210.',
      district: 'Bhopal',
      zone: 'Kolar Ward Cluster',
      isRepeat: true,
    });
    expect(created.redactionCount).toBeGreaterThanOrEqual(1);
    expect(created.record.redactedDescription).not.toContain('9876543210');

    const evalRes = localDemoApi.getEvaluation();
    expect(evalRes.sampleSize).toBe(200);
    expect(evalRes.classificationF1).toBeGreaterThan(60);

    const gov = localDemoApi.updateGovernance({ retentionDays: 730 });
    expect(gov.settings.retentionDays).toBe(730);
  });
});
