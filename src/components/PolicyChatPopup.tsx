import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Send, Sparkles, X } from 'lucide-react';
import policiesRaw from '../data/policies.json';
import { HELP_GUIDE } from '../data/helpGuideData';
import { useAuth } from '../context/AuthContext';

interface PolicyDoc {
  id: string;
  title: string;
  summary: string;
  paragraphs: string[];
}

const policies = policiesRaw as PolicyDoc[];

interface IndexedChunk {
  source: 'policy' | 'guide';
  docTitle: string;
  section: string;
  text: string;
  route?: string;
  tokens: Set<string>;
}

const STOPWORDS = new Set([
  'the', 'is', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'on', 'with',
  'what', 'how', 'when', 'where', 'who', 'can', 'do', 'does', 'are', 'be',
  'i', 'we', 'my', 'our', 'if', 'about', 'there', 'any', 'have', 'has',
  'il', 'lo', 'la', 'i', 'gli', 'le', 'di', 'da', 'in', 'con', 'su', 'per',
  'come', 'cosa', 'dove', 'quando', 'chi', 'posso', 'fare', 'un', 'una',
]);

function tokenize(str: string): string[] {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9€àèéìòù]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

const isHeading = (line: string) =>
  line.startsWith('SECTION ') ||
  line.startsWith('Article ') ||
  line.startsWith('Part ') ||
  /^\d+\.\s+[A-Z]/.test(line);

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  citations?: {
    source: 'policy' | 'guide';
    docTitle: string;
    section: string;
    excerpt: string;
    route?: string;
  }[];
}

const SUGGESTED = [
  'What is the pool towel rule?',
  'How do I submit a proxy (delega)?',
  'How do I upload checklist photos?',
  'How many quotes for €1,000?',
];

export const PolicyChatPopup: React.FC = () => {
  const { lang } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Hi! Ask me anything about Campecolle Alto’s Policy & Procedure or how to use the portal (tickets, checklist photos, fines, or proxies).',
    },
  ]);

  const chunks = useMemo<IndexedChunk[]>(() => {
    const out: IndexedChunk[] = [];

    // 1. Index Policy & Procedure documents
    for (const doc of policies) {
      let currentSection = doc.title;
      for (const p of doc.paragraphs) {
        if (isHeading(p)) {
          currentSection = p;
          continue;
        }
        out.push({
          source: 'policy',
          docTitle: doc.title,
          section: currentSection,
          text: p,
          route: '/policies',
          tokens: new Set(tokenize(`${doc.title} ${currentSection} ${p}`)),
        });
      }
    }

    // 2. Index Help & User Guide workflows + FAQ (in active language)
    const guide = HELP_GUIDE[lang];
    for (const roleGuide of Object.values(guide.roles)) {
      for (const wf of roleGuide.workflows) {
        const joined = `${wf.summary} ${wf.steps.join(' ')}`;
        out.push({
          source: 'guide',
          docTitle: `User Guide (${roleGuide.label})`,
          section: wf.title,
          text: joined,
          route: wf.route,
          tokens: new Set(tokenize(`${roleGuide.label} ${wf.title} ${joined}`)),
        });
      }
    }
    for (const faq of guide.faq) {
      out.push({
        source: 'guide',
        docTitle: 'Help & FAQ',
        section: faq.q,
        text: faq.a,
        route: '/help',
        tokens: new Set(tokenize(`${faq.q} ${faq.a}`)),
      });
    }

    return out;
  }, [lang]);

  const answerQuestion = (question: string) => {
    const q = question.trim();
    if (!q) return;
    const qTokens = tokenize(q);
    const isHowTo = /\b(how|submit|upload|issue|register|create|log in|login|sign up|come)\b/i.test(q);

    const scored = chunks
      .map((ch) => {
        let score = 0;
        const lowerText = `${ch.section} ${ch.text}`.toLowerCase();
        for (const t of qTokens) {
          if (ch.tokens.has(t)) score += 2;
          if (lowerText.includes(t)) score += 1;
        }
        if (q.length > 4 && lowerText.includes(q.toLowerCase())) score += 5;
        if (isHowTo && ch.source === 'guide' && score > 0) score += 2;
        return { ch, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const userMsg: ChatMsg = { role: 'user', text: q };
    if (scored.length === 0) {
      setMessages((prev) => [
        ...prev,
        userMsg,
        {
          role: 'assistant',
          text: 'I couldn’t find a specific match. Try keywords like "pool", "towel", "quotes", "14-day", "checklist", "fine", or "proxy", or open the full Help & Guide page.',
        },
      ]);
      return;
    }

    const assistantMsg: ChatMsg = {
      role: 'assistant',
      text: 'Here is what I found in our Policies & User Guide:',
      citations: scored.map((s) => ({
        source: s.ch.source,
        docTitle: s.ch.docTitle,
        section: s.ch.section,
        excerpt: s.ch.text.length > 260 ? `${s.ch.text.slice(0, 260)}…` : s.ch.text,
        route: s.ch.route,
      })),
    };
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    answerQuestion(input);
    setInput('');
  };

  return (
    <div className="no-print fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open Policy & Help Assistant"
          title="Policy & Help Assistant"
          className="flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-full bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm shadow-lg transition-transform hover:scale-105"
        >
          <MessageCircle size={20} />
          <span className="hidden sm:inline">Policy & Help Assistant</span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-96 bg-white rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden max-h-[75vh]">
          <div className="px-4 py-3 bg-stone-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-amber-400" />
              <div>
                <div className="text-sm font-semibold">Policy & Help Assistant</div>
                <div className="text-[10px] text-stone-400">
                  Policies & How-To Guide · 100% free
                </div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-stone-800 text-stone-300"
              aria-label="Close Assistant"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 p-3.5 space-y-3 overflow-y-auto bg-stone-50 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-xl px-3 py-2 leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-amber-600 text-white'
                      : 'bg-white border border-stone-200 text-stone-800'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.citations && (
                    <div className="mt-2 space-y-2">
                      {m.citations.map((c, ci) => (
                        <div
                          key={ci}
                          className={`p-2 rounded-lg border text-[11px] space-y-1 ${
                            c.source === 'guide'
                              ? 'bg-blue-50/70 border-blue-200/80'
                              : 'bg-amber-50/70 border-amber-200/80'
                          }`}
                        >
                          <div className="font-semibold text-stone-900">
                            {c.docTitle} · {c.section}
                          </div>
                          <div className="text-stone-700">{c.excerpt}</div>
                          {c.route && (
                            <Link
                              to={c.route}
                              onClick={() => setOpen(false)}
                              className="inline-block text-[11px] font-semibold text-amber-700 hover:underline pt-0.5"
                            >
                              Open page →
                            </Link>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUGGESTED.map((s) => (
                  <button
                    key={s}
                    onClick={() => answerQuestion(s)}
                    className="px-2.5 py-1 rounded-full bg-white border border-stone-300 hover:border-amber-500 text-[11px] text-stone-700"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-white border-t border-stone-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a rule or how-to question..."
              className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white"
              aria-label="Send"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
