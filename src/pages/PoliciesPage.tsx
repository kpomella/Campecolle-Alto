import React, { useMemo, useState } from 'react';
import { BookOpen, Download, Search } from 'lucide-react';
import policiesRaw from '../data/policies.json';

interface PolicyDoc {
  id: string;
  title: string;
  summary: string;
  pdfUrl: string | null;
  paragraphs: string[];
}

const policies = policiesRaw as PolicyDoc[];

export const PoliciesPage: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(policies[0]?.id || '');
  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const hits: { docId: string; docTitle: string; text: string }[] = [];
    for (const doc of policies) {
      for (const p of doc.paragraphs) {
        if (p.toLowerCase().includes(q)) {
          hits.push({ docId: doc.id, docTitle: doc.title, text: p });
        }
      }
    }
    return hits;
  }, [query]);

  const activeDoc = policies.find((d) => d.id === selectedId) || policies[0];

  const isHeading = (line: string) =>
    line.startsWith('SECTION ') ||
    line.startsWith('Article ') ||
    line.startsWith('Part ') ||
    line.startsWith('CAMPECOLLE ALTO') ||
    line.startsWith('CONDOMINIUM RULES') ||
    /^\d+\.\s+[A-Z]/.test(line);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900">
            2027 Policy & Procedure Suite
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Search across all 7 governance documents, rules, pool etiquette, and procedures.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rules (e.g. towel, 14-day, CIN)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {searchResults ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-stone-900">
              Search Results ({searchResults.length}) for “{query}”
            </h2>
            <button
              onClick={() => setQuery('')}
              className="text-xs font-medium text-amber-700 hover:underline"
            >
              Clear search
            </button>
          </div>
          {searchResults.length === 0 ? (
            <p className="text-sm text-stone-500">No matching clauses found.</p>
          ) : (
            <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
              {searchResults.map((hit, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setSelectedId(hit.docId);
                    setQuery('');
                  }}
                  className="w-full text-left p-3.5 rounded-xl bg-stone-50 hover:bg-amber-50 border border-stone-200 transition-colors"
                >
                  <div className="text-xs font-semibold text-amber-700 mb-1">{hit.docTitle}</div>
                  <div className="text-sm text-stone-800">{hit.text}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Document Picker */}
          <div className="lg:col-span-4 space-y-2">
            {policies.map((doc) => (
              <button
                key={doc.id}
                onClick={() => setSelectedId(doc.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                  doc.id === activeDoc?.id
                    ? 'bg-amber-50 border-amber-500 text-stone-900 shadow-xs'
                    : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <BookOpen
                    size={16}
                    className={`mt-0.5 shrink-0 ${
                      doc.id === activeDoc?.id ? 'text-amber-600' : 'text-stone-400'
                    }`}
                  />
                  <div>
                    <div className="font-semibold text-sm leading-snug">{doc.title}</div>
                    <div className="text-xs text-stone-500 mt-0.5">{doc.summary}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Document Reader */}
          {activeDoc && (
            <div className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-stone-900">
                    {activeDoc.title}
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">{activeDoc.summary}</p>
                </div>
                {activeDoc.pdfUrl && (
                  <a
                    href={activeDoc.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
                  >
                    <Download size={14} />
                    <span>Download PDF</span>
                  </a>
                )}
              </div>

              <div className="space-y-3 text-sm text-stone-800 leading-relaxed max-h-[70vh] overflow-y-auto pr-2">
                {activeDoc.paragraphs.map((p, idx) =>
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
            </div>
          )}
        </div>
      )}
    </div>
  );
};
