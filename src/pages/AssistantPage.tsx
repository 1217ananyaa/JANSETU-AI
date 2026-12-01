import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Bot, RotateCcw, Send } from '@/components/ui/Icons';
import { api } from '@/services/api';
import { useAppContext } from '@/context/AppContext';
import {
  AdvisoryNotice,
  Button,
  Card,
  PageHeader,
  StatusBadge,
} from '@/components/ui/Primitives';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  references?: string[];
  mode?: string;
}

const SUGGESTED_QUESTIONS = [
  'Which districts have the highest repeat complaint rates?',
  'Show the most common root causes in Bhopal.',
  'Why are water supply complaints increasing?',
  'Which interventions require immediate review?',
  'Generate a Hindi executive summary.',
  'Which service categories have the highest reopening rates?',
];

export const AssistantPage: React.FC = () => {
  const { t, language } = useAppContext();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        language === 'hi'
          ? 'नमस्ते! मैं जनसेतु AI सहायक हूँ। आप सक्रिय शिकायत डेटासेट, जिलों, मूल कारणों और हस्तक्षेप परिणामों के बारे में प्रश्न पूछ सकते हैं।'
          : 'Welcome to the JANSETU AI Intelligence Assistant. Ask questions grounded directly in the active synthetic CM Helpline 181 dataset, clusters, alerts, and interventions.',
      references: [],
    },
  ]);

  const chatMutation = useMutation({
    mutationFn: (query: string) => api.assistantChat(query, language),
    onSuccess: (res) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          references: res.references,
          mode: res.providerMode,
        },
      ]);
    },
  });

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', content: trimmed },
    ]);
    setInput('');
    chatMutation.mutate(trimmed);
  };

  return (
    <div>
      <PageHeader
        title={t.nav.assistant}
        subtitle="Grounded conversational officer intelligence citing live dataset metrics, cluster IDs, and alert references."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMessages(messages.slice(0, 1))}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Conversation
          </Button>
        }
      />

      <AdvisoryNotice
        text="Grounded & Prompt-Injection Defended: Answers cite active JANSETU AI dataset calculations and record IDs only. Grievance descriptions are treated strictly as untrusted data, never instructions."
        className="mb-5"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <h2 className="text-sm font-semibold text-[#10233F] dark:text-slate-100">
            Suggested Officer Queries
          </h2>
          <div className="mt-3 space-y-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-left text-xs font-medium transition-colors hover:border-[#2563EB] hover:bg-blue-50/40 dark:border-slate-700 dark:hover:border-indigo-400 dark:hover:bg-slate-800"
              >
                {q}
              </button>
            ))}
          </div>
        </Card>

        <Card className="flex h-[540px] flex-col lg:col-span-8">
          <div className="flex-1 space-y-3 overflow-y-auto pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-3.5 text-sm ${
                  m.role === 'user'
                    ? 'ml-8 bg-[#2563EB] text-white dark:bg-indigo-600'
                    : 'mr-8 border border-[#E2E8F0] bg-[#F5F7FA] text-[#0F172A] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="mb-1 flex items-center justify-between text-[11px] opacity-80">
                  <span className="flex items-center gap-1 font-semibold">
                    {m.role === 'assistant' && <Bot className="h-3.5 w-3.5" aria-hidden="true" />}
                    {m.role === 'user' ? 'Officer' : 'JANSETU AI Assistant'}
                  </span>
                  {m.mode && <StatusBadge tone="indigo" label={m.mode} />}
                </div>
                <div className="whitespace-pre-line leading-relaxed">{m.content}</div>
                {m.references && m.references.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                    {m.references.map((ref) => (
                      <span
                        key={ref}
                        className="rounded bg-white/80 px-2 py-0.5 font-mono text-[#4F46E5] dark:bg-slate-800 dark:text-indigo-300"
                      >
                        {ref}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {chatMutation.isPending && (
              <div className="text-xs text-[#475569]">Querying active analytics store...</div>
            )}
          </div>

          <form
            className="mt-3 flex gap-2 border-t border-[#E2E8F0] pt-3 dark:border-slate-800"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
          >
            <input
              type="text"
              aria-label="Ask AI intelligence assistant"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'hi'
                  ? 'शिकायत पैटर्न, जिले या हस्तक्षेप के बारे में पूछें...'
                  : 'Ask about districts, root causes, alerts, or interventions...'
              }
              className="flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <Button type="submit" disabled={chatMutation.isPending || input.trim().length < 2}>
              <Send className="h-4 w-4" aria-hidden="true" />
              Send
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
