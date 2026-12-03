import React, { useMemo, useState } from 'react';
import { MessageCircle, Send, Sparkles, X } from 'lucide-react';
import policiesRaw from '../data/policies.json';

interface PolicyDoc {
  id: string;
  title: string;
  summary: string;
  paragraphs: string[];
}

const policies = policiesRaw as PolicyDoc[];

interface IndexedChunk {
  docTitle: string;
  section: string;
  text: string;
  tokens: Set<string>;
}

const STOPWORDS = new Set([
  'the', 'is', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'on', 'with',
  'what', 'how', 'when', 'where', 'who', 'can', 'do', 'does', 'are', 'be',
  'i', 'we', 'my', 'our', 'if', 'about', 'there', 'any', 'have', 'has',
]);

function tokenize(str: string): string[] {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9€]+/g, ' ')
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
  citations?: { docTitle: string; section: string; excerpt: string }[];
}

const SUGGESTED = [
  'What is the pool towel rule?',
  'How many quotes for €1,000?',
  'What are quiet hours?',
  'How do proxies (delega) work?',
];

export const PolicyChatPopup: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Hi! Ask me anything about Campecolle Alto’s Policy & Procedure (pool rules, quotes, 14-day SLA, CIN rentals, quiet hours, or meetings).',
    },
  ]);

  const chunks = useMemo<IndexedChunk[]>(() => {
    const out: IndexedChunk[] = [];
    for (const doc of policies) {
      let currentSection = doc.title;
      for (const p of doc.paragraphs) {
        if (isHeading(p)) {
          currentSection = p;
          continue;
        }
        out.push({
          docTitle: doc.title,
          section: currentSection,
          text: p,
          tokens: new Set(tokenize(`${doc.title} ${currentSection} ${p}`)),
        });
      }
    }
    return out;
  }, []);

  const answerQuestion = (question: string) => {
    const q = question.trim();
    if (!q) return;
    const qTokens = tokenize(q);

    const scored = chunks
      .map((ch) => {
        let score = 0;
        const lowerText = ch.text.toLowerCase();
        for (const t of qTokens) {
          if (ch.tokens.has(t)) score += 2;
          if (lowerText.includes(t)) score += 1;
        }
        // Boost exact phrase
        if (q.length > 4 && lowerText.includes(q.toLowerCase())) score += 5;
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
          text: 'I couldn’t find a specific clause matching those words. Try keywords like "pool", "towel", "quotes", "14-day", "CIN", "quiet", "parking", or "proxy".',
        },
      ]);
      return;
    }

    const assistantMsg: ChatMsg = {
      role: 'assistant',
      text: `Here is what the Policy & Procedure says:`,
      citations: scored.map((s) => ({
        docTitle: s.ch.docTitle,
        section: s.ch.section,
        excerpt: s.ch.text,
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
    <div className="no-print fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm shadow-lg transition-transform hover:scale-105"
        >
          <MessageCircle size={18} />
          <span>Ask Policy Assistant</span>
        </button>
      ) : (
        <div className="w-80 sm:w-96 bg-white rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden max-h-[75vh]">
          <div className="px-4 py-3 bg-stone-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-amber-400" />
              <div>
                <div className="text-sm font-semibold">Policy & Procedure Assistant</div>
                <div className="text-[10px] text-stone-400">Instant clause lookup · 100% free</div>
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
                  className={`max-w-[90%] rounded-xl px-3 py-2 leading-relaxed ${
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
                          className="p-2 rounded-lg bg-amber-50/70 border border-amber-200/80 text-[11px]"
                        >
                          <div className="font-semibold text-amber-900">
                            {c.docTitle} · {c.section}
                          </div>
                          <div className="text-stone-700 mt-0.5">{c.excerpt}</div>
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
              placeholder="Ask a question..."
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
