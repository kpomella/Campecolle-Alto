import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Search, X } from 'lucide-react';
import policiesRaw from '../data/policies.json';
import { PolicyChatPopup } from '../components/PolicyChatPopup';

interface PolicyDoc {
  id: string;
  title: string;
  summary: string;
  paragraphs: string[];
}

interface OutlineSection {
  id: string;
  heading: string;
  items: string[];
}

interface StructuredDoc {
  id: string;
  title: string;
  summary: string;
  sections: OutlineSection[];
}

const policies = policiesRaw as PolicyDoc[];

const isHeading = (line: string) =>
  line.startsWith('SECTION ') ||
  line.startsWith('Article ') ||
  line.startsWith('Part ') ||
  /^\d+\.\s+[A-Z]/.test(line);

const isDocBanner = (line: string) =>
  line.startsWith('CAMPECOLLE ALTO') ||
  line.startsWith('CONDOMINIUM RULES') ||
  line.startsWith('Località Molino Vitelli') ||
  line.startsWith('(Effective 1 January');

const QUICK_TOPICS = [
  'towel',
  '14-day',
  'quotes',
  'quiet hours',
  'CIN',
  'parking',
  'proxy',
];

function highlightText(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={i} className="bg-amber-200 text-stone-900 px-0.5 rounded">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export const PoliciesPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(policies.map((d) => [d.id, true]))
  );

  const structuredDocs = useMemo<StructuredDoc[]>(() => {
    return policies.map((doc) => {
      const sections: OutlineSection[] = [];
      let current: OutlineSection = {
        id: `${doc.id}-intro`,
        heading: 'Overview',
        items: [],
      };
      let secIndex = 0;

      for (const p of doc.paragraphs) {
        if (isDocBanner(p)) continue;
        if (isHeading(p)) {
          if (current.items.length > 0 || current.heading !== 'Overview') {
            sections.push(current);
          }
          secIndex += 1;
          current = {
            id: `${doc.id}-sec-${secIndex}`,
            heading: p,
            items: [],
          };
        } else {
          current.items.push(p);
        }
      }
      if (current.items.length > 0 || current.heading !== 'Overview') {
        sections.push(current);
      }
      return { id: doc.id, title: doc.title, summary: doc.summary, sections };
    });
  }, []);

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const hits: {
      docId: string;
      docTitle: string;
      sectionId: string;
      sectionHeading: string;
      text: string;
    }[] = [];

    for (const doc of structuredDocs) {
      for (const sec of doc.sections) {
        if (sec.heading.toLowerCase().includes(q)) {
          hits.push({
            docId: doc.id,
            docTitle: doc.title,
            sectionId: sec.id,
            sectionHeading: sec.heading,
            text: sec.items[0] || sec.heading,
          });
        }
        for (const item of sec.items) {
          if (item.toLowerCase().includes(q)) {
            hits.push({
              docId: doc.id,
              docTitle: doc.title,
              sectionId: sec.id,
              sectionHeading: sec.heading,
              text: item,
            });
          }
        }
      }
    }
    return hits;
  }, [query, structuredDocs]);

  const jumpToSection = (docId: string, sectionId: string) => {
    setQuery('');
    setExpandedDocs((prev) => ({ ...prev, [docId]: true }));
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const toggleDoc = (docId: string) => {
    setExpandedDocs((prev) => ({ ...prev, [docId]: !prev[docId] }));
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900">
            Policy & Procedure
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Navigable outline, instant keyword search, and Policy Assistant Q&A.
          </p>
        </div>

        <div className="relative w-full lg:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rules, articles, or procedures..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Quick Topic Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-stone-500">Quick topics:</span>
        {QUICK_TOPICS.map((topic) => (
          <button
            key={topic}
            onClick={() => setQuery(topic)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              query.toLowerCase() === topic.toLowerCase()
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white text-stone-700 border-stone-300 hover:border-amber-500'
            }`}
          >
            {topic}
          </button>
        ))}
      </div>

      {searchHits ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="font-semibold text-stone-900 text-sm">
              {searchHits.length} matching clause{searchHits.length === 1 ? '' : 's'} for “{query}”
            </h2>
            <button
              onClick={() => setQuery('')}
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              Back to full outline
            </button>
          </div>
          {searchHits.length === 0 ? (
            <p className="text-sm text-stone-500">
              No exact matches found. Try a shorter keyword or ask the Policy Assistant in the
              bottom-right corner!
            </p>
          ) : (
            <div className="space-y-3">
              {searchHits.map((hit, idx) => (
                <button
                  key={idx}
                  onClick={() => jumpToSection(hit.docId, hit.sectionId)}
                  className="w-full text-left p-4 rounded-xl bg-stone-50 hover:bg-amber-50 border border-stone-200 transition-colors space-y-1"
                >
                  <div className="text-xs font-semibold text-amber-800">
                    {hit.docTitle} → {hit.sectionHeading}
                  </div>
                  <div className="text-sm text-stone-800 leading-relaxed">
                    {highlightText(hit.text, query)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Navigable Hierarchical Outline */}
          <aside className="lg:col-span-4 lg:sticky lg:top-6 bg-white rounded-2xl border border-stone-200 p-4 space-y-3 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between px-1 pb-2 border-b border-stone-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Navigable Outline
              </span>
              <button
                onClick={() => {
                  const allOpen = Object.values(expandedDocs).every(Boolean);
                  setExpandedDocs(Object.fromEntries(policies.map((d) => [d.id, !allOpen])));
                }}
                className="text-[11px] font-semibold text-amber-700 hover:underline"
              >
                {Object.values(expandedDocs).every(Boolean) ? 'Collapse All' : 'Expand All'}
              </button>
            </div>

            <div className="space-y-2">
              {structuredDocs.map((doc) => {
                const isOpen = !!expandedDocs[doc.id];
                return (
                  <div key={doc.id} className="space-y-1">
                    <button
                      onClick={() => toggleDoc(doc.id)}
                      className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-xl hover:bg-stone-100 text-left text-xs font-bold text-stone-900"
                    >
                      <span className="flex items-center gap-2">
                        <BookOpen size={14} className="text-amber-600 shrink-0" />
                        <span>{doc.title}</span>
                      </span>
                      {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    {isOpen && (
                      <div className="pl-5 space-y-0.5 border-l border-stone-200 ml-3">
                        {doc.sections.map((sec) => (
                          <button
                            key={sec.id}
                            onClick={() => jumpToSection(doc.id, sec.id)}
                            className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] text-stone-600 hover:text-amber-800 hover:bg-amber-50/70 transition-colors truncate"
                            title={sec.heading}
                          >
                            {sec.heading}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Policy & Procedure Sections */}
          <div className="lg:col-span-8 space-y-6">
            {structuredDocs.map((doc) => (
              <section
                key={doc.id}
                id={`doc-${doc.id}`}
                className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6"
              >
                <div className="pb-4 border-b border-stone-200">
                  <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-stone-900">
                    {doc.title}
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">{doc.summary}</p>
                </div>

                <div className="space-y-6">
                  {doc.sections.map((sec) => (
                    <div key={sec.id} id={sec.id} className="scroll-mt-6 space-y-2.5">
                      <h3 className="font-serif-display font-semibold text-stone-900 text-base border-l-3 border-amber-500 pl-3">
                        {sec.heading}
                      </h3>
                      <div className="space-y-2 text-sm text-stone-800 leading-relaxed pl-3.5">
                        {sec.items.map((item, idx) => (
                          <p key={idx}>{item}</p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      <PolicyChatPopup />
    </div>
  );
};
