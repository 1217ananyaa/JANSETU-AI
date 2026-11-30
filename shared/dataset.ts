import { MP_DISTRICTS, SERVICE_TAXONOMY } from './constants.js';
import { redactPII } from './redaction.js';
import type {
  GrievanceLanguage,
  GrievancePriority,
  GrievanceRecord,
  GrievanceStatus,
  InterventionRecord,
  OfficerFeedbackItem,
  QualityFlag,
  RepeatType,
  RootCauseCluster,
} from './types.js';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ScenarioTemplate {
  clusterId: string;
  title: string;
  titleHi: string;
  rootCause: string;
  rootCauseHi: string;
  category: string;
  subcategory: string;
  districts: string[];
  suggestedIntervention: string;
  emergingTrend: 'spiking' | 'rising' | 'stable' | 'declining';
  growthRatePct: number;
  narratives: Array<{ lang: GrievanceLanguage; text: string }>;
}

const SCENARIO_TEMPLATES: ScenarioTemplate[] = [
  {
    clusterId: 'CLU-001',
    title: 'Kolar & Urban Zone Low-Pressure Water Supply',
    titleHi: 'कोलार एवं नगरीय क्षेत्रों में कम दबाव पेयजल आपूर्ति',
    rootCause:
      'Repeated distribution valve scheduling mismatch and mainline joint pressure loss during peak morning hours.',
    rootCauseHi: 'सुबह के पीक समय में वाल्व शेड्यूलिंग असंतुलन और मुख्य पाइपलाइन में दबाव की कमी।',
    category: 'Water supply',
    subcategory: 'Low pressure / dry pipeline',
    districts: ['Bhopal', 'Dewas', 'Indore'],
    suggestedIntervention:
      'Conduct targeted pressure audit across booster zones, recalibrate morning valve schedules, and verify line integrity before ticket closure.',
    emergingTrend: 'spiking',
    growthRatePct: 112,
    narratives: [
      {
        lang: 'hi',
        text: 'कोलार क्षेत्र में पिछले 5 दिनों से सुबह नल में पानी बहुत कम दबाव से आ रहा है, पहले भी दो बार शिकायत बंद कर दी गई पर समस्या बनी हुई है।',
      },
      {
        lang: 'hinglish',
        text: 'Ward zone mein 4 din se paani ki pipeline dry hai, morning supply bilkul nahi aa rahi hai, complaint close kar di gayi.',
      },
      {
        lang: 'en',
        text: 'Repeated low water pressure in morning distribution slot for 5 consecutive days; previous ticket closed without field pressure check.',
      },
    ],
  },
  {
    clusterId: 'CLU-002',
    title: '11kV Feeder Tripping & Transformer Overload',
    titleHi: '11kV फीडर ट्रिपिंग एवं ट्रांसफार्मर ओवरलोड',
    rootCause:
      'Unbalanced phase loading on urban 11kV distribution feeders causing repeated tripping and transformer fuse failures.',
    rootCauseHi: 'शहरी 11kV फीडरों पर असंतुलित लोड के कारण बार-बार ट्रिपिंग और ट्रांसफार्मर फॉल्ट।',
    category: 'Electricity',
    subcategory: 'Unscheduled feeder tripping',
    districts: ['Indore', 'Ujjain', 'Gwalior'],
    suggestedIntervention:
      'Execute phase load balancing, thermographic inspection of overloaded distribution transformers, and 72-hour post-fix monitoring.',
    emergingTrend: 'spiking',
    growthRatePct: 86,
    narratives: [
      {
        lang: 'hi',
        text: 'विजय नगर फीडर पर रात में बार-बार बिजली कटौती और वोल्टेज उतार-चढ़ाव हो रहा है, ट्रांसफार्मर से चिंगारी निकलती है।',
      },
      {
        lang: 'hinglish',
        text: 'Subah aur raat ko feeder baar-baar trip ho raha hai, bijli supply 6 ghante se band hai aur voltage low hai.',
      },
      {
        lang: 'en',
        text: 'Recurring unscheduled 11kV feeder tripping every evening with severe voltage fluctuation; repair closed prematurely.',
      },
    ],
  },
  {
    clusterId: 'CLU-003',
    title: 'Fair Price Shop e-KYC & PoS Biometric Failures',
    titleHi: 'उचित मूल्य दुकान ई-केवाईसी एवं पीओएस बायोमेट्रिक विफलता',
    rootCause:
      'Intermittent PoS connectivity and fingerprint authentication failures at rural fair-price shops preventing monthly grain distribution.',
    rootCauseHi: 'ग्रामीण उचित मूल्य दुकानों पर पीओएस नेटवर्क और बायोमेट्रिक सत्यापन की बार-बार विफलता।',
    category: 'Public distribution system',
    subcategory: 'Ration card e-KYC / biometric failure',
    districts: ['Rewa', 'Satna', 'Sagar'],
    suggestedIntervention:
      'Deploy offline OTP/iris fallback authentication protocol at high-failure fair-price shops and reconcile pending beneficiary allocations.',
    emergingTrend: 'rising',
    growthRatePct: 68,
    narratives: [
      {
        lang: 'hi',
        text: 'उचित मूल्य दुकान पर मशीन में अंगूठा सत्यापन नहीं हो रहा है, पिछले दो माह से राशन नहीं मिला है।',
      },
      {
        lang: 'hinglish',
        text: 'Ration shop par PoS machine biometric fail ho raha hai, e-KYC pending dikha kar anaj nahi diya ja raha.',
      },
      {
        lang: 'en',
        text: 'Fair price shop PoS device failing biometric verification repeatedly during peak distribution week.',
      },
    ],
  },
  {
    clusterId: 'CLU-004',
    title: 'Waterlogged Culverts & Recurring Carriageway Potholes',
    titleHi: 'जलभराव वाली पुलिया एवं सड़क पर बार-बार गड्ढे',
    rootCause:
      'Blocked roadside stormwater culverts causing standing water that degrades asphalt patch repairs within weeks.',
    rootCauseHi: 'सड़क किनारे बंद नालियों के कारण जलभराव से सड़क मरम्मत कुछ ही सप्ताह में क्षतिग्रस्त हो रही है।',
    category: 'Roads and infrastructure',
    subcategory: 'Waterlogged culvert / drain collapse',
    districts: ['Jabalpur', 'Bhopal', 'Katni'],
    suggestedIntervention:
      'Clear adjacent stormwater culverts prior to resurfacing and enforce defect-liability inspection before contractor sign-off.',
    emergingTrend: 'rising',
    growthRatePct: 54,
    narratives: [
      {
        lang: 'hi',
        text: 'मुख्य मार्ग पर पुलिया जाम होने से पानी भर गया है और सड़क के गड्ढे फिर से खुल गए हैं।',
      },
      {
        lang: 'en',
        text: 'Road surface damaged again within 3 weeks of patching due to blocked side drain and standing water.',
      },
      {
        lang: 'mixed',
        text: 'Main road par culvert blocked hai aur potholes bahut deep ho gaye hain, दुर्घटना का खतरा है।',
      },
    ],
  },
  {
    clusterId: 'CLU-005',
    title: 'Choked Open Drains & Missed Waste Collection Routes',
    titleHi: 'चोक खुली नालियाँ एवं छूटे हुए कचरा संग्रहण मार्ग',
    rootCause:
      'Irregular secondary drain desilting and unverified vehicle GPS route skips in outer residential wards.',
    rootCauseHi: 'बाहरी वार्डों में नालियों की अनियमित सफाई और कचरा वाहन मार्गों का छूटना।',
    category: 'Sanitation',
    subcategory: 'Overflowing open drain',
    districts: ['Jabalpur', 'Gwalior', 'Indore'],
    suggestedIntervention:
      'Audit sanitation vehicle GPS route adherence weekly and schedule mechanized desilting of choked secondary drains.',
    emergingTrend: 'spiking',
    growthRatePct: 79,
    narratives: [
      {
        lang: 'hi',
        text: 'वार्ड में चार दिन से कचरा गाड़ी नहीं आई है और मुख्य नाली ओवरफ्लो होकर सड़क पर बह रही है।',
      },
      {
        lang: 'hinglish',
        text: 'Zone mein kachra gaadi 5 din se miss ho rahi hai aur open drain block hone se badbu fail rahi hai.',
      },
      {
        lang: 'en',
        text: 'Door-to-door garbage collection skipped for fourth day and storm drain overflowing near market lane.',
      },
    ],
  },
  {
    clusterId: 'CLU-006',
    title: 'PHC Essential Medicine Stock-Out & Diagnostic Delay',
    titleHi: 'प्राथमिक स्वास्थ्य केंद्र पर आवश्यक दवा कमी एवं जांच विलंब',
    rootCause:
      'Buffer-stock reorder threshold delays at block-level drug stores leading to recurring stock-outs at PHCs.',
    rootCauseHi: 'ब्लॉक स्तर पर बफर स्टॉक पुनःपूर्ति में विलंब से प्राथमिक स्वास्थ्य केंद्रों पर दवाओं की कमी।',
    category: 'Healthcare',
    subcategory: 'Medicine stock-out at PHC/CHC',
    districts: ['Sagar', 'Satna', 'Katni'],
    suggestedIntervention:
      'Automate minimum buffer-stock alerts at block drug warehouses and monitor weekly essential medicine availability.',
    emergingTrend: 'stable',
    growthRatePct: 24,
    narratives: [
      {
        lang: 'hi',
        text: 'प्राथमिक स्वास्थ्य केंद्र में बुखार और बीपी की आवश्यक दवाएं उपलब्ध नहीं हैं तथा जांच रिपोर्ट तीन दिन से लंबित है।',
      },
      {
        lang: 'en',
        text: 'Essential hypertension and antibiotic medicines out of stock at local PHC for second consecutive week.',
      },
    ],
  },
  {
    clusterId: 'CLU-007',
    title: 'Tehsil Namantaran & Khasra Correction Pendency',
    titleHi: 'तहसील नामांतरण एवं खसरा सुधार लंबित मामले',
    rootCause:
      'Incomplete document checklists and verification handoff delays between Patwari halka and Tehsil digital queue.',
    rootCauseHi: 'पटवारी हल्का और तहसील डिजिटल पोर्टल के बीच सत्यापन एवं दस्तावेज सूची में विलंब।',
    category: 'Revenue services',
    subcategory: 'Namantaran (mutation) pendency',
    districts: ['Rewa', 'Sagar', 'Gwalior'],
    suggestedIntervention:
      'Standardize pre-submission document verification checklist and review >15-day Tehsil mutation queues weekly.',
    emergingTrend: 'stable',
    growthRatePct: 18,
    narratives: [
      {
        lang: 'hi',
        text: 'अविवादित नामांतरण आवेदन 40 दिनों से तहसील पोर्टल पर लंबित है और खसरा अभिलेख में सुधार नहीं हुआ है।',
      },
      {
        lang: 'en',
        text: 'Uncontested land mutation and Khasra record correction pending beyond SLA in Tehsil revenue office.',
      },
    ],
  },
  {
    clusterId: 'CLU-008',
    title: 'Pension DBT & Samagra-Aadhaar Seeding Failures',
    titleHi: 'पेंशन डीबीटी एवं समग्र-आधार सीडिंग विफलता',
    rootCause:
      'NPCI bank account mapping mismatches and unnotified Samagra e-KYC holds interrupting monthly social security pensions.',
    rootCauseHi: 'एनपीसीआई बैंक खाता मैपिंग त्रुटि एवं समग्र ई-केवाईसी के कारण मासिक पेंशन भुगतान में रुकावट।',
    category: 'Social welfare',
    subcategory: 'Old-age / widow pension DBT failure',
    districts: ['Ujjain', 'Rewa', 'Dewas'],
    suggestedIntervention:
      'Organize ward-level Samagra-NPCI verification camps and prohibit ticket closure until DBT credit status is verified.',
    emergingTrend: 'rising',
    growthRatePct: 49,
    narratives: [
      {
        lang: 'hi',
        text: 'वृद्धावस्था पेंशन पिछले तीन माह से खाते में नहीं आई है, समग्र पोर्टल पर सत्यापन लंबित बता रहा है।',
      },
      {
        lang: 'hinglish',
        text: 'Widow pension DBT fail ho raha hai Samagra ID mismatch ki wajah se, complaint dobara kholi gayi hai.',
      },
    ],
  },
  {
    clusterId: 'CLU-009',
    title: 'Scholarship Disbursement & Bank Verification Lag',
    titleHi: 'छात्रवृत्ति वितरण एवं बैंक सत्यापन विलंब',
    rootCause:
      'Batch-level IFSC/account validation mismatches delaying post-sanction scholarship disbursement.',
    rootCauseHi: 'संस्था एवं बैंक खाता सत्यापन में त्रुटि से स्वीकृत छात्रवृत्ति भुगतान में देरी।',
    category: 'Education',
    subcategory: 'Scholarship disbursement delay',
    districts: ['Bhopal', 'Gwalior', 'Satna'],
    suggestedIntervention:
      'Run automated pre-disbursement bank validation reports at district education office prior to sanction cycles.',
    emergingTrend: 'declining',
    growthRatePct: -14,
    narratives: [
      {
        lang: 'hi',
        text: 'छात्रवृत्ति स्वीकृत होने के बाद भी दो माह से बैंक खाते में राशि प्राप्त नहीं हुई है।',
      },
      {
        lang: 'en',
        text: 'Approved school scholarship disbursement delayed for 6 weeks due to pending district verification batch.',
      },
    ],
  },
  {
    clusterId: 'CLU-010',
    title: 'Municipal Property Tax & Certificate Sync Backlog',
    titleHi: 'नगर निगम संपत्ति कर एवं प्रमाण-पत्र सिंक विलंब',
    rootCause:
      'Discrepancy between legacy municipal tax registers and online citizen portal billing records.',
    rootCauseHi: 'पुराने नगर निगम कर रजिस्टर और ऑनलाइन नागरिक पोर्टल के बीच डेटा विसंगति।',
    category: 'Municipal services',
    subcategory: 'Property tax assessment error',
    districts: ['Indore', 'Bhopal', 'Ujjain'],
    suggestedIntervention:
      'Reconcile zonal property assessment databases and introduce draft verification before certificate/bill finalization.',
    emergingTrend: 'stable',
    growthRatePct: 12,
    narratives: [
      {
        lang: 'en',
        text: 'Property tax assessment shows duplicate arrears despite prior receipt upload; certificate portal shows pending.',
      },
      {
        lang: 'hi',
        text: 'जन्म प्रमाण पत्र और संपत्ति कर सुधार आवेदन 20 दिनों से नगर निगम जोन कार्यालय में लंबित है।',
      },
    ],
  },
];

export interface SyntheticDatasetBundle {
  grievances: GrievanceRecord[];
  clusters: RootCauseCluster[];
  interventions: InterventionRecord[];
  feedback: OfficerFeedbackItem[];
}

let cachedBundle: SyntheticDatasetBundle | null = null;

export function generateSyntheticDataset(seed = 1812026): SyntheticDatasetBundle {
  const rng = createSeededRng(seed);
  const baseRef = new Date('2026-11-30T18:00:00.000Z').getTime();
  const msPerDay = 1000 * 60 * 60 * 24;

  const grievances: GrievanceRecord[] = [];
  const clusterIdsByTemplate = new Map<string, string[]>();
  for (const tpl of SCENARIO_TEMPLATES) {
    clusterIdsByTemplate.set(tpl.clusterId, []);
  }

  // Generate 2,800 operational + 200 held-out evaluation records = 3,000 total
  const TOTAL_RECORDS = 3000;

  for (let i = 1; i <= TOTAL_RECORDS; i += 1) {
    const isEval = i > 2800;
    const datasetSplit: GrievanceRecord['datasetSplit'] = isEval ? 'evaluation' : 'operational';

    // Weight templates so spikes and hotspots emerge naturally
    const tplIdx = Math.floor(rng() * SCENARIO_TEMPLATES.length);
    const tpl = SCENARIO_TEMPLATES[tplIdx]!;
    const tax = SERVICE_TAXONOMY.find((t) => t.category === tpl.category)!;

    // Force spike concentration in last 7 days for CLU-001 (Bhopal), CLU-002 (Indore), CLU-005 (Jabalpur)
    let daysAgo = Math.floor(rng() * 88);
    let districtName = tpl.districts[Math.floor(rng() * tpl.districts.length)]!;
    if (!isEval && (tpl.clusterId === 'CLU-001' || tpl.clusterId === 'CLU-002' || tpl.clusterId === 'CLU-005')) {
      if (rng() < 0.34) {
        daysAgo = Math.floor(rng() * 7);
        districtName = tpl.districts[0]!;
      }
    } else if (rng() < 0.18) {
      districtName = MP_DISTRICTS[Math.floor(rng() * MP_DISTRICTS.length)]!.name;
    }

    const districtMeta = MP_DISTRICTS.find((d) => d.name === districtName) ?? MP_DISTRICTS[0]!;
    const zone = districtMeta.zones[Math.floor(rng() * districtMeta.zones.length)]!;

    const submittedMs = baseRef - daysAgo * msPerDay - Math.floor(rng() * 3600 * 1000 * 12);
    const submittedAt = new Date(submittedMs).toISOString();

    const narrativeObj = tpl.narratives[Math.floor(rng() * tpl.narratives.length)]!;
    // Deliberately include synthetic PII samples in ~6% of records so PII redaction gate demonstrably strips them
    const rawWithOptionalPii =
      i % 17 === 0
        ? `${narrativeObj.text} Contact: 9876543210, Name: Demo Citizen, Aadhaar: 4123 5678 9012.`
        : narrativeObj.text;

    const redaction = redactPII(rawWithOptionalPii);

    // Determine repeat/reopen patterns
    const repeatRoll = rng();
    let isRepeat = false;
    let repeatType: RepeatType = 'none';
    let isReopened = false;
    let reopenCount = 0;

    if (repeatRoll < 0.08) {
      isRepeat = true;
      repeatType = 'exact_duplicate';
    } else if (repeatRoll < 0.18) {
      isRepeat = true;
      repeatType = 'near_duplicate';
    } else if (repeatRoll < 0.27) {
      isRepeat = true;
      isReopened = true;
      reopenCount = rng() < 0.35 ? 2 : 1;
      repeatType = 'reopened';
    } else if (repeatRoll < 0.39) {
      isRepeat = true;
      repeatType = 'shared_service_failure';
    } else if (repeatRoll < 0.45) {
      isRepeat = true;
      repeatType = 'chronic_infrastructure';
    }

    // Status & resolution timing
    let status: GrievanceStatus = 'Open';
    let resolvedAt: string | null = null;
    let qualityFlag: QualityFlag = 'pending';
    let resolutionQualityScore: number | null = null;
    let citizenFeedbackRating: number | null = null;
    let correctiveActionEvidence: string | null = null;

    if (isReopened) {
      status = daysAgo < 10 ? 'Reopened' : rng() < 0.55 ? 'Reopened' : 'Closed';
      if (status === 'Closed') {
        resolvedAt = new Date(submittedMs + (tax.slaDays + 2) * msPerDay).toISOString();
      }
      qualityFlag = 'premature_closure';
      resolutionQualityScore = Math.round(28 + rng() * 24);
      citizenFeedbackRating = Math.random() < 0.7 ? 1 : 2;
      correctiveActionEvidence = 'Closed initially with standard remarks; reopened due to recurrence.';
    } else if (daysAgo > 6 && rng() < 0.78) {
      status = rng() < 0.52 ? 'Closed' : 'Resolved';
      const resolveHours = Math.max(8, Math.round((tax.slaDays * (0.45 + rng() * 1.15)) * 24));
      resolvedAt = new Date(Math.min(baseRef, submittedMs + resolveHours * 3600 * 1000)).toISOString();
      if (isRepeat && rng() < 0.45) {
        qualityFlag = 'needs_review';
        resolutionQualityScore = Math.round(48 + rng() * 20);
        citizenFeedbackRating = 2 + Math.floor(rng() * 2);
        correctiveActionEvidence = 'Field verification note incomplete; recurrence logged in zone.';
      } else {
        qualityFlag = 'genuine';
        resolutionQualityScore = Math.round(74 + rng() * 22);
        citizenFeedbackRating = 4 + (rng() < 0.45 ? 1 : 0);
        correctiveActionEvidence = 'Field inspection photo and supervisory verification note attached.';
      }
    } else if (daysAgo > 2 && rng() < 0.5) {
      status = 'In Progress';
    }

    const priority: GrievancePriority =
      isReopened || tpl.emergingTrend === 'spiking'
        ? rng() < 0.4
          ? 'Critical'
          : 'High'
        : rng() < 0.65
          ? 'Medium'
          : 'Low';

    const id = isEval
      ? `EVAL-181-${String(i - 2800).padStart(4, '0')}`
      : `MP-181-${String(i).padStart(5, '0')}`;

    const record: GrievanceRecord = {
      id,
      description: redaction.redactedText,
      redactedDescription: redaction.redactedText,
      language: narrativeObj.lang,
      department: tax.department,
      serviceCategory: tax.category,
      subcategory: tpl.subcategory,
      district: districtName,
      zone,
      submittedAt,
      resolvedAt,
      slaDays: tax.slaDays,
      status,
      priority,
      reopenCount,
      isReopened,
      isRepeat,
      repeatType,
      repeatGroupId: isRepeat ? `${tpl.clusterId}-${districtName.slice(0, 3).toUpperCase()}` : null,
      clusterId: isEval ? null : tpl.clusterId,
      aiConfidence: Number((0.68 + rng() * 0.24).toFixed(2)),
      confidenceMethod: 'heuristic_similarity',
      resolutionQualityScore,
      qualityFlag,
      citizenFeedbackRating,
      correctiveActionEvidence,
      isSynthetic: true,
      datasetSplit,
      groundTruthCategory: isEval ? tax.category : undefined,
    };

    grievances.push(record);
    if (!isEval) {
      clusterIdsByTemplate.get(tpl.clusterId)!.push(id);
    }
  }

  // Sort operational newest first
  grievances.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  // Build Root-Cause Clusters
  const clusters: RootCauseCluster[] = SCENARIO_TEMPLATES.map((tpl, idx) => {
    const ids = clusterIdsByTemplate.get(tpl.clusterId) ?? [];
    const matching = grievances.filter((g) => ids.includes(g.id));
    const dates = matching.map((m) => m.submittedAt).sort();
    const repeatCount = matching.filter((m) => m.isRepeat).length;
    const reopenCount = matching.filter((m) => m.isReopened).length;
    const tax = SERVICE_TAXONOMY.find((t) => t.category === tpl.category)!;

    return {
      id: tpl.clusterId,
      title: tpl.title,
      titleHi: tpl.titleHi,
      rootCause: tpl.rootCause,
      rootCauseHi: tpl.rootCauseHi,
      departments: [tax.department],
      districts: Array.from(new Set(matching.map((m) => m.district))).slice(0, 5),
      serviceCategory: tpl.category,
      grievanceIds: ids,
      frequency: matching.length,
      repeatCount,
      reopenCount,
      firstObservedAt: dates[0] ?? new Date(baseRef - 80 * msPerDay).toISOString(),
      latestOccurrenceAt: dates[dates.length - 1] ?? new Date(baseRef).toISOString(),
      supportingEvidence: [
        `${matching.length} grouped bilingual grievances across ${tpl.districts.join(', ')}`,
        `${repeatCount} repeat records and ${reopenCount} reopened closures sharing normalized service failure signature`,
      ],
      emergingTrend: tpl.emergingTrend,
      growthRatePct: tpl.growthRatePct,
      suggestedIntervention: tpl.suggestedIntervention,
      reviewStatus: idx === 0 ? 'pending_review' : idx <= 3 ? 'accepted' : 'pending_review',
      similarityMethod: 'deterministic_tfidf',
      confidenceNote:
        'Clustered via bilingual text normalization, service-category/zone grouping, and cosine similarity (heuristic demo mode).',
      correctionHistory:
        idx === 1
          ? [
              {
                id: 'COR-001',
                timestamp: '2026-11-24T10:15:00.000Z',
                action: 'accepted',
                actor: 'District Nodal Officer (Demo)',
                reason: 'Confirmed feeder tripping pattern matches Discom maintenance log.',
              },
            ]
          : [],
    };
  });

  // Pre-seeded realistic Preventive Interventions
  const interventions: InterventionRecord[] = [
    {
      id: 'INT-2026-001',
      recommendationId: 'REC-002',
      clusterId: 'CLU-002',
      title: '11kV Feeder Load Balancing & Thermographic Audit — Indore/Ujjain',
      responsibleDepartment: 'Energy & Discom Operations',
      assignedOfficer: 'Superintending Engineer (Demo Role)',
      districts: ['Indore', 'Ujjain'],
      serviceCategory: 'Electricity',
      priority: 'Critical',
      status: 'Monitoring',
      targetCompletionDate: '2026-12-10',
      createdAt: '2026-10-28T09:00:00.000Z',
      progressPct: 85,
      evidenceAndNotes: [
        'Thermographic sweep completed across 14 distribution transformers in Ujjain zone.',
        'Phase load rebalanced on 4 chronic 11kV feeders; 72-hour stability verification logged.',
      ],
      beforeMetrics: {
        periodLabel: '21 days pre-intervention (Oct 7–27)',
        complaintCount: 84,
        repeatRatePct: 48.8,
        reopenRatePct: 15.5,
      },
      afterMetrics: {
        periodLabel: '21 days post-intervention (Nov 1–21)',
        complaintCount: 53,
        repeatRatePct: 28.3,
        reopenRatePct: 7.5,
      },
      outcomeEvaluation:
        'Observed 36.9% fewer electricity complaints and 20.5 percentage-point drop in repeat rate in comparable 21-day window.',
      associationDisclaimer:
        'Observed association across comparable periods in synthetic demo data; causal attribution requires controlled departmental audit.',
      history: [
        {
          id: 'H-1',
          timestamp: '2026-10-28T09:00:00.000Z',
          fromStatus: null,
          toStatus: 'Proposed',
          actor: 'JANSETU AI Advisory Engine',
          note: 'Generated from CLU-002 repeat feeder tripping spike.',
        },
        {
          id: 'H-2',
          timestamp: '2026-10-29T11:30:00.000Z',
          fromStatus: 'Proposed',
          toStatus: 'Approved',
          actor: 'District Nodal Officer (Demo)',
          note: 'Approved for preventive feeder audit.',
        },
        {
          id: 'H-3',
          timestamp: '2026-11-12T16:45:00.000Z',
          fromStatus: 'In Progress',
          toStatus: 'Monitoring',
          actor: 'Superintending Engineer (Demo Role)',
          note: 'Field corrective maintenance completed; monitoring repeat rate.',
        },
      ],
    },
    {
      id: 'INT-2026-002',
      recommendationId: 'REC-003',
      clusterId: 'CLU-003',
      title: 'FPS Biometric Fallback & e-KYC Camp — Rewa & Satna',
      responsibleDepartment: 'Food, Civil Supplies & Consumer Protection',
      assignedOfficer: 'District Supply Officer (Demo Role)',
      districts: ['Rewa', 'Satna'],
      serviceCategory: 'Public distribution system',
      priority: 'High',
      status: 'In Progress',
      targetCompletionDate: '2026-12-15',
      createdAt: '2026-11-10T10:20:00.000Z',
      progressPct: 55,
      evidenceAndNotes: [
        'Identified 19 fair-price shops with >35% biometric timeout rate.',
        'OTP fallback directive issued for senior citizens and manual laborers.',
      ],
      beforeMetrics: {
        periodLabel: '14 days pre-intervention',
        complaintCount: 58,
        repeatRatePct: 44.8,
        reopenRatePct: 12.1,
      },
      afterMetrics: {
        periodLabel: '14 days ongoing window',
        complaintCount: 41,
        repeatRatePct: 34.1,
        reopenRatePct: 9.8,
      },
      outcomeEvaluation:
        'Early downward movement in repeat biometric complaints during rollout; monitoring continues.',
      associationDisclaimer:
        'Ongoing rollout window; observed shift is correlational and subject to end-of-cycle verification.',
      history: [
        {
          id: 'H-4',
          timestamp: '2026-11-10T10:20:00.000Z',
          fromStatus: null,
          toStatus: 'Under Review',
          actor: 'District Supply Officer (Demo Role)',
          note: 'Cluster CLU-003 accepted for review.',
        },
        {
          id: 'H-5',
          timestamp: '2026-11-13T14:00:00.000Z',
          fromStatus: 'Under Review',
          toStatus: 'In Progress',
          actor: 'District Supply Officer (Demo Role)',
          note: 'Rollout started across 19 priority shops.',
        },
      ],
    },
    {
      id: 'INT-2026-003',
      recommendationId: 'REC-009',
      clusterId: 'CLU-009',
      title: 'Pre-Disbursement Scholarship Bank Validation Batch — Bhopal & Gwalior',
      responsibleDepartment: 'School Education Department',
      assignedOfficer: 'District Education Officer (Demo Role)',
      districts: ['Bhopal', 'Gwalior'],
      serviceCategory: 'Education',
      priority: 'Medium',
      status: 'Completed',
      targetCompletionDate: '2026-11-25',
      createdAt: '2026-10-15T08:30:00.000Z',
      progressPct: 100,
      evidenceAndNotes: [
        'Pre-sanction IFSC/Samagra validation script executed prior to November tranche.',
      ],
      beforeMetrics: {
        periodLabel: '21 days pre-intervention',
        complaintCount: 46,
        repeatRatePct: 39.1,
        reopenRatePct: 10.9,
      },
      afterMetrics: {
        periodLabel: '21 days post-intervention',
        complaintCount: 27,
        repeatRatePct: 22.2,
        reopenRatePct: 3.7,
      },
      outcomeEvaluation:
        'Observed 41.3% drop in scholarship delay complaints and lower reopening rate after batch pre-validation.',
      associationDisclaimer:
        'Observed association in synthetic demo dataset; seasonal cycle effects may contribute.',
      history: [
        {
          id: 'H-6',
          timestamp: '2026-10-15T08:30:00.000Z',
          fromStatus: null,
          toStatus: 'Approved',
          actor: 'District Education Officer (Demo Role)',
          note: 'Approved pre-sanction check.',
        },
        {
          id: 'H-7',
          timestamp: '2026-11-22T17:10:00.000Z',
          fromStatus: 'In Progress',
          toStatus: 'Completed',
          actor: 'District Education Officer (Demo Role)',
          note: 'Batch validation completed for Q4 cycle.',
        },
      ],
    },
    {
      id: 'INT-2026-004',
      recommendationId: 'REC-004',
      clusterId: 'CLU-004',
      title: 'Pre-Repair Stormwater Culvert Desilting Mandate — Jabalpur',
      responsibleDepartment: 'Public Works Department (PWD)',
      assignedOfficer: 'Executive Engineer PWD (Demo Role)',
      districts: ['Jabalpur'],
      serviceCategory: 'Roads and infrastructure',
      priority: 'High',
      status: 'Approved',
      targetCompletionDate: '2026-12-20',
      createdAt: '2026-11-22T11:00:00.000Z',
      progressPct: 20,
      evidenceAndNotes: [
        'Approved joint PWD + Municipal drainage checklist for 8 arterial road corridors.',
      ],
      beforeMetrics: {
        periodLabel: '14 days baseline',
        complaintCount: 39,
        repeatRatePct: 43.6,
        reopenRatePct: 12.8,
      },
      afterMetrics: {
        periodLabel: 'Pending execution',
        complaintCount: 39,
        repeatRatePct: 43.6,
        reopenRatePct: 12.8,
      },
      outcomeEvaluation: 'Execution scheduled; post-intervention comparison will begin after field completion.',
      associationDisclaimer: 'Baseline only; post-intervention metrics not yet collected.',
      history: [
        {
          id: 'H-8',
          timestamp: '2026-11-22T11:00:00.000Z',
          fromStatus: null,
          toStatus: 'Approved',
          actor: 'District Collectorate Review Team (Demo)',
          note: 'Approved for joint PWD-Municipal schedule.',
        },
      ],
    },
  ];

  const feedback: OfficerFeedbackItem[] = [
    {
      id: 'FB-001',
      targetType: 'root_cause',
      targetId: 'CLU-002',
      decision: 'accepted',
      originalValue: '11kV Feeder Tripping & Transformer Overload',
      correctedValue: '11kV Feeder Tripping & Transformer Overload',
      reason: 'Matches substation tripping log across Vijay Nagar and Freeganj zones.',
      officerRole: 'District Nodal Officer (Demo)',
      createdAt: '2026-11-25T10:15:00.000Z',
    },
    {
      id: 'FB-002',
      targetType: 'classification',
      targetId: 'MP-181-00042',
      decision: 'corrected',
      originalValue: 'Municipal services',
      correctedValue: 'Sanitation',
      reason: 'Open storm drain desilting falls under Sanitation / UAD maintenance schedule.',
      officerRole: 'Zonal Officer (Demo)',
      createdAt: '2026-11-26T14:40:00.000Z',
    },
    {
      id: 'FB-003',
      targetType: 'duplicate',
      targetId: 'REP-0004',
      decision: 'accepted',
      originalValue: 'shared_service_failure',
      correctedValue: 'shared_service_failure',
      reason: 'Distinct households reporting the same morning low-pressure valve outage.',
      officerRole: 'PHE Assistant Engineer (Demo)',
      createdAt: '2026-11-27T09:20:00.000Z',
    },
  ];

  return {
    grievances,
    clusters,
    interventions,
    feedback,
  };
}

export function getInitialDatasetBundle(): SyntheticDatasetBundle {
  if (!cachedBundle) {
    cachedBundle = generateSyntheticDataset(1812026);
  }
  return cachedBundle;
}
