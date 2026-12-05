import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  DocumentSnapshot,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  updateDoc,
} from 'firebase/firestore';
import { CalendarDays, MessageSquarePlus, Plus, UserCheck, Video } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MeetingRecord, MeetingType } from '../types';
import { sendMeetingScheduledAlert } from '../utils/notifications';

export const MeetingsPage: React.FC = () => {
  const { profile } = useAuth();
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [timeTab, setTimeTab] = useState<'upcoming' | 'past' | 'all'>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [creating, setCreating] = useState(false);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);

  // Create meeting form
  const [title, setTitle] = useState('');
  const [meetingType, setMeetingType] = useState<MeetingType>('committee_quarterly');
  const [dateTime, setDateTime] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const [agendaText, setAgendaText] = useState('');

  // Question / Proxy inputs per meeting
  const [questionInputs, setQuestionInputs] = useState<Record<string, string>>({});
  const [proxyToInputs, setProxyToInputs] = useState<Record<string, string>>({});

  const canManage = profile?.role === 'committee' || profile?.role === 'administrator';
  const isStaffOrCommittee =
    profile?.role === 'committee' ||
    profile?.role === 'administrator' ||
    profile?.role === 'property_manager';

  const PAGE_SIZE = 12;

  const loadMeetings = async (append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const constraints = [
        orderBy('dateTime', 'desc'),
        ...(append && lastDoc ? [startAfter(lastDoc)] : []),
        limit(PAGE_SIZE),
      ];
      const q = query(collection(db, 'meetings'), ...constraints);
      const snap = await getDocs(q);
      const batch = snap.docs.map((d) => ({ id: d.id, ...d.data() } as MeetingRecord));
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === PAGE_SIZE);
      if (append) {
        setMeetings((prev) => {
          const ids = new Set(prev.map((x) => x.id));
          return [...prev, ...batch.filter((b) => !ids.has(b.id))];
        });
      } else {
        setMeetings(batch);
      }
    } catch (err) {
      console.error('Error loading meetings:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadMeetings(false);
  }, []);

  const availableYears = useMemo(() => {
    const yrs = new Set<string>();
    for (const m of meetings) {
      const y = (m.dateTime || '').slice(0, 4);
      if (y) yrs.add(y);
    }
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [meetings]);

  const filteredMeetings = useMemo(() => {
    const nowIso = new Date().toISOString().slice(0, 16);
    return meetings.filter((m) => {
      const yr = (m.dateTime || '').slice(0, 4);
      if (yearFilter !== 'all' && yr !== yearFilter) return false;
      if (timeTab === 'upcoming' && m.dateTime < nowIso) return false;
      if (timeTab === 'past' && m.dateTime >= nowIso) return false;
      return true;
    });
  }, [meetings, timeTab, yearFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Omit<MeetingRecord, 'id'> = {
      title: title.trim(),
      meetingType,
      dateTime,
      ...(videoLink.trim() ? { videoLink: videoLink.trim() } : {}),
      agendaItems: agendaText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      budgetQuestions: [],
      proxies: [],
      createdAt: new Date().toISOString(),
    };
    const refDoc = await addDoc(collection(db, 'meetings'), payload);
    const created: MeetingRecord = { id: refDoc.id, ...payload };
    setMeetings((prev) => [created, ...prev]);
    setCreating(false);
    setTitle('');
    setDateTime('');
    setVideoLink('');
    setAgendaText('');
    try {
      const res = await sendMeetingScheduledAlert(created);
      if (res.sent) {
        const groupLabel =
          res.audience === 'staff'
            ? 'Committee, Property Manager & HOA Administrator'
            : 'community members';
        setAlertBanner(
          `Meeting scheduled! Email alert sent to ${res.recipientCount} ${groupLabel}.`
        );
      }
    } catch (emailErr) {
      console.error('Meeting email alert failed:', emailErr);
    }
  };

  const handleAddBudgetQuestion = async (m: MeetingRecord) => {
    if (!profile) return;
    const text = (questionInputs[m.id] || '').trim();
    if (!text) return;
    const next = [
      ...(m.budgetQuestions || []),
      {
        id: `${Date.now()}`,
        authorName: profile.displayName,
        unitNumber: profile.unitNumber,
        question: text,
        createdAt: new Date().toISOString(),
      },
    ];
    await updateDoc(doc(db, 'meetings', m.id), { budgetQuestions: next });
    setMeetings((prev) => prev.map((x) => (x.id === m.id ? { ...x, budgetQuestions: next } : x)));
    setQuestionInputs((prev) => ({ ...prev, [m.id]: '' }));
  };

  const handleSubmitProxy = async (m: MeetingRecord) => {
    if (!profile || !profile.unitNumber) {
      alert('Only Unit Owners (Units 1–14) can submit a proxy (delega).');
      return;
    }
    const toOwner = (proxyToInputs[m.id] || '').trim();
    if (!toOwner) return;
    const next = [
      ...(m.proxies || []).filter((p) => p.fromUnit !== profile.unitNumber),
      {
        id: `${Date.now()}`,
        fromUnit: profile.unitNumber,
        fromOwner: profile.displayName,
        toOwner,
        submittedAt: new Date().toISOString(),
      },
    ];
    await updateDoc(doc(db, 'meetings', m.id), { proxies: next });
    setMeetings((prev) => prev.map((x) => (x.id === m.id ? { ...x, proxies: next } : x)));
    setProxyToInputs((prev) => ({ ...prev, [m.id]: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900">
            Meetings, Budget Q&A & Proxies (Delega)
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            55-minute Quarterly Committee check-ins & Semi-Annual Hybrid Assemblies (Article 14 &
            67 Disp. Att. c.c.).
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => setCreating(!creating)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
          >
            <Plus size={16} />
            <span>{creating ? 'Cancel' : 'Schedule Meeting'}</span>
          </button>
        )}
      </div>

      {alertBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
          {alertBanner}
        </div>
      )}

      {creating && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs"
        >
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Meeting Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Spring Pre-Season Assembly"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Type</label>
              <select
                value={meetingType}
                onChange={(e) => setMeetingType(e.target.value as MeetingType)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
              >
                <option value="committee_quarterly">Quarterly Committee (55 min)</option>
                <option value="assembly_semi_annual">Semi-Annual General Assembly</option>
                <option value="emergency_triage">Ad-Hoc / Emergency Triage</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Date & Time (CET)
              </label>
              <input
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Video Link (optional)
            </label>
            <input
              type="url"
              value={videoLink}
              onChange={(e) => setVideoLink(e.target.value)}
              placeholder="https://meet.google.com/..."
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Agenda Items (one per line)
            </label>
            <textarea
              rows={3}
              value={agendaText}
              onChange={(e) => setAgendaText(e.target.value)}
              placeholder={'1. Pool opening & safety audit\n2. Budget Q&A review\n3. Open quotes'}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm"
            >
              Publish Meeting
            </button>
          </div>
        </form>
      )}

      {!loading && meetings.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200 p-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All Meetings'],
                ['upcoming', 'Upcoming'],
                ['past', 'Past'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTimeTab(key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  timeTab === key
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-300 hover:border-amber-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-stone-500 mr-1">Year:</span>
            <button
              onClick={() => setYearFilter('all')}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                yearFilter === 'all'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-stone-700 border-stone-300 hover:border-amber-500'
              }`}
            >
              All
            </button>
            {availableYears.map((yr) => (
              <button
                key={yr}
                onClick={() => setYearFilter(yr)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  yearFilter === yr
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white text-stone-700 border-stone-300 hover:border-amber-500'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-sm text-stone-500">Loading meetings...</div>
      ) : filteredMeetings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
          <CalendarDays className="mx-auto text-stone-400" size={32} />
          <div className="font-semibold text-stone-800">
            {meetings.length === 0 ? 'No meetings scheduled yet' : 'No meetings match this filter'}
          </div>
          <p className="text-sm text-stone-500">
            {meetings.length === 0
              ? 'Committee or HOA Administrator can schedule Quarterly Check-ins and General Assemblies here.'
              : 'Try switching between Upcoming, Past, or All Meetings.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredMeetings.map((m) => {
            const isCommitteeMeeting = m.meetingType === 'committee_quarterly';
            const canParticipateInMeeting = !isCommitteeMeeting || isStaffOrCommittee;
            return (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 uppercase">
                        {m.meetingType.replace(/_/g, ' ')}
                      </span>
                      {isCommitteeMeeting && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-900 text-amber-300">
                          Committee &amp; Staff Only
                        </span>
                      )}
                    </div>
                    <h2 className="font-serif-display text-xl font-bold text-stone-900 mt-1.5">
                      {m.title}
                    </h2>
                    <div className="text-xs text-stone-500 mt-0.5">
                      {m.dateTime.replace('T', ' ')} CET
                    </div>
                  </div>
                  {m.videoLink && canParticipateInMeeting && (
                    <a
                      href={m.videoLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                    >
                      <Video size={15} />
                      <span>Join Video Call</span>
                    </a>
                  )}
                </div>

                {m.agendaItems.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-stone-700 uppercase tracking-wide mb-2">
                      Agenda
                    </h3>
                    <ul className="list-disc list-inside text-sm text-stone-700 space-y-1">
                      {m.agendaItems.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {canParticipateInMeeting ? (
                  <>
                    {/* Advance Budget Q&A */}
                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-stone-800 uppercase tracking-wide">
                        <MessageSquarePlus size={15} className="text-amber-600" />
                        <span>Advance Budget Questions (Due 5 Business Days Prior)</span>
                      </div>
                      {m.budgetQuestions && m.budgetQuestions.length > 0 && (
                        <div className="space-y-2">
                          {m.budgetQuestions.map((q) => (
                            <div key={q.id} className="p-2.5 rounded-lg bg-white border border-stone-200 text-xs">
                              <div className="font-semibold text-stone-900">
                                {q.authorName} {q.unitNumber ? `(Unit #${q.unitNumber})` : ''}:
                              </div>
                              <div className="text-stone-700 mt-0.5">{q.question}</div>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={questionInputs[m.id] || ''}
                          onChange={(e) =>
                            setQuestionInputs((prev) => ({ ...prev, [m.id]: e.target.value }))
                          }
                          placeholder="Submit a written question ahead of the call..."
                          className="flex-1 px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs"
                        />
                        <button
                          onClick={() => handleAddBudgetQuestion(m)}
                          className="w-full sm:w-auto px-3.5 py-2 rounded-lg bg-stone-900 text-white text-xs font-semibold"
                        >
                          Submit
                        </button>
                      </div>
                    </div>

                    {/* Proxy (Delega) */}
                    <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-amber-950 uppercase tracking-wide">
                        <UserCheck size={15} className="text-amber-700" />
                        <span>Digital Proxy / Delega (Article 67 Disp. Att. c.c.)</span>
                      </div>
                      {m.proxies && m.proxies.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {m.proxies.map((p) => (
                            <span
                              key={p.id}
                              className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-xs text-stone-800"
                            >
                              Unit #{p.fromUnit} ({p.fromOwner}) → <strong>{p.toOwner}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={proxyToInputs[m.id] || ''}
                          onChange={(e) =>
                            setProxyToInputs((prev) => ({ ...prev, [m.id]: e.target.value }))
                          }
                          placeholder="Delegate my unit's vote to (Full Name)..."
                          className="flex-1 px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs"
                        />
                        <button
                          onClick={() => handleSubmitProxy(m)}
                          className="w-full sm:w-auto px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold"
                        >
                          Register Delega
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-600">
                    This is a working session for the Committee, Property Manager, and HOA
                    Administrator. Meeting minutes and decisions are shared with all owners
                    following the session.
                  </div>
                )}
              </div>
            );
          })}

          {hasMore && (
            <div className="text-center pt-2">
              <button
                onClick={() => loadMeetings(true)}
                disabled={loadingMore}
                className="px-5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-stone-700"
              >
                {loadingMore ? 'Loading older meetings...' : 'Load Older Meetings'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
