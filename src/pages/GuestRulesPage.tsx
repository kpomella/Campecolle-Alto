import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, LifeBuoy, PhoneCall, ShieldAlert, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const GuestRulesPage: React.FC = () => {
  const { lang, setLang, t, firebaseUser } = useAuth();
  const g = t.guest;

  return (
    <div className="min-h-screen bg-stone-50 py-8 px-4 print:min-h-0 print:bg-white print:py-0 print:px-0">
      <div className="max-w-3xl mx-auto space-y-6 print:max-w-none print:space-y-3">
        {/* Top bar */}
        <div className="no-print flex items-center justify-between">
          <div className="flex items-center gap-2">
            {firebaseUser ? (
              <Link
                to="/"
                className="text-sm font-medium text-amber-700 hover:text-amber-800 underline"
              >
                ← Back to Portal
              </Link>
            ) : (
              <Link
                to="/login"
                className="text-sm font-medium text-amber-700 hover:text-amber-800 underline"
              >
                {t.nav.signIn}
              </Link>
            )}
          </div>
          <div className="flex rounded-lg overflow-hidden border border-stone-300 text-xs bg-white shadow-sm">
            <button
              onClick={() => setLang('en')}
              className={`px-3 py-1.5 font-semibold ${
                lang === 'en' ? 'bg-amber-600 text-white' : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLang('it')}
              className={`px-3 py-1.5 font-semibold ${
                lang === 'it' ? 'bg-amber-600 text-white' : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              Italiano
            </button>
          </div>
        </div>

        {/* Hero Card */}
        <div className="bg-gradient-to-br from-stone-900 via-stone-800 to-[#354634] text-white rounded-2xl p-6 sm:p-8 shadow-md border border-amber-400/25 print:p-4 print:rounded-xl print:shadow-none">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-600/30 border border-amber-400/40 text-amber-300 text-xs font-medium mb-3 print:mb-1.5 print:text-[10px] print:py-0.5">
            {g.badge}
          </span>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold print:text-2xl">{g.title}</h1>
          <p className="text-stone-200/90 text-sm mt-1 print:text-xs print:mt-0.5">{g.subtitle}</p>
        </div>

        {/* Emergency & Season Cards */}
        <div className="grid sm:grid-cols-2 gap-4 print:grid-cols-2 print:gap-2.5">
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 space-y-2 print:p-3 print:space-y-1">
            <div className="flex items-center gap-2 text-red-800 font-semibold print:text-xs">
              <PhoneCall size={18} className="print:w-4 print:h-4" />
              <span>{g.emergencyTitle}</span>
            </div>
            <p className="text-sm text-red-900 leading-relaxed print:text-[11px] print:leading-snug">{g.emergencyBody}</p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-2 print:p-3 print:space-y-1">
            <div className="flex items-center gap-2 text-amber-900 font-semibold print:text-xs">
              <Sun size={18} className="print:w-4 print:h-4" />
              <span>{g.seasonTitle}</span>
            </div>
            <p className="text-sm text-amber-950 leading-relaxed print:text-[11px] print:leading-snug">{g.seasonBody}</p>
          </div>
        </div>

        {/* Rules List */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4 print:p-4 print:rounded-xl print:shadow-none print:space-y-2">
          <div className="flex items-center gap-2 text-stone-900 font-serif-display text-xl font-semibold print:text-lg">
            <LifeBuoy className="text-amber-600 print:w-4 print:h-4" size={22} />
            <h2>{g.rulesTitle}</h2>
          </div>

          <ul className="space-y-3 print:space-y-1.5">
            {g.rules.map((rule, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200/70 print:p-2 print:gap-2 print:rounded-lg"
              >
                <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 print:w-5 print:h-5 print:text-[10px]">
                  {idx + 1}
                </span>
                <span className="text-sm text-stone-800 leading-relaxed print:text-[11px] print:leading-snug">{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Print notice */}
        <div className="no-print text-center">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-sm font-medium text-stone-700"
          >
            <Clock size={16} />
            <span>{lang === 'en' ? 'Print for Unit / Pool House' : 'Stampa per Unità / Piscina'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
