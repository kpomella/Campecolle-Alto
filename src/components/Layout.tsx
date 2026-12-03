import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileWarning,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PolicyChatPopup } from './PolicyChatPopup';

export const Layout: React.FC = () => {
  const { profile, lang, setLang, t, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const canManageUsers = profile?.role === 'committee' || profile?.role === 'administrator';

  const navItems = [
    { to: '/', label: t.nav.dashboard, icon: Home, end: true },
    { to: '/policies', label: t.nav.policies, icon: BookOpen },
    { to: '/inspections', label: t.nav.inspections, icon: ClipboardCheck },
    { to: '/tickets', label: t.nav.tickets, icon: Wrench },
    { to: '/fines', label: t.nav.fines, icon: FileWarning },
    { to: '/meetings', label: t.nav.meetings, icon: CalendarDays },
    { to: '/guest-rules', label: t.nav.guestRules, icon: Sparkles },
    { to: '/help', label: t.nav.help, icon: HelpCircle },
    ...(canManageUsers ? [{ to: '/admin/users', label: t.nav.admin, icon: Users }] : []),
  ];

  const roleLabel = profile ? t.roles[profile.role] : '';

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-stone-50 text-stone-900">
      {/* Mobile Header */}
      <header className="no-print md:hidden flex items-center justify-between px-4 py-3 bg-stone-900 text-stone-50 sticky top-0 z-30">
        <Link to="/" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-amber-600 flex items-center justify-center font-serif-display font-bold text-white">
            CA
          </span>
          <div>
            <div className="font-serif-display font-semibold leading-tight">{t.appName}</div>
            <div className="text-[11px] text-stone-400">Umbertide (PG)</div>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLang(lang === 'en' ? 'it' : 'en')}
            className="px-2.5 py-1 rounded bg-stone-800 text-xs font-semibold border border-stone-700"
          >
            {lang.toUpperCase()}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg hover:bg-stone-800"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`no-print ${
          mobileOpen ? 'fixed inset-0 z-20 pt-16' : 'hidden'
        } md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-stone-900 text-stone-100`}
      >
        <div className="hidden md:flex items-center justify-between px-5 py-5 border-b border-stone-800">
          <Link to="/" className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-amber-600 flex items-center justify-center font-serif-display font-bold text-white text-lg">
              CA
            </span>
            <div>
              <div className="font-serif-display font-semibold text-base leading-tight">{t.appName}</div>
              <div className="text-xs text-stone-400">Umbertide (PG)</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                  }`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-800 space-y-3">
          <div className="hidden md:flex items-center justify-between">
            <span className="text-xs text-stone-400">Language / Lingua</span>
            <div className="flex rounded-md overflow-hidden border border-stone-700 text-xs">
              <button
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 font-medium ${
                  lang === 'en' ? 'bg-amber-600 text-white' : 'bg-stone-800 text-stone-300'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLang('it')}
                className={`px-2.5 py-1 font-medium ${
                  lang === 'it' ? 'bg-amber-600 text-white' : 'bg-stone-800 text-stone-300'
                }`}
              >
                IT
              </button>
            </div>
          </div>

          {profile && (
            <div className="bg-stone-800/70 rounded-lg p-3 text-xs space-y-1">
              <div className="font-semibold text-stone-100 truncate">{profile.displayName}</div>
              <div className="flex items-center gap-1.5 text-amber-400">
                <ShieldCheck size={13} />
                <span>{roleLabel}</span>
              </div>
              {profile.unitNumber && (
                <div className="text-stone-400">Unit #{profile.unitNumber}</div>
              )}
            </div>
          )}

          <button
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm font-medium transition-colors"
          >
            <LogOut size={16} />
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-64">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Outlet />
        </div>
      </main>
      <PolicyChatPopup />
    </div>
  );
};
