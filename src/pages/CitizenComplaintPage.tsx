import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { MP_DISTRICTS, SERVICE_TAXONOMY } from '@shared/constants';
import { redactPII } from '@shared/redaction';
import type { AnalyzerResult, GrievancePriority, GrievanceRecord } from '@shared/types';
import { api } from '@/services/api';
import { useAppContext } from '@/context/AppContext';
import {
  AdvisoryNotice,
  Button,
  Card,
  PageHeader,
  StatusBadge,
} from '@/components/ui/Primitives';
import { CheckCircle2, MapPin, ShieldCheck, Sparkles } from '@/components/ui/Icons';

const CITIZEN_SAMPLES = [
  {
    label: 'Water Supply (Hindi)',
    district: 'Bhopal',
    zone: 'Kolar Ward Cluster',
    category: 'Water supply',
    text: 'कोलार क्षेत्र में पिछले 5 दिनों से सुबह नल में पानी बहुत कम दबाव से आ रहा है, पहले भी शिकायत की थी पर समाधान नहीं हुआ।',
  },
  {
    label: 'Electricity (Hinglish)',
    district: 'Indore',
    zone: 'Vijay Nagar Zone',
    category: 'Electricity',
    text: 'Vijay Nagar area mein roz shaam ko feeder trip ho raha hai aur voltage fluctuation se equipment kharab ho rahe hain.',
  },
  {
    label: 'Road & Drainage (English)',
    district: 'Jabalpur',
    zone: 'Adhartal Zone',
    category: 'Roads and infrastructure',
    text: 'Blocked stormwater culvert near Adhartal main road causing deep potholes and waterlogging for two weeks.',
  },
];

export const CitizenComplaintPage: React.FC = () => {
  const { t, language, setFilters } = useAppContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [district, setDistrict] = useState('Bhopal');
  const [zone, setZone] = useState(MP_DISTRICTS[0]!.zones[0]!);
  const [customArea, setCustomArea] = useState('');
  const [serviceCategory, setServiceCategory] = useState('Auto');
  const [subcategory, setSubcategory] = useState('');
  const [priority, setPriority] = useState<GrievancePriority>('High');
  const [isRepeat, setIsRepeat] = useState(false);
  const [description, setDescription] = useState('');
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    record: GrievanceRecord;
    redactionCount: number;
    triage: AnalyzerResult;
  } | null>(null);

  const selectedDistrictMeta =
    MP_DISTRICTS.find((d) => d.name === district) ?? MP_DISTRICTS[0]!;
  const availableZones = selectedDistrictMeta.zones;
  const selectedTaxonomy = SERVICE_TAXONOMY.find((s) => s.category === serviceCategory);

  const handleDistrictChange = (nextDistrict: string) => {
    setDistrict(nextDistrict);
    const meta = MP_DISTRICTS.find((d) => d.name === nextDistrict);
    setZone(meta?.zones[0] ?? 'Central Zone');
    setCustomArea('');
  };

  const piiPreview = redactPII(description);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const effectiveZone =
        zone === '__custom__' ? customArea.trim() || 'Custom Area' : zone;
      const created = await api.createGrievance({
        description,
        district,
        zone: effectiveZone,
        serviceCategory: serviceCategory === 'Auto' ? undefined : serviceCategory,
        subcategory: subcategory || undefined,
        priority,
        isRepeat,
      });
      const triage = await api.analyzeText(description);
      return { ...created, triage };
    },
    onSuccess: (res) => {
      setSubmittedReceipt(res);
      void queryClient.invalidateQueries({ queryKey: ['grievances'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });

  const applySample = (s: (typeof CITIZEN_SAMPLES)[number]) => {
    setDistrict(s.district);
    setZone(s.zone);
    setCustomArea('');
    setServiceCategory(s.category);
    setSubcategory('');
    setDescription(s.text);
  };

  return (
    <div>
      <PageHeader
        title={t.nav.complaint}
        subtitle={
          language === 'hi'
            ? 'नागरिक शिकायत दर्ज करें — अपना जिला, क्षेत्र (वार्ड/ब्लॉक) और समस्या विवरण चुनें। AI स्वतः संबंधित विभाग व संभावित दोहराव की जाँच करेगा।'
            : 'Citizen Grievance Desk — Select your District and Area (Ward / Zone / Block), describe your issue in Hindi or English, and receive instant AI triage & duplicate check.'
        }
        badge={language === 'hi' ? 'नागरिक डेमो पोर्टल' : 'Citizen Intake + AI Triage'}
      />

      <AdvisoryNotice
        text={
          language === 'hi'
            ? 'गोपनीयता सुरक्षा: दर्ज करने से पहले फ़ोन नंबर, आधार, ईमेल और निजी पते स्वतः छिपा (Redact) दिए जाते हैं। यह सिंथेटिक डेमो पोर्टल है।'
            : 'Privacy Gate: Citizen phone numbers, Aadhaar, emails, bank accounts, and house addresses are automatically redacted before storage. This is a synthetic demonstration portal.'
        }
        className="mb-5"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
              {language === 'hi' ? 'शिकायत विवरण फॉर्म' : 'File a Grievance (Synthetic Demo)'}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {CITIZEN_SAMPLES.map((s) => (
                <Button
                  key={s.label}
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => applySample(s)}
                >
                  {s.label}
                </Button>
              ))}
            </div>
          </div>

          <form
            className="space-y-4 text-sm"
            onSubmit={(e) => {
              e.preventDefault();
              submitMutation.mutate();
            }}
          >
            {/* District & Area Selection */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="citizen-district" className="mb-1 block text-xs font-semibold">
                  {language === 'hi' ? 'जिला चुनें (District) *' : 'Select District *'}
                </label>
                <select
                  id="citizen-district"
                  value={district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  {MP_DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name} ({d.nameHi}) — {d.division} Division
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="citizen-area" className="mb-1 block text-xs font-semibold">
                  {language === 'hi'
                    ? 'क्षेत्र / वार्ड / ब्लॉक चुनें (Area) *'
                    : 'Select Area / Ward / Block *'}
                </label>
                <select
                  id="citizen-area"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  {availableZones.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                  <option value="__custom__">
                    {language === 'hi' ? 'अन्य क्षेत्र लिखें...' : 'Other / Enter custom area...'}
                  </option>
                </select>
              </div>
            </div>

            {zone === '__custom__' && (
              <div>
                <label htmlFor="citizen-custom-area" className="mb-1 block text-xs font-semibold">
                  {language === 'hi'
                    ? 'अपना क्षेत्र / मोहल्ला / ग्राम लिखें'
                    : 'Enter Area / Ward / Colony Name'}
                </label>
                <input
                  id="citizen-custom-area"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={customArea}
                  onChange={(e) => setCustomArea(e.target.value)}
                  placeholder="e.g., Arera Colony Sector E-4 / Shahpura Ward"
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            )}

            {/* Service Category, Subcategory, Priority */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="citizen-category" className="mb-1 block text-xs font-semibold">
                  {language === 'hi' ? 'सेवा श्रेणी' : 'Service Category'}
                </label>
                <select
                  id="citizen-category"
                  value={serviceCategory}
                  onChange={(e) => {
                    setServiceCategory(e.target.value);
                    setSubcategory('');
                  }}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="Auto">Auto-Detect with AI</option>
                  {SERVICE_TAXONOMY.map((s) => (
                    <option key={s.category} value={s.category}>
                      {language === 'hi' ? `${s.categoryHi} (${s.category})` : s.category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="citizen-subcat" className="mb-1 block text-xs font-semibold">
                  {language === 'hi' ? 'समस्या का प्रकार' : 'Issue Subcategory'}
                </label>
                <select
                  id="citizen-subcat"
                  value={subcategory}
                  disabled={!selectedTaxonomy}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">
                    {selectedTaxonomy ? 'Auto / General' : 'AI will select'}
                  </option>
                  {selectedTaxonomy?.subcategories.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="citizen-priority" className="mb-1 block text-xs font-semibold">
                  {language === 'hi' ? 'प्राथमिकता / तात्कालिकता' : 'Urgency / Priority'}
                </label>
                <select
                  id="citizen-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as GrievancePriority)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="Critical">Critical (Emergency / Essential)</option>
                  <option value="High">High (Multi-day Disruption)</option>
                  <option value="Medium">Medium (Standard SLA)</option>
                  <option value="Low">Low (General Feedback)</option>
                </select>
              </div>
            </div>

            {/* Complaint Description */}
            <div>
              <label htmlFor="citizen-desc" className="mb-1 block text-xs font-semibold">
                {language === 'hi'
                  ? 'शिकायत का विवरण (हिंदी, अंग्रेजी या हिंग्लिश में लिखें) *'
                  : 'Describe Your Complaint (Hindi, English, or Hinglish) *'}
              </label>
              <textarea
                id="citizen-desc"
                rows={5}
                required
                minLength={8}
                maxLength={3000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  language === 'hi'
                    ? 'उदाहरण: हमारे क्षेत्र में 4 दिन से नल से पानी नहीं आ रहा है...'
                    : 'Describe the issue clearly (e.g., water supply disruption, feeder outage, road damage)...'
                }
                className="w-full rounded-lg border border-[#E2E8F0] bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              {piiPreview.redactionCount > 0 && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {piiPreview.redactionCount} sensitive item(s) detected (
                    {piiPreview.detectedTypes.join(', ')}) — will be masked automatically on submit.
                  </span>
                </div>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={isRepeat}
                onChange={(e) => setIsRepeat(e.target.checked)}
                className="h-4 w-4"
              />
              <span>
                {language === 'hi'
                  ? 'यह समस्या पहले भी दर्ज की जा चुकी है / बिना समाधान के बंद की गई थी (Repeat Issue)'
                  : 'Mark as recurring / previously closed without full resolution (Repeat Issue)'}
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                disabled={submitMutation.isPending || description.trim().length < 8}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {submitMutation.isPending
                  ? language === 'hi'
                    ? 'दर्ज और विश्लेषण हो रहा है...'
                    : 'Submitting & Running AI Triage...'
                  : language === 'hi'
                    ? 'शिकायत दर्ज करें'
                    : 'Submit Complaint'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setDescription('');
                  setSubmittedReceipt(null);
                }}
              >
                Clear
              </Button>
            </div>
          </form>
        </Card>

        {/* Live Area Summary & Receipt */}
        <div className="space-y-5 lg:col-span-5">
          <Card>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F] dark:text-slate-100">
              <MapPin className="h-4 w-4 text-[#2563EB] dark:text-indigo-400" aria-hidden="true" />
              <span>Selected Location Preview</span>
            </div>
            <div className="mt-3 rounded-lg bg-[#F5F7FA] p-3 text-xs dark:bg-slate-900">
              <div>
                <strong>District:</strong> {selectedDistrictMeta.name} ({selectedDistrictMeta.nameHi})
              </div>
              <div className="mt-1">
                <strong>Division:</strong> {selectedDistrictMeta.division}
              </div>
              <div className="mt-1">
                <strong>Selected Area:</strong>{' '}
                {zone === '__custom__' ? customArea || '(Enter custom area)' : zone}
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3 w-full"
              onClick={() => {
                setFilters({ district });
                navigate('/explorer');
              }}
            >
              View Existing Complaints in {district}
            </Button>
          </Card>

          {submittedReceipt && (
            <Card className="border-l-4 border-l-[#10B981]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Complaint Registered (Demo)</span>
                </div>
                <StatusBadge tone="success" label={submittedReceipt.record.id} />
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-[#475569]">District &amp; Area</dt>
                  <dd className="font-semibold">
                    {submittedReceipt.record.district} — {submittedReceipt.record.zone}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#475569]">Routed Department</dt>
                  <dd className="font-semibold">{submittedReceipt.record.department}</dd>
                </div>
                <div>
                  <dt className="text-[#475569]">Category &amp; SLA</dt>
                  <dd className="font-semibold">
                    {submittedReceipt.record.serviceCategory} ({submittedReceipt.record.slaDays}d)
                  </dd>
                </div>
                <div>
                  <dt className="text-[#475569]">PII Items Masked</dt>
                  <dd className="font-semibold">{submittedReceipt.redactionCount}</dd>
                </div>
              </dl>

              <div className="mt-3 rounded-lg bg-[#F5F7FA] p-3 text-xs dark:bg-slate-900">
                <div className="font-semibold text-[#4F46E5] dark:text-indigo-300">
                  Instant AI Root-Cause &amp; Duplicate Check
                </div>
                <p className="mt-1">{submittedReceipt.triage.likelyRootCause}</p>
                <p className="mt-1 text-[#475569]">
                  Related similar records found:{' '}
                  <strong>{submittedReceipt.triage.potentialDuplicates.length}</strong>
                </p>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setFilters({ district: submittedReceipt.record.district });
                    navigate('/explorer');
                  }}
                >
                  Track in Grievance Explorer
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setDescription('');
                    setSubmittedReceipt(null);
                  }}
                >
                  Submit Another
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
