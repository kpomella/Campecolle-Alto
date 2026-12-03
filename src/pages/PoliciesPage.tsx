import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import policiesRaw from '../data/policies.json';

interface PolicyDoc {
  id: string;
  title: string;
  summary: string;
  paragraphs: string[];
}

const policies = policiesRaw as PolicyDoc[];

const isHeading = (line: string) =>
  line.startsWith('SECTION ') ||
  line.startsWith('Article ') ||
  line.startsWith('Part ') ||
  line.startsWith('CAMPECOLLE ALTO') ||
  line.startsWith('CONDOMINIUM RULES') ||
  /^\d+\.\s+[A-Z]/.test(line);

export const PoliciesPage: React.FC = () => {
  const [query, setQuery] = useState('');

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return policies;
    return policies
      .map((doc) => ({
        ...doc,
        paragraphs: doc.paragraphs.filter(
          (p) => p.toLowerCase().includes(q) || isHeading(p)
        ),
      }))
      .filter((doc) =>
        doc.paragraphs.some((p) => !isHeading(p) && p.toLowerCase().includes(q)) ||
        doc.title.toLowerCase().includes(q)
      );
  }, [query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900">
            Community Policies & SOP Wiki
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Unified searchable handbook covering Rules & Regulations, Pool Safety, Committee
            Procedures, and Assembly Debate Rules.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SOP (e.g. towel, 14-day, CIN, proxy)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Sticky Table of Contents */}
        <aside className="lg:col-span-3 lg:sticky lg:top-6 bg-white rounded-2xl border border-stone-200 p-4 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 px-2 pb-1">
            Table of Contents
          </div>
          {filteredDocs.map((doc) => (
            <a
              key={doc.id}
              href={`#sop-${doc.id}`}
              className="flex items-start gap-2 px-2.5 py-2 rounded-xl hover:bg-amber-50 text-xs font-semibold text-stone-800 transition-colors"
            >
              <BookOpen size={14} className="text-amber-600 shrink-0 mt-0.5" />
              <span>{doc.title}</span>
            </a>
          ))}
        </aside>

        {/* Unified SOP Content */}
        <div className="lg:col-span-9 space-y-6">
          {filteredDocs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
              No matching clauses found for “{query}”.
            </div>
          ) : (
            filteredDocs.map((doc) => (
              <section
                key={doc.id}
                id={`sop-${doc.id}`}
                className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-4 scroll-mt-6"
              >
                <div className="pb-4 border-b border-stone-200">
                  <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-stone-900">
                    {doc.title}
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">{doc.summary}</p>
                </div>

                <div className="space-y-3 text-sm text-stone-800 leading-relaxed">
                  {doc.paragraphs.map((p, idx) =>
                    isHeading(p) ? (
                      <h3
                        key={idx}
                        className="font-serif-display font-semibold text-stone-900 text-base pt-3"
                      >
                        {p}
                      </h3>
                    ) : (
                      <p key={idx}>{p}</p>
                    )
                  )}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
