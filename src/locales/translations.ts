import type { LanguageCode } from '@shared/types';

export interface TranslationBundle {
  brandName: string;
  tagline: string;
  subtitle: string;
  skipToContent: string;
  demoBanner: string;
  startGuidedDemo: string;
  resetDemo: string;
  groups: {
    core: string;
    patterns: string;
    governance: string;
    assurance: string;
  };
  nav: {
    dashboard: string;
    complaint: string;
    explorer: string;
    analyzer: string;
    rootCauses: string;
    repeats: string;
    geospatial: string;
    alerts: string;
    quality: string;
    actions: string;
    interventions: string;
    assistant: string;
    reports: string;
    feedback: string;
    evaluation: string;
    governance: string;
    login: string;
  };
  filters: {
    title: string;
    district: string;
    department: string;
    category: string;
    status: string;
    priority: string;
    language: string;
    dateFrom: string;
    dateTo: string;
    clearAll: string;
    all: string;
  };
  common: {
    loading: string;
    errorLoad: string;
    retry: string;
    advisoryNotice: string;
    tableView: string;
    chartView: string;
    exportCsv: string;
    exportJson: string;
    exportPdf: string;
    print: string;
    close: string;
    submit: string;
    searchPlaceholder: string;
    records: string;
    syntheticBadge: string;
  };
  kpis: {
    totalGrievances: string;
    resolvedGrievances: string;
    pendingGrievances: string;
    repeatComplaints: string;
    repeatRate: string;
    reopenedGrievances: string;
    activeClusters: string;
    emergingIssues: string;
    interventions: string;
    actionClosureRate: string;
    avgResolutionTime: string;
    resolutionQuality: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    brandName: 'JANSETU AI',
    tagline: 'From Complaints to Prevention.',
    subtitle: 'CM Helpline 181 • Madhya Pradesh Preventive Governance Intelligence',
    skipToContent: 'Skip to main content',
    demoBanner:
      'Synthetic Demonstration Mode — Reproducible seeded records (not official CM Helpline 181 production figures). AI outputs are advisory and require human officer review.',
    startGuidedDemo: 'Experience JANSETU AI',
    resetDemo: 'Reset Demo',
    groups: {
      core: 'Core Intelligence',
      patterns: 'Pattern & Spatial',
      governance: 'Quality & Prevention',
      assurance: 'Reports & Governance',
    },
    nav: {
      dashboard: 'Executive Dashboard',
      complaint: 'Submit Complaint',
      explorer: 'Grievance Explorer',
      analyzer: 'AI Grievance Analyzer',
      rootCauses: 'Root-Cause Intelligence',
      repeats: 'Repeat Complaint Detection',
      geospatial: 'Geospatial Intelligence',
      alerts: 'Emerging Trends & Alerts',
      quality: 'Resolution Quality Monitor',
      actions: 'Preventive Action Center',
      interventions: 'Intervention Tracker',
      assistant: 'AI Intelligence Assistant',
      reports: 'Reports & Analytics',
      feedback: 'Officer Feedback',
      evaluation: 'Model Evaluation & Impact',
      governance: 'Data Governance & Settings',
      login: 'Officer / Citizen Login',
    },
    filters: {
      title: 'Global Intelligence Filters',
      district: 'District',
      department: 'Department',
      category: 'Service Category',
      status: 'Status',
      priority: 'Priority',
      language: 'Language',
      dateFrom: 'From Date',
      dateTo: 'To Date',
      clearAll: 'Reset Filters',
      all: 'All',
    },
    common: {
      loading: 'Computing intelligence metrics...',
      errorLoad: 'Could not load intelligence data.',
      retry: 'Retry',
      advisoryNotice: 'Advisory AI recommendation — subject to human officer verification.',
      tableView: 'Data Table',
      chartView: 'Chart View',
      exportCsv: 'Export CSV',
      exportJson: 'Export JSON',
      exportPdf: 'Download PDF',
      print: 'Print Layout',
      close: 'Close',
      submit: 'Submit',
      searchPlaceholder: 'Search grievance ID, Hindi/English text, or zone...',
      records: 'records',
      syntheticBadge: 'SYNTHETIC DEMO',
    },
    kpis: {
      totalGrievances: 'Total Grievances',
      resolvedGrievances: 'Resolved / Closed',
      pendingGrievances: 'Pending / Open',
      repeatComplaints: 'Repeat Complaints',
      repeatRate: 'Repeat Complaint Rate',
      reopenedGrievances: 'Reopened Grievances',
      activeClusters: 'Active Root-Cause Clusters',
      emergingIssues: 'Emerging Issues',
      interventions: 'Preventive Interventions',
      actionClosureRate: 'Action Closure Rate',
      avgResolutionTime: 'Avg Resolution Time',
      resolutionQuality: 'Resolution Quality Score',
    },
  },
  hi: {
    brandName: 'जनसेतु AI',
    tagline: 'शिकायत से निवारण की ओर।',
    subtitle: 'सीएम हेल्पलाइन 181 • मध्यप्रदेश निवारक शासन बुद्धिमत्ता मंच',
    skipToContent: 'मुख्य सामग्री पर जाएँ',
    demoBanner:
      'सिंथेटिक डेमो मोड — यह प्रदर्शन डेटा है (आधिकारिक सीएम हेल्पलाइन 181 उत्पादन आँकड़े नहीं)। सभी AI निष्कर्ष सलाहकार हैं और अधिकारी समीक्षा के अधीन हैं।',
    startGuidedDemo: 'JANSETU AI अनुभव करें',
    resetDemo: 'डेमो रीसेट करें',
    groups: {
      core: 'मुख्य बुद्धिमत्ता',
      patterns: 'पैटर्न एवं भू-स्थानिक',
      governance: 'गुणवत्ता एवं निवारण',
      assurance: 'रिपोर्ट एवं शासन नीति',
    },
    nav: {
      dashboard: 'कार्यकारी डैशबोर्ड',
      complaint: 'शिकायत दर्ज करें',
      explorer: 'शिकायत एक्सप्लोरर',
      analyzer: 'AI शिकायत विश्लेषक',
      rootCauses: 'मूल कारण बुद्धिमत्ता',
      repeats: 'दोहराई गई शिकायत पहचान',
      geospatial: 'भू-स्थानिक बुद्धिमत्ता',
      alerts: 'उभरती प्रवृत्तियाँ एवं अलर्ट',
      quality: 'समाधान गुणवत्ता मॉनिटर',
      actions: 'निवारक कार्य केंद्र',
      interventions: 'हस्तक्षेप ट्रैकर',
      assistant: 'AI इंटेलिजेंस सहायक',
      reports: 'रिपोर्ट एवं विश्लेषण',
      feedback: 'अधिकारी प्रतिक्रिया',
      evaluation: 'मॉडल मूल्यांकन एवं प्रभाव',
      governance: 'डेटा शासन एवं सेटिंग्स',
      login: 'अधिकारी / नागरिक लॉगिन',
    },
    filters: {
      title: 'वैश्विक विश्लेषण फ़िल्टर',
      district: 'जिला',
      department: 'विभाग',
      category: 'सेवा श्रेणी',
      status: 'स्थिति',
      priority: 'प्राथमिकता',
      language: 'भाषा',
      dateFrom: 'प्रारंभ तिथि',
      dateTo: 'अंतिम तिथि',
      clearAll: 'फ़िल्टर रीसेट करें',
      all: 'सभी',
    },
    common: {
      loading: 'डेटा विश्लेषण लोड हो रहा है...',
      errorLoad: 'डेटा लोड करने में त्रुटि हुई।',
      retry: 'पुनः प्रयास करें',
      advisoryNotice: 'सलाहकार AI अनुशंसा — अधिकारी समीक्षा अनिवार्य है।',
      tableView: 'तालिका दृश्य',
      chartView: 'चार्ट दृश्य',
      exportCsv: 'CSV निर्यात',
      exportJson: 'JSON निर्यात',
      exportPdf: 'PDF डाउनलोड',
      print: 'प्रिंट लेआउट',
      close: 'बंद करें',
      submit: 'सबमिट करें',
      searchPlaceholder: 'शिकायत आईडी, हिंदी/अंग्रेजी टेक्स्ट या क्षेत्र खोजें...',
      records: 'रिकॉर्ड',
      syntheticBadge: 'सिंथेटिक डेमो',
    },
    kpis: {
      totalGrievances: 'कुल शिकायतें',
      resolvedGrievances: 'निराकृत / बंद',
      pendingGrievances: 'लंबित / सक्रिय',
      repeatComplaints: 'दोहराई गई शिकायतें',
      repeatRate: 'रिपीट शिकायत दर',
      reopenedGrievances: 'पुनः खोली गई शिकायतें',
      activeClusters: 'सक्रिय मूल-कारण क्लस्टर',
      emergingIssues: 'उभरते मुद्दे',
      interventions: 'निवारक हस्तक्षेप',
      actionClosureRate: 'कार्य पूर्णता दर',
      avgResolutionTime: 'औसत निराकरण समय',
      resolutionQuality: 'समाधान गुणवत्ता स्कोर',
    },
  },
};
