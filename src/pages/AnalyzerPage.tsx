import React, { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Mic, MicOff, ShieldCheck, Sparkles, Square } from '@/components/ui/Icons';
import { api } from '@/services/api';
import { useAppContext } from '@/context/AppContext';
import {
  AdvisoryNotice,
  Button,
  Card,
  PageHeader,
  StatusBadge,
} from '@/components/ui/Primitives';

const SAMPLE_INPUTS = [
  {
    label: 'Hindi (Water Supply)',
    text: 'कोलार क्षेत्र में पिछले 5 दिनों से सुबह नल में पानी बहुत कम दबाव से आ रहा है, पहले भी दो बार शिकायत बंद कर दी गई। मेरा मोबाइल 9876543210 और आधार 4123 5678 9012 है।',
  },
  {
    label: 'Hinglish (Electricity)',
    text: 'Vijay Nagar feeder mein raat ko baar-baar bijli trip ho rahi hai, transformer se spark aa raha hai aur pichhli complaint bina check ke close kar di.',
  },
  {
    label: 'English (PDS Biometric)',
    text: 'Fair price shop PoS biometric authentication has failed for 2 consecutive months in Rewa, denying grain allocation to senior citizens.',
  },
];

export const AnalyzerPage: React.FC = () => {
  const { t } = useAppContext();
  const [text, setText] = useState(SAMPLE_INPUTS[0]!.text);
  const [voiceConsent, setVoiceConsent] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'hi-IN' | 'en-IN'>('hi-IN');
  const [voiceNote, setVoiceNote] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const analyzeMutation = useMutation({
    mutationFn: (inputText: string) => api.analyzeText(inputText),
  });

  const speechMutation = useMutation({
    mutationFn: api.transcribeSpeech,
    onSuccess: (res) => {
      if (res.transcript) {
        setText(res.transcript);
      }
      setVoiceNote(res.detail);
    },
  });

  const startRecording = async () => {
    if (!voiceConsent) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceNote(
        'Browser audio capture unavailable in this environment; using editable text-entry alternative.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const buf = await blob.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let binary = '';
        for (let i = 0; i < bytes.length; i += 1) {
          binary += String.fromCharCode(bytes[i]!);
        }
        const base64 = btoa(binary);
        speechMutation.mutate({
          consentGranted: true,
          languageCode: voiceLang,
          audioBase64: base64,
          fallbackTranscript: text,
        });
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setVoiceNote('Recording active (no background recording; audio is not retained after transcription).');
    } catch {
      setVoiceNote('Microphone permission declined or unavailable; edit transcript text directly below.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setVoiceNote('Recording cancelled; audio discarded.');
  };

  const res = analyzeMutation.data;

  return (
    <div>
      <PageHeader
        title={t.nav.analyzer}
        subtitle="Bilingual Hindi, English, Hinglish & mixed-language grievance intelligence with automatic PII redaction and consent-based voice transcription."
        badge="PII Redaction Gate Active"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <Card>
            <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
              1. Enter or Paste Grievance Text
            </h2>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              Sample inputs include synthetic PII (phone/Aadhaar) to demonstrate pre-AI redaction.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {SAMPLE_INPUTS.map((s) => (
                <Button
                  key={s.label}
                  variant="secondary"
                  size="sm"
                  onClick={() => setText(s.text)}
                >
                  {s.label}
                </Button>
              ))}
            </div>

            <label htmlFor="analyzer-textarea" className="sr-only">
              Grievance text to analyze
            </label>
            <textarea
              id="analyzer-textarea"
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="mt-3 w-full rounded-lg border border-[#E2E8F0] bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              placeholder="Enter Hindi, English, or Hinglish grievance text..."
            />

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-[#475569]">{text.length} / 4000 chars</span>
              <Button
                variant="primary"
                onClick={() => analyzeMutation.mutate(text)}
                disabled={analyzeMutation.isPending || text.trim().length < 5}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {analyzeMutation.isPending ? 'Analyzing...' : 'Analyze Grievance'}
              </Button>
            </div>
          </Card>

          {/* Consent-Based Voice Analysis */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
                2. Consent-Based Voice Intake
              </h2>
              <StatusBadge tone="info" label="Google STT / Text Fallback" />
            </div>

            <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#E2E8F0] p-3 text-xs dark:border-slate-700">
              <input
                type="checkbox"
                checked={voiceConsent}
                onChange={(e) => setVoiceConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4"
              />
              <span>
                I grant explicit consent for one-time audio transcription for grievance analysis. No
                background recording occurs and audio is not retained after editing.
              </span>
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                aria-label="Speech transcription language"
                value={voiceLang}
                onChange={(e) => setVoiceLang(e.target.value as 'hi-IN' | 'en-IN')}
                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="hi-IN">Hindi (hi-IN)</option>
                <option value="en-IN">English (en-IN)</option>
              </select>

              {!isRecording ? (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!voiceConsent}
                  onClick={() => void startRecording()}
                >
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  Start Recording
                </Button>
              ) : (
                <>
                  <Button variant="primary" size="sm" onClick={stopRecording}>
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    Stop &amp; Transcribe
                  </Button>
                  <Button variant="danger" size="sm" onClick={cancelRecording}>
                    <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Cancel
                  </Button>
                </>
              )}
            </div>

            {isRecording && (
              <div
                role="status"
                className="mt-2 flex items-center gap-2 text-xs font-semibold text-red-600"
              >
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
                Recording active — press Stop or Cancel at any time.
              </div>
            )}

            {voiceNote && (
              <p className="mt-2 text-xs text-[#475569] dark:text-slate-400">{voiceNote}</p>
            )}
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card className="h-full">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
                Structured Intelligence Output
              </h2>
              {res && (
                <StatusBadge
                  tone={res.providerMode === 'gemini' ? 'success' : 'indigo'}
                  label={
                    res.providerMode === 'gemini'
                      ? 'Google Gemini Structured Output'
                      : 'Deterministic Demo Analyzer'
                  }
                />
              )}
            </div>

            {!res ? (
              <div className="rounded-lg border border-dashed border-[#E2E8F0] p-8 text-center text-sm text-[#475569] dark:border-slate-700">
                Submit a grievance narrative to inspect PII redaction, taxonomy classification,
                root-cause hypothesis, duplicate matches, and uncertainty explanation.
              </div>
            ) : (
              <div className="space-y-4 text-sm">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Redacted Text Sent to AI ({res.redactionStats.totalRedacted} PII tokens
                    stripped: {res.redactionStats.types.join(', ') || 'None detected'})
                  </div>
                  <p className="mt-1 text-emerald-950 dark:text-emerald-100">{res.redactedInput}</p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
                    <div className="text-xs text-[#475569]">Suggested Department &amp; Taxonomy</div>
                    <div className="mt-0.5 font-semibold">{res.suggestedDepartment}</div>
                    <div className="text-xs text-[#4F46E5] dark:text-indigo-300">
                      {res.serviceCategory} • {res.subcategory} ({res.taxonomyCode})
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F5F7FA] p-3 dark:bg-slate-900">
                    <div className="text-xs text-[#475569]">Language, Urgency &amp; Confidence</div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <StatusBadge tone="info" label={`Lang: ${res.detectedLanguage}`} />
                      <StatusBadge
                        tone={res.urgencyLevel === 'Critical' ? 'critical' : 'warning'}
                        label={res.urgencyLevel}
                      />
                    </div>
                    <div className="mt-1 text-xs text-[#475569]">{res.confidenceLabel}</div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Likely Service-Delivery Root Cause
                  </h3>
                  <p className="mt-1 font-medium text-[#0F172A] dark:text-slate-100">
                    {res.likelyRootCause}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Why the AI Generated This Recommendation
                  </h3>
                  <p className="mt-1 text-xs text-[#475569] dark:text-slate-300">
                    {res.reasoningExplanation}
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
                    {res.supportingEvidence.map((ev) => (
                      <li key={ev}>{ev}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Suggested Preventive Actions
                  </h3>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                    {res.suggestedPreventiveActions.map((act) => (
                      <li key={act}>{act}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Potential Related / Duplicate Records ({res.potentialDuplicates.length})
                  </h3>
                  {res.potentialDuplicates.length === 0 ? (
                    <p className="mt-1 text-xs text-[#475569]">
                      No close matches above similarity threshold.
                    </p>
                  ) : (
                    <div className="mt-1.5 space-y-2">
                      {res.potentialDuplicates.map((dup) => (
                        <div
                          key={dup.id}
                          className="rounded-lg border border-[#E2E8F0] p-2.5 text-xs dark:border-slate-700"
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span>
                              {dup.id} ({dup.district})
                            </span>
                            <span>
                              {Math.round(dup.similarity * 100)}% • {dup.relationship}
                            </span>
                          </div>
                          <p className="mt-1 text-[#475569]">{dup.excerpt}...</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <AdvisoryNotice text={res.uncertaintyNote} />
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
