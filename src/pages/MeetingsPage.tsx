import React, { useEffect, useState } from 'react';
import { addDoc, collection, doc, getDocs, orderBy, query, updateDoc } from 'firebase/firestore';
import { CalendarDays, MessageSquarePlus, Plus, UserCheck, Video } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MeetingRecord, MeetingType } from '../types';

export const MeetingsPage: React.FC = () => {
  const { profile } = useAuth();
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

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

  const loadMeetings = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'meetings'), orderBy('dateTime', 'desc'));
      const snap = await getDocs(q);
      setMeetings(snap.docs.map((d) => ({ id: d.id, ...d.data() } as MeetingRecord)));
    } catch (err) {
      console.error('Error loading meetings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeetings();
  }, []);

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
    setMeetings((prev) => [{ id: refDoc.id, ...payload }, ...prev]);
    setCreating(false);
    setTitle('');
    setDateTime('');
    setVideoLink('');
    setAgendaText('');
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

      {loading ? (
        <div className="text-sm text-stone-500">Loading meetings...</div>
      ) : meetings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
          <CalendarDays className="mx-auto text-stone-400" size={32} />
          <div className="font-semibold text-stone-800">No meetings scheduled yet</div>
          <p className="text-sm text-stone-500">
            Committee or HOA Administrator can schedule Quarterly Check-ins and General Assemblies
            here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {meetings.map((m) => (
            <div
              key={m.id}
              className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 uppercase">
                    {m.meetingType.replace(/_/g, ' ')}
                  </span>
                  <h2 className="font-serif-display text-xl font-bold text-stone-900 mt-1.5">
                    {m.title}
                  </h2>
                  <div className="text-xs text-stone-500 mt-0.5">
                    {m.dateTime.replace('T', ' ')} CET
                  </div>
                </div>
                {m.videoLink && (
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
