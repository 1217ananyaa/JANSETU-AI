export interface DistrictMeta {
  name: string;
  nameHi: string;
  division: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  zones: string[];
}

export const MP_DISTRICTS: DistrictMeta[] = [
  {
    name: 'Bhopal',
    nameHi: 'भोपाल',
    division: 'Bhopal',
    lat: 23.2599,
    lng: 77.4126,
    mapX: 43,
    mapY: 54,
    zones: ['Kolar Ward Cluster', 'Bairagarh Zone', 'TT Nagar Sector', 'Govindpura Zone'],
  },
  {
    name: 'Indore',
    nameHi: 'इंदौर',
    division: 'Indore',
    lat: 22.7196,
    lng: 75.8577,
    mapX: 25,
    mapY: 64,
    zones: ['Vijay Nagar Zone', 'Rau Corridor', 'Rajwada Central', 'Sanwer Block'],
  },
  {
    name: 'Jabalpur',
    nameHi: 'जबलपुर',
    division: 'Jabalpur',
    lat: 23.1815,
    lng: 79.9864,
    mapX: 66,
    mapY: 56,
    zones: ['Adhartal Zone', 'Ranjhi Sector', 'Garha Ward Cluster', 'Patan Block'],
  },
  {
    name: 'Gwalior',
    nameHi: 'ग्वालियर',
    division: 'Gwalior',
    lat: 26.2183,
    lng: 78.1828,
    mapX: 48,
    mapY: 16,
    zones: ['Lashkar Zone', 'Morar Sector', 'Thatipur Ward Cluster', 'Dabra Block'],
  },
  {
    name: 'Ujjain',
    nameHi: 'उज्जैन',
    division: 'Ujjain',
    lat: 23.1765,
    lng: 75.7885,
    mapX: 24,
    mapY: 54,
    zones: ['Freeganj Zone', 'Nanakheda Sector', 'Nagda Block', 'Tarana Block'],
  },
  {
    name: 'Rewa',
    nameHi: 'रीवा',
    division: 'Rewa',
    lat: 24.5362,
    lng: 81.3037,
    mapX: 79,
    mapY: 38,
    zones: ['Civil Lines Zone', 'Sirmaur Block', 'Mauganj Sector', 'Teonthar Block'],
  },
  {
    name: 'Sagar',
    nameHi: 'सागर',
    division: 'Sagar',
    lat: 23.8388,
    lng: 78.7378,
    mapX: 55,
    mapY: 44,
    zones: ['Makronia Zone', 'Bina Block', 'Khurai Sector', 'Rahatgarh Block'],
  },
  {
    name: 'Satna',
    nameHi: 'सतना',
    division: 'Rewa',
    lat: 24.6005,
    lng: 80.8322,
    mapX: 73,
    mapY: 36,
    zones: ['Raghurajnagar Zone', 'Maihar Block', 'Nagod Sector', 'Amarpatan Block'],
  },
  {
    name: 'Dewas',
    nameHi: 'देवास',
    division: 'Ujjain',
    lat: 22.9676,
    lng: 76.0534,
    mapX: 30,
    mapY: 60,
    zones: ['AB Road Zone', 'Sonkatch Block', 'Bagli Sector', 'Kannod Block'],
  },
  {
    name: 'Katni',
    nameHi: 'कटनी',
    division: 'Jabalpur',
    lat: 23.8343,
    lng: 80.3894,
    mapX: 70,
    mapY: 47,
    zones: ['Murwara Zone', 'Vijayraghavgarh Block', 'Bahoriband Sector', 'Barhi Block'],
  },
];

export interface ServiceTaxonomyItem {
  category: string;
  categoryHi: string;
  department: string;
  departmentHi: string;
  taxonomyCode: string;
  slaDays: number;
  subcategories: string[];
}

export const SERVICE_TAXONOMY: ServiceTaxonomyItem[] = [
  {
    category: 'Water supply',
    categoryHi: 'पेयजल आपूर्ति',
    department: 'Public Health Engineering & Urban Water',
    departmentHi: 'लोक स्वास्थ्य यांत्रिकी एवं शहरी जल',
    taxonomyCode: 'MP-PHE-01',
    slaDays: 4,
    subcategories: [
      'Low pressure / dry pipeline',
      'Contaminated / turbid water',
      'Handpump breakdown',
      'Pipeline leakage',
    ],
  },
  {
    category: 'Electricity',
    categoryHi: 'विद्युत आपूर्ति',
    department: 'Energy & Discom Operations',
    departmentHi: 'ऊर्जा एवं विद्युत वितरण',
    taxonomyCode: 'MP-ENG-02',
    slaDays: 3,
    subcategories: [
      'Transformer burnout',
      'Unscheduled feeder tripping',
      'Faulty / inflated billing',
      'Voltage fluctuation',
    ],
  },
  {
    category: 'Roads and infrastructure',
    categoryHi: 'सड़क एवं अधोसंरचना',
    department: 'Public Works Department (PWD)',
    departmentHi: 'लोक निर्माण विभाग',
    taxonomyCode: 'MP-PWD-03',
    slaDays: 10,
    subcategories: [
      'Severe potholes / damaged carriageway',
      'Waterlogged culvert / drain collapse',
      'Incomplete road resurfacing',
      'Broken street lighting',
    ],
  },
  {
    category: 'Sanitation',
    categoryHi: 'स्वच्छता एवं कचरा प्रबंधन',
    department: 'Urban Administration & Development',
    departmentHi: 'नगरीय प्रशासन एवं विकास',
    taxonomyCode: 'MP-UAD-04',
    slaDays: 3,
    subcategories: [
      'Missed door-to-door collection',
      'Overflowing open drain',
      'Blocked sewer line',
      'Public toilet maintenance',
    ],
  },
  {
    category: 'Healthcare',
    categoryHi: 'स्वास्थ्य सेवाएँ',
    department: 'Public Health & Family Welfare',
    departmentHi: 'लोक स्वास्थ्य एवं परिवार कल्याण',
    taxonomyCode: 'MP-HLT-05',
    slaDays: 2,
    subcategories: [
      'Medicine stock-out at PHC/CHC',
      'Diagnostic / lab delay',
      'Ambulance response delay',
      'Doctor absenteeism',
    ],
  },
  {
    category: 'Education',
    categoryHi: 'शिक्षा सेवाएँ',
    department: 'School Education Department',
    departmentHi: 'स्कूल शिक्षा विभाग',
    taxonomyCode: 'MP-EDU-06',
    slaDays: 7,
    subcategories: [
      'Scholarship disbursement delay',
      'Teacher shortage',
      'Mid-day meal quality',
      'School roof / toilet repair',
    ],
  },
  {
    category: 'Public distribution system',
    categoryHi: 'सार्वजनिक वितरण प्रणाली (PDS)',
    department: 'Food, Civil Supplies & Consumer Protection',
    departmentHi: 'खाद्य एवं नागरिक आपूर्ति',
    taxonomyCode: 'MP-PDS-07',
    slaDays: 5,
    subcategories: [
      'Ration card e-KYC / biometric failure',
      'Underweight or delayed grain allocation',
      'Fair price shop closure during hours',
      'Beneficiary addition pending',
    ],
  },
  {
    category: 'Revenue services',
    categoryHi: 'राजस्व सेवाएँ',
    department: 'Revenue Department',
    departmentHi: 'राजस्व विभाग',
    taxonomyCode: 'MP-REV-08',
    slaDays: 15,
    subcategories: [
      'Namantaran (mutation) pendency',
      'Seemankan (demarcation) delay',
      'Khasra / B1 record correction',
      'Caste / domicile certificate delay',
    ],
  },
  {
    category: 'Municipal services',
    categoryHi: 'नगरीय निकाय सेवाएँ',
    department: 'Municipal Corporation & Local Bodies',
    departmentHi: 'नगर निगम एवं स्थानीय निकाय',
    taxonomyCode: 'MP-MUN-09',
    slaDays: 7,
    subcategories: [
      'Property tax assessment error',
      'Birth / death certificate delay',
      'Building permission backlog',
      'Encroachment removal request',
    ],
  },
  {
    category: 'Social welfare',
    categoryHi: 'सामाजिक कल्याण एवं पेंशन',
    department: 'Social Justice & Empowerment',
    departmentHi: 'सामाजिक न्याय एवं सशक्तिकरण',
    taxonomyCode: 'MP-SOC-10',
    slaDays: 7,
    subcategories: [
      'Old-age / widow pension DBT failure',
      'Samagra ID mismatch',
      'Disability certificate delay',
      'Beneficiary verification hold',
    ],
  },
];

export const MANDATORY_GUARDRAILS = [
  'Advisory-only AI: All classifications, root-cause clusters, and preventive actions require human officer review before operational action.',
  'No automated adverse action against citizens or government officers is permitted anywhere in the platform.',
  'PII Redaction Gate: Citizen names, phone numbers, Aadhaar numbers, emails, bank accounts, and house addresses are redacted before storage or external Gemini API calls.',
  'Statistical correlation alerts are never presented as confirmed causal proof.',
  'Small geographic/service cohorts below privacy threshold are suppressed or aggregated.',
  'All demonstration records are explicitly synthetic and never represented as official CM Helpline 181 production figures.',
];
