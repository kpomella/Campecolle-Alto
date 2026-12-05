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
import {
  AlertCircle,
  Camera,
  Clock,
  FileText,
  Plus,
  Search,
  ThumbsDown,
  ThumbsUp,
  Wrench,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import {
  CommitteeVote,
  MaintenanceTicket,
  ProcurementTier,
  TicketQuote,
  TicketStatus,
} from '../types';
import { uploadPhotos } from '../utils/upload';
import { sendNewTicketAlert } from '../utils/notifications';

const TIER_INFO: Record<ProcurementTier, { label: string; rule: string }> = {
  minor: { label: 'Minor Works (< €500)', rule: '1 quote · Fast-track Committee sign-off' },
  standard: { label: 'Standard (€500 – €2,500)', rule: 'Min 2 competitive quotes + 1-page SOW' },
  major: { label: 'Major Capital (> €2,500)', rule: 'Min 3 competitive quotes · General Assembly' },
  emergency: { label: 'Emergency Triage (≤ €1,000)', rule: 'Immediate stabilization authorized on the spot' },
};

function recommendProcurementTier(
  title: string,
  location: string,
  description: string
): ProcurementTier {
  const text = `${title} ${location} ${description}`.toLowerCase();
  if (
    /\b(emergency|urgent|flood|flooding|burst|gas leak|propane|fire|smoke|spark|sparking|fallen tree|collapse|hazard|no water|no power|septic overflow|stuck open|broken glass|storm damage)\b/.test(
      text
    )
  ) {
    return 'emergency';
  }
  if (
    /\b(resurface|repave|asphalt|retaining wall|structural|roof replacement|replace roof|pool heater replacement|septic replacement|excavat|renovation|major capital|rebuild)\b/.test(
      text
    )
  ) {
    return 'major';
  }
  if (
    /\b(motor|pump|filter|heater|autoclave|camera|gutter|drain|drainage|tree removal|pruning|pressure wash|paint|tile|fence|electrical|plumbing|photocell|gate|valve|leak)\b/.test(
      text
    )
  ) {
    return 'standard';
  }
  return 'minor';
}

function daysRemaining(slaDueDate?: string): number | null {
  if (!slaDueDate) return null;
  const diff = new Date(slaDueDate).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export const TicketsPage: React.FC = () => {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [statusTab, setStatusTab] = useState<'open' | 'vote' | 'closed' | 'all'>('open');
  const [searchQuery, setSearchQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);

  // New ticket form
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photoFiles, setPhotoFiles] = useState<FileList | null>(null);
  const [saving, setSaving] = useState(false);

  const recommendedTier = recommendProcurementTier(title, location, description);

  // Quote modal state
  const [quoteTicketId, setQuoteTicketId] = useState<string | null>(null);
  const [vendorName, setVendorName] = useState('');
  const [amountEur, setAmountEur] = useState('');
  const [englishSummary, setEnglishSummary] = useState('');

  const isStaffOrCommittee =
    profile?.role === 'property_manager' ||
    profile?.role === 'committee' ||
    profile?.role === 'administrator';
  const isCommittee = profile?.role === 'committee';

  const PAGE_SIZE = 20;

  const loadTickets = async (append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const constraints = [
        orderBy('createdAt', 'desc'),
        ...(append && lastDoc ? [startAfter(lastDoc)] : []),
        limit(PAGE_SIZE),
      ];
      const q = query(collection(db, 'tickets'), ...constraints);
      const snap = await getDocs(q);
      const batch = snap.docs.map((d) => ({ id: d.id, ...d.data() } as MaintenanceTicket));
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === PAGE_SIZE);
      if (append) {
        setTickets((prev) => {
          const ids = new Set(prev.map((x) => x.id));
          return [...prev, ...batch.filter((b) => !ids.has(b.id))];
        });
      } else {
        setTickets(batch);
      }
    } catch (err) {
      console.error('Error loading tickets:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadTickets(false);
  }, []);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((tk) => {
      if (statusTab === 'open' && (tk.status === 'completed' || tk.status === 'rejected')) {
        return false;
      }
      if (statusTab === 'vote' && tk.status !== 'awaiting_committee_vote') {
        return false;
      }
      if (statusTab === 'closed' && tk.status !== 'completed' && tk.status !== 'rejected') {
        return false;
      }
      if (q) {
        const hay = `${tk.title} ${tk.location} ${tk.description} ${tk.reporterName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, statusTab, searchQuery]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const photoUrls = photoFiles ? await uploadPhotos('tickets', photoFiles) : [];
      const now = new Date().toISOString();
      const payload: Omit<MaintenanceTicket, 'id'> = {
        title: title.trim(),
        location: location.trim(),
        description: description.trim(),
        unitNumber: profile.unitNumber,
        reporterUid: profile.uid,
        reporterName: profile.displayName,
        status: 'submitted',
        tier: recommendedTier,
        photoUrls,
        quotes: [],
        votes: [],
        contractorFollowUps: 0,
        createdAt: now,
        updatedAt: now,
      };
      const refDoc = await addDoc(collection(db, 'tickets'), payload);
      const created: MaintenanceTicket = { id: refDoc.id, ...payload };
      setTickets((prev) => [created, ...prev]);
      setCreating(false);
      setTitle('');
      setLocation('');
      setDescription('');
      setPhotoFiles(null);
      try {
        const res = await sendNewTicketAlert(created);
        if (res.sent) {
          setAlertBanner(
            `Ticket submitted! Email alert sent to Property Manager, HOA Administrator & Committee (${res.recipientCount} recipients).`
          );
        }
      } catch (emailErr) {
        console.error('Ticket email alert failed:', emailErr);
      }
    } catch (err) {
      alert('Failed to submit ticket.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const updateTicketField = async (id: string, patch: Partial<MaintenanceTicket>) => {
    const updated = { ...patch, updatedAt: new Date().toISOString() };
    await updateDoc(doc(db, 'tickets', id), updated);
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, ...updated } : t)));
  };

  const handleAddQuote = async (e: React.FormEvent, ticket: MaintenanceTicket) => {
    e.preventDefault();
    const newQuote: TicketQuote = {
      id: `${Date.now()}`,
      vendorName: vendorName.trim(),
      amountEur: Number(amountEur) || 0,
      englishSummary: englishSummary.trim(),
      submittedAt: new Date().toISOString(),
    };
    const slaDue =
      ticket.slaDueDate ||
      new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    await updateTicketField(ticket.id, {
      quotes: [...ticket.quotes, newQuote],
      quoteSubmittedAt: ticket.quoteSubmittedAt || new Date().toISOString(),
      slaDueDate: slaDue,
      status: 'awaiting_committee_vote',
    });
    setQuoteTicketId(null);
    setVendorName('');
    setAmountEur('');
    setEnglishSummary('');
  };

  const handleVote = async (ticket: MaintenanceTicket, decision: 'approve' | 'reject') => {
    if (!profile) return;
    const filtered = ticket.votes.filter((v) => v.uid !== profile.uid);
    const vote: CommitteeVote = {
      uid: profile.uid,
      voterName: profile.displayName,
      decision,
      votedAt: new Date().toISOString(),
    };
    const nextVotes = [...filtered, vote];
    const approvals = nextVotes.filter((v) => v.decision === 'approve').length;
    const nextStatus: TicketStatus =
      approvals >= 2 ? 'approved' : ticket.status;
    await updateTicketField(ticket.id, { votes: nextVotes, status: nextStatus });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900">
            Neighborhood Work Tickets & 14-Day SLA
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Common-area maintenance with the Property Manager · Article 26 procurement tiers &
            Committee voting.
          </p>
        </div>
        <button
          onClick={() => setCreating(!creating)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
        >
          <Plus size={16} />
          <span>{creating ? 'Cancel' : 'New Common-Area Ticket'}</span>
        </button>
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
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <strong>Scope Reminder (Article 25):</strong> Tickets here are for{' '}
            <em>common property & shared infrastructure</em> only. Private interior repairs or
            private gardens are arranged independently.
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Issue Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Front gate photocell intermittent"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Location</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Main Driveway / Pool Pump Room"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened, safety impact, or urgency..."
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          {(title.trim() || description.trim()) && (
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-stone-600">
                Auto-recommended Article 26 tier (adjusted by Property Manager if needed):
              </span>
              <span className="px-2.5 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-900">
                {TIER_INFO[recommendedTier].label}
              </span>
            </div>
          )}

          <div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-medium text-stone-700 cursor-pointer">
              <Camera size={15} />
              <span>
                {photoFiles && photoFiles.length > 0
                  ? `${photoFiles.length} photo(s) selected`
                  : 'Attach Photos (optional)'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => setPhotoFiles(e.target.files)}
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-semibold text-sm"
            >
              {saving ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      )}

      {!loading && tickets.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200 p-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['open', 'Open / Active'],
                ['vote', 'Awaiting Vote'],
                ['closed', 'Completed / Closed'],
                ['all', 'All'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setStatusTab(key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  statusTab === key
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-300 hover:border-amber-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tickets..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-stone-300 bg-stone-50 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-sm text-stone-500">Loading tickets...</div>
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
          <Wrench className="mx-auto text-stone-400" size={32} />
          <div className="font-semibold text-stone-800">
            {tickets.length === 0 ? 'No active work tickets' : 'No tickets match this filter'}
          </div>
          <p className="text-sm text-stone-500">
            {tickets.length === 0
              ? 'Submit a common-area maintenance ticket to collaborate with the Property Manager and the Committee.'
              : 'Try switching tabs or clearing your search.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTickets.map((tk) => {
            const slaDays = daysRemaining(tk.slaDueDate);
            return (
              <div
                key={tk.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-800 uppercase">
                        {tk.status.replace(/_/g, ' ')}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-900">
                        {TIER_INFO[tk.tier]?.label}
                      </span>
                      {tk.status === 'awaiting_committee_vote' && slaDays !== null && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            slaDays <= 3
                              ? 'bg-red-100 text-red-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          <Clock size={12} />
                          <span>
                            {slaDays >= 0
                              ? `${slaDays}d left in 14-day SLA`
                              : `SLA overdue by ${Math.abs(slaDays)}d`}
                          </span>
                        </span>
                      )}
                    </div>
                    <h2 className="font-serif-display text-lg font-bold text-stone-900 mt-2">
                      {tk.title}
                    </h2>
                    <div className="text-xs text-stone-500">
                      Location: {tk.location} · Reported by {tk.reporterName}
                      {tk.unitNumber ? ` (Unit #${tk.unitNumber})` : ''} ·{' '}
                      {tk.createdAt.slice(0, 10)}
                    </div>
                  </div>

                  {isStaffOrCommittee && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={tk.tier}
                        onChange={(e) =>
                          updateTicketField(tk.id, { tier: e.target.value as ProcurementTier })
                        }
                        aria-label="Procurement Tier"
                        className="px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs font-medium bg-stone-50"
                      >
                        {(Object.keys(TIER_INFO) as ProcurementTier[]).map((k) => (
                          <option key={k} value={k}>
                            {TIER_INFO[k].label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={tk.status}
                        onChange={(e) =>
                          updateTicketField(tk.id, { status: e.target.value as TicketStatus })
                        }
                        aria-label="Ticket Status"
                        className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-medium bg-stone-50"
                      >
                        <option value="submitted">Submitted</option>
                        <option value="triaged">Triaged by Property Manager</option>
                        <option value="awaiting_committee_vote">Awaiting Committee Vote</option>
                        <option value="approved">Approved</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>
                  )}
                </div>

                <p className="text-sm text-stone-700">{tk.description}</p>

                {tk.photoUrls?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {tk.photoUrls.map((url, idx) => (
                      <a key={idx} href={url} target="_blank" rel="noreferrer">
                        <img
                          src={url}
                          alt="Ticket"
                          className="w-20 h-20 object-cover rounded-xl border border-stone-200"
                        />
                      </a>
                    ))}
                  </div>
                )}

                {/* Property Manager Status Note & Contractor Follow-ups */}
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-stone-800">
                      Property Manager Status Note:{' '}
                    </span>
                    <span className="text-stone-600">
                      {tk.tonyStatusNote || 'Pending inspection / triage.'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-medium ${
                        tk.contractorFollowUps >= 2 ? 'text-red-700' : 'text-stone-600'
                      }`}
                    >
                      Contractor follow-ups: {tk.contractorFollowUps}/2
                    </span>
                    {isStaffOrCommittee && (
                      <button
                        onClick={() =>
                          updateTicketField(tk.id, {
                            contractorFollowUps: tk.contractorFollowUps + 1,
                          })
                        }
                        className="px-2.5 py-1 rounded bg-white border border-stone-300 hover:bg-stone-100 font-medium"
                      >
                        +1 Follow-up
                      </button>
                    )}
                  </div>
                </div>

                {/* Quotes (Preventivi) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-700 uppercase tracking-wide flex items-center gap-1.5">
                      <FileText size={14} />
                      <span>Quotes / Preventivi ({tk.quotes.length})</span>
                    </span>
                    {isStaffOrCommittee && (
                      <button
                        onClick={() =>
                          setQuoteTicketId(quoteTicketId === tk.id ? null : tk.id)
                        }
                        className="text-xs font-semibold text-amber-700 hover:underline"
                      >
                        + Attach Quote
                      </button>
                    )}
                  </div>

                  {quoteTicketId === tk.id && (
                    <form
                      onSubmit={(e) => handleAddQuote(e, tk)}
                      className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3"
                    >
                      <div className="grid sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={vendorName}
                          onChange={(e) => setVendorName(e.target.value)}
                          placeholder="Vendor / Contractor Name"
                          className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
                        />
                        <input
                          type="number"
                          required
                          min="0"
                          step="0.01"
                          value={amountEur}
                          onChange={(e) => setAmountEur(e.target.value)}
                          placeholder="Amount (€)"
                          className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
                        />
                      </div>
                      <input
                        type="text"
                        required
                        value={englishSummary}
                        onChange={(e) => setEnglishSummary(e.target.value)}
                        placeholder="Brief English summary of scope (Article 26)"
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
                      />
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold"
                      >
                        Save Quote & Start 14-Day SLA
                      </button>
                    </form>
                  )}

                  {tk.quotes.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {tk.quotes.map((q) => (
                        <div
                          key={q.id}
                          className="p-3 rounded-xl border border-stone-200 bg-stone-50 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-semibold text-stone-900">
                            <span>{q.vendorName}</span>
                            <span className="text-amber-700">€{q.amountEur.toFixed(2)}</span>
                          </div>
                          <p className="text-stone-600">{q.englishSummary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Committee Voting */}
                {tk.quotes.length > 0 && (
                  <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-stone-600">
                      <AlertCircle size={14} className="text-amber-600" />
                      <span>
                        Committee Votes:{' '}
                        {tk.votes.filter((v) => v.decision === 'approve').length} Approve /{' '}
                        {tk.votes.filter((v) => v.decision === 'reject').length} Reject
                      </span>
                    </div>
                    {isCommittee && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleVote(tk, 'approve')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                        >
                          <ThumbsUp size={13} />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => handleVote(tk, 'reject')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold"
                        >
                          <ThumbsDown size={13} />
                          <span>Reject</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {hasMore && (
            <div className="text-center pt-2">
              <button
                onClick={() => loadTickets(true)}
                disabled={loadingMore}
                className="px-5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-stone-700"
              >
                {loadingMore ? 'Loading older tickets...' : 'Load Older Tickets'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
