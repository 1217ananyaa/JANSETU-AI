import { MP_DISTRICTS } from './constants.js';
import { parseCsv } from './csv.js';
import { classifyGrievanceHeuristic, detectGrievanceLanguage } from './intelligence.js';
import { redactPII, sanitizeUntrustedText } from './redaction.js';
import type { GrievancePriority, GrievanceRecord } from './types.js';

export interface CreateGrievanceInput {
  description: string;
  district: string;
  zone?: string;
  department?: string;
  serviceCategory?: string;
  subcategory?: string;
  priority?: GrievancePriority;
  isRepeat?: boolean;
}

/**
 * Creates a sanitized, PII-redacted synthetic grievance record shared identically
 * between the Express API and the client-side demo fallback.
 */
export function buildCreatedGrievanceRecord(
  input: CreateGrievanceInput,
  sequenceNumber: number,
): { record: GrievanceRecord; redactionCount: number } {
  const { sanitized } = sanitizeUntrustedText(input.description);
  const redaction = redactPII(sanitized);
  const cls = classifyGrievanceHeuristic(redaction.redactedText);
  const districtMeta = MP_DISTRICTS.find((d) => d.name === input.district);
  const id = `MP-181-${String(sequenceNumber).padStart(5, '0')}`;

  const record: GrievanceRecord = {
    id,
    description: redaction.redactedText,
    redactedDescription: redaction.redactedText,
    language: detectGrievanceLanguage(redaction.redactedText),
    department: input.department ?? cls.department,
    serviceCategory: input.serviceCategory ?? cls.serviceCategory,
    subcategory: input.subcategory ?? cls.subcategory,
    district: input.district,
    zone: input.zone ?? districtMeta?.zones[0] ?? 'Central Zone',
    submittedAt: new Date().toISOString(),
    resolvedAt: null,
    slaDays: cls.slaDays,
    status: 'Open',
    priority: input.priority ?? cls.urgencyLevel,
    reopenCount: 0,
    isReopened: false,
    isRepeat: Boolean(input.isRepeat),
    repeatType: input.isRepeat ? 'shared_service_failure' : 'none',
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

  return { record, redactionCount: redaction.redactionCount };
}

export interface ImportParseResult {
  imported: GrievanceRecord[];
  errors: Array<{ row: number; reason: string }>;
  fatalError?: string;
}

/**
 * Parses and validates CSV or JSON grievance dataset batches with strict row-level
 * error reporting, HTML sanitization, and PII redaction.
 */
export function parseAndValidateImportDataset(
  format: 'csv' | 'json',
  content: string,
  startingSequence: number,
): ImportParseResult {
  const errors: Array<{ row: number; reason: string }> = [];
  const imported: GrievanceRecord[] = [];
  const knownDistricts = new Set(MP_DISTRICTS.map((d) => d.name.toLowerCase()));

  let rawRows: Array<Record<string, string>> = [];
  if (format === 'json') {
    let jsonParsed: unknown;
    try {
      jsonParsed = JSON.parse(content);
    } catch {
      return { imported: [], errors: [], fatalError: 'Malformed JSON payload.' };
    }
    if (!Array.isArray(jsonParsed)) {
      return {
        imported: [],
        errors: [],
        fatalError: 'JSON import must be an array of grievance objects.',
      };
    }
    rawRows = jsonParsed.map((item) => {
      const obj = (typeof item === 'object' && item !== null ? item : {}) as Record<
        string,
        unknown
      >;
      const normalized: Record<string, string> = {};
      for (const [k, v] of Object.entries(obj)) {
        normalized[k] = v === null || v === undefined ? '' : String(v);
      }
      return normalized;
    });
  } else {
    const matrix = parseCsv(content);
    if (matrix.length < 2) {
      return {
        imported: [],
        errors: [],
        fatalError: 'CSV must include a header row and at least one data row.',
      };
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
        : `IMP-181-${String(startingSequence + imported.length + 1).padStart(5, '0')}`;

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
      submittedAt:
        row.submittedAt && !Number.isNaN(Date.parse(row.submittedAt))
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
        row.priority === 'Critical' || row.priority === 'High' || row.priority === 'Low'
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

  return { imported, errors };
}
