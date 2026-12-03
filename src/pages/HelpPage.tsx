import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { HELP_GUIDE } from '../data/helpGuideData';
import { UserRole } from '../types';

const ROLE_ORDER: UserRole[] = [
  'owner',
  'committee',
  'property_manager',
  'administrator',
];

export const HelpPage: React.FC = () => {
  const { profile, lang } = useAuth();
  const content = HELP_GUIDE[lang];
  const [activeRole, setActiveRole] = useState<UserRole>(profile?.role || 'owner');

  useEffect(() => {
    if (profile?.role) {
      setActiveRole(profile.role);
    }
  }, [profile?.role]);

  const roleGuide = content.roles[activeRole];

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900">
            {content.pageTitle}
          </h1>
          <p className="text-sm text-stone-600 mt-1">{content.pageSubtitle}</p>
        </div>

        <button
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-sm font-medium text-stone-800 self-start"
        >
          <Printer size={16} />
          <span>{content.printBtn}</span>
        </button>
      </div>

      {/* Role Selector Tabs */}
      <div className="no-print grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {ROLE_ORDER.map((r) => {
          const item = content.roles[r];
          const isSelected = activeRole === r;
          const isMyRole = profile?.role === r;
          return (
            <button
              key={r}
              onClick={() => setActiveRole(r)}
              className={`text-left p-4 rounded-2xl border transition-all ${
                isSelected
                  ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                  : 'bg-white text-stone-800 border-stone-200 hover:border-amber-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm">{item.label}</span>
                {isMyRole && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isSelected
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {content.yourRoleBadge}
                  </span>
                )}
              </div>
              <p
                className={`text-xs mt-1.5 leading-relaxed ${
                  isSelected ? 'text-stone-300' : 'text-stone-500'
                }`}
              >
                {item.tagline}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Role Workflows */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-stone-900">
          <BookOpen size={20} className="text-amber-600" />
          <h2 className="font-serif-display text-xl font-bold">{roleGuide.label}</h2>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {roleGuide.workflows.map((wf) => (
            <div
              key={wf.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs print-break-inside-avoid"
            >
              <div className="space-y-3">
                <div>
                  <h3 className="font-serif-display font-bold text-base text-stone-900">
                    {wf.title}
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">{wf.summary}</p>
                </div>

                <ol className="space-y-2">
                  {wf.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-stone-700 leading-relaxed">
                      <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="no-print pt-3 border-t border-stone-100">
                <Link
                  to={wf.route}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800"
                >
                  <span>{wf.routeLabel}</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Role Permissions Matrix */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs print-break-inside-avoid">
        <div>
          <div className="flex items-center gap-2 text-stone-900">
            <ShieldCheck size={20} className="text-amber-600" />
            <h2 className="font-serif-display text-xl font-bold">{content.permissionsTitle}</h2>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">{content.permissionsSubtitle}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-600">
                <th className="py-2.5 pr-4 font-semibold">Feature</th>
                <th className="py-2.5 px-3 font-semibold">{content.roles.owner.label}</th>
                <th className="py-2.5 px-3 font-semibold">{content.roles.committee.label}</th>
                <th className="py-2.5 px-3 font-semibold">{content.roles.property_manager.label}</th>
                <th className="py-2.5 pl-3 font-semibold">{content.roles.administrator.label}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-800">
              {content.permissions.map((row, idx) => (
                <tr key={idx} className="hover:bg-stone-50">
                  <td className="py-2.5 pr-4 font-semibold text-stone-900">{row.feature}</td>
                  <td className="py-2.5 px-3">{row.owner}</td>
                  <td className="py-2.5 px-3">{row.committee}</td>
                  <td className="py-2.5 px-3">{row.property_manager}</td>
                  <td className="py-2.5 pl-3">{row.administrator}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Troubleshooting & FAQ */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs print-break-inside-avoid">
        <div className="flex items-center gap-2 text-stone-900">
          <HelpCircle size={20} className="text-amber-600" />
          <h2 className="font-serif-display text-xl font-bold">{content.faqTitle}</h2>
        </div>

        <div className="space-y-3">
          {content.faq.map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5"
            >
              <div className="flex items-start gap-2 font-semibold text-sm text-stone-900">
                <CheckCircle2 size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <span>{item.q}</span>
              </div>
              <p className="text-xs text-stone-700 leading-relaxed pl-6">{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
