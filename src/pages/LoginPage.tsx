import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HelpCircle, Lock, Mail, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { signIn, registerWithAllowlist } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'activate'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        await registerWithAllowlist(email, password, displayName);
      }
      navigate('/');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-600 text-white font-serif-display font-bold text-2xl flex items-center justify-center shadow-md">
            CA
          </div>
          <h1 className="font-serif-display text-3xl font-bold text-stone-900">Campecolle Alto</h1>
          <p className="text-sm text-stone-600">
            Community Portal · Località Molino Vitelli, Umbertide (PG)
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 space-y-5">
          <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl text-sm font-medium">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-lg transition-colors ${
                mode === 'login' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('activate');
                setError('');
              }}
              className={`py-2 rounded-lg transition-colors ${
                mode === 'activate' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
              }`}
            >
              First-Time Setup
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'activate' && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Full Name</label>
                <div className="relative">
                  <UserCheck
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                  />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Ken Pomella"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to Portal'
                : 'Activate Allowlisted Account'}
            </button>
          </form>
        </div>

        <Link
          to="/guest-rules"
          className="flex items-center justify-center gap-2 p-3.5 rounded-xl bg-white border border-stone-200 hover:border-amber-400 text-sm font-medium text-stone-800 shadow-xs transition-colors"
        >
          <Sparkles size={16} className="text-amber-600" />
          <span>Visiting Guest? View Pool Etiquette & House Rules (EN/IT)</span>
        </Link>

        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <span className="flex items-center gap-2">
              <HelpCircle size={15} className="text-amber-600" />
              <span>Need help signing in? First-Time Setup Guide</span>
            </span>
            <span>{showHelp ? '−' : '+'}</span>
          </button>
          {showHelp && (
            <div className="px-4 pb-4 text-xs text-stone-600 space-y-2 border-t border-stone-100 pt-3 leading-relaxed">
              <p>
                <strong>First time here?</strong> Switch to the <strong>First-Time Setup</strong>{' '}
                tab above, enter your Full Name, your pre-authorized email address, and choose a
                password (min 6 characters).
              </p>
              <p>
                <strong>Returning user?</strong> Use the <strong>Sign In</strong> tab with your
                email and password.
              </p>
              <p>
                <strong>Not on the allowlist?</strong> Ask a Committee member or Studio Fagnucci to
                add your email under <em>Units & Users</em>.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
