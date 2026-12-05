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
  Bell,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Plus,
  Printer,
  Save,
  Send,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import {
  ChecklistStatus,
  InspectionItemReading,
  InspectionReportStatus,
  MonthlyInspection,
} from '../types';
import { DEFAULT_INFRASTRUCTURE_ITEMS, DEFAULT_POOL_ITEMS } from '../data/inspectionTemplate';
import { uploadPhotos } from '../utils/upload';
import { sendInspectionPublishedAlert } from '../utils/notifications';

function initItems(
  base: typeof DEFAULT_INFRASTRUCTURE_ITEMS
): InspectionItemReading[] {
  return base.map((item) => ({
    ...item,
    status: 'pass',
    reading: '',
    notes: '',
    photoUrls: [],
  }));
}

export const InspectionsPage: React.FC = () => {
  const { profile, lang, t } = useAuth();
  const c = t.checklist;

  const [reports, setReports] = useState<MonthlyInspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'issues' | 'drafts'>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingStatus, setEditingStatus] = useState<InspectionReportStatus>('draft');
  const [selectedReport, setSelectedReport] = useState<MonthlyInspection | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  // Form state
  const [reportingPeriod, setReportingPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [inspectionDate, setInspectionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [poolSeasonActive, setPoolSeasonActive] = useState(true);
  const [infraItems, setInfraItems] = useState<InspectionItemReading[]>(() =>
    initItems(DEFAULT_INFRASTRUCTURE_ITEMS)
  );
  const [poolItems, setPoolItems] = useState<InspectionItemReading[]>(() =>
    initItems(DEFAULT_POOL_ITEMS)
  );
  const [landscapingNotes, setLandscapingNotes] = useState('');
  const [contractorEscalations, setContractorEscalations] = useState('');
  const [summaryNotes, setSummaryNotes] = useState('');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canManage =
    profile?.role === 'property_manager' ||
    profile?.role === 'committee' ||
    profile?.role === 'administrator';

  const PAGE_SIZE = 12;

  const fetchReports = async (append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const constraints = [
        orderBy('inspectionDate', 'desc'),
        ...(append && lastDoc ? [startAfter(lastDoc)] : []),
        limit(PAGE_SIZE),
      ];
      const q = query(collection(db, 'inspections'), ...constraints);
      const snap = await getDocs(q);
      const batch = snap.docs
        .map((d) => {
          const data = d.data() as Omit<MonthlyInspection, 'id'>;
          return {
            id: d.id,
            ...data,
            status: data.status || 'published',
          } as MonthlyInspection;
        })
        .filter((rep) => canManage || rep.status === 'published');

      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === PAGE_SIZE);

      if (append) {
        setReports((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          return [...prev, ...batch.filter((b) => !existingIds.has(b.id))];
        });
      } else {
        setReports(batch);
        if (batch.length > 0 && !selectedReport) {
          setSelectedReport(batch[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load inspections:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchReports(false);
  }, [canManage]);

  const availableYears = useMemo(() => {
    const yrs = new Set<string>();
    for (const r of reports) {
      const y = (r.reportingPeriod || r.inspectionDate || '').slice(0, 4);
      if (y) yrs.add(y);
    }
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((rep) => {
      const yr = (rep.reportingPeriod || rep.inspectionDate || '').slice(0, 4);
      if (yearFilter !== 'all' && yr !== yearFilter) return false;
      if (statusFilter === 'drafts' && rep.status !== 'draft') return false;
      if (statusFilter === 'issues') {
        const hasIssue = [...rep.infrastructureItems, ...rep.poolItems].some(
          (i) => i.status !== 'pass'
        );
        if (!hasIssue) return false;
      }
      return true;
    });
  }, [reports, yearFilter, statusFilter]);

  const startNewReport = () => {
    setEditingId(null);
    setEditingStatus('draft');
    setReportingPeriod(new Date().toISOString().slice(0, 7));
    setInspectionDate(new Date().toISOString().slice(0, 10));
    setPoolSeasonActive(true);
    setInfraItems(initItems(DEFAULT_INFRASTRUCTURE_ITEMS));
    setPoolItems(initItems(DEFAULT_POOL_ITEMS));
    setLandscapingNotes('');
    setContractorEscalations('');
    setSummaryNotes('');
    setNoticeBanner(null);
    setEditorOpen(true);
  };

  const startEditingReport = (rep: MonthlyInspection) => {
    setEditingId(rep.id);
    setEditingStatus(rep.status || 'published');
    setReportingPeriod(rep.reportingPeriod);
    setInspectionDate(rep.inspectionDate);
    setPoolSeasonActive(rep.poolSeasonActive);
    setInfraItems(
      rep.infrastructureItems?.length
        ? rep.infrastructureItems
        : initItems(DEFAULT_INFRASTRUCTURE_ITEMS)
    );
    setPoolItems(
      rep.poolItems?.length ? rep.poolItems : initItems(DEFAULT_POOL_ITEMS)
    );
    setLandscapingNotes(rep.landscapingNotes || '');
    setContractorEscalations(rep.contractorEscalations || '');
    setSummaryNotes(rep.summaryNotes || '');
    setNoticeBanner(null);
    setEditorOpen(true);
  };

  const updateItem = (
    listType: 'infra' | 'pool',
    id: string,
    patch: Partial<InspectionItemReading>
  ) => {
    const setter = listType === 'infra' ? setInfraItems : setPoolItems;
    setter((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handlePhotoUpload = async (
    listType: 'infra' | 'pool',
    id: string,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    setUploadingId(id);
    try {
      const urls = await uploadPhotos(`inspections/${reportingPeriod}/${id}`, files);
      const setter = listType === 'infra' ? setInfraItems : setPoolItems;
      setter((prev) =>
        prev.map((it) => (it.id === id ? { ...it, photoUrls: [...it.photoUrls, ...urls] } : it))
      );
    } catch (err) {
      alert('Photo processing failed.');
      console.error(err);
    } finally {
      setUploadingId(null);
    }
  };

  const saveReport = async (targetStatus: InspectionReportStatus, triggerEmail: boolean) => {
    if (!profile) return;
    setSaving(true);
    setNoticeBanner(null);
    try {
      const now = new Date().toISOString();
      const basePayload: Omit<MonthlyInspection, 'id'> = {
        status: targetStatus,
        reportingPeriod,
        inspectionDate,
        managerName: profile.displayName,
        poolSeasonActive,
        infrastructureItems: infraItems,
        poolItems: poolSeasonActive ? poolItems : [],
        landscapingNotes,
        contractorEscalations,
        summaryNotes,
        createdByUid: profile.uid,
        createdAt: editingId
          ? reports.find((r) => r.id === editingId)?.createdAt || now
          : now,
        updatedAt: now,
        ...(targetStatus === 'published' ? { publishedAt: now } : {}),
      };

      let saved: MonthlyInspection;
      if (editingId) {
        await updateDoc(doc(db, 'inspections', editingId), basePayload);
        saved = { id: editingId, ...basePayload };
        setReports((prev) => prev.map((r) => (r.id === editingId ? saved : r)));
      } else {
        const docRef = await addDoc(collection(db, 'inspections'), basePayload);
        saved = { id: docRef.id, ...basePayload };
        setReports((prev) => [saved, ...prev]);
      }

      if (triggerEmail && targetStatus === 'published') {
        try {
          const res = await sendInspectionPublishedAlert(saved);
          if (res.sent) {
            const notifiedAt = new Date().toISOString();
            await updateDoc(doc(db, 'inspections', saved.id), { notifiedAt });
            saved = { ...saved, notifiedAt };
            setReports((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
            setNoticeBanner(
              `Report published! Email alert sent to ${res.recipientCount} community members.`
            );
          } else {
            setNoticeBanner(
              `Report published and now visible to all owners. (${res.reason || 'Email webhook not configured yet.'})`
            );
          }
        } catch (emailErr) {
          console.error('Email notification failed:', emailErr);
          setNoticeBanner(
            'Report published and visible to owners, but the email alert could not be reached. Check the Google Apps Script URL in Units & Users.'
          );
        }
      } else if (targetStatus === 'draft') {
        setNoticeBanner('Draft saved! You can return and keep editing before publishing to owners.');
      } else {
        setNoticeBanner('Published report updated.');
      }

      setSelectedReport(saved);
      setEditorOpen(false);
      setEditingId(null);
    } catch (err) {
      alert('Could not save report.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const renderChecklistEditor = (
    items: InspectionItemReading[],
    listType: 'infra' | 'pool'
  ) => (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-sm text-stone-900">
                {lang === 'it' ? item.labelIt : item.label}
              </div>
              <div className="text-xs text-stone-500">{item.criteria}</div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {(['pass', 'attn', 'fail'] as ChecklistStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => updateItem(listType, item.id, { status: st })}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    item.status === st
                      ? st === 'pass'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : st === 'attn'
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-red-600 text-white border-red-600'
                      : 'bg-white text-stone-600 border-stone-300 hover:bg-stone-100'
                  }`}
                >
                  {st === 'pass' ? c.pass : st === 'attn' ? c.attn : c.fail}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={item.reading}
              onChange={(e) => updateItem(listType, item.id, { reading: e.target.value })}
              placeholder={c.readingPlaceholder}
              className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
            />
            <input
              type="text"
              value={item.notes}
              onChange={(e) => updateItem(listType, item.id, { notes: e.target.value })}
              placeholder={c.notesPlaceholder}
              className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 text-xs font-medium text-stone-700 cursor-pointer">
              <Camera size={14} />
              <span>{uploadingId === item.id ? 'Processing...' : c.addPhoto}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handlePhotoUpload(listType, item.id, e.target.files)}
              />
            </label>
            {item.photoUrls.map((url, idx) => (
              <a key={idx} href={url} target="_blank" rel="noreferrer">
                <img
                  src={url}
                  alt="Inspection"
                  className="w-12 h-12 object-cover rounded-lg border border-stone-300"
                />
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900">
            {c.title}
          </h1>
          <p className="text-sm text-stone-600 mt-1">{c.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedReport && !editorOpen && (
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-sm font-medium text-stone-800"
            >
              <Printer size={16} />
              <span>{c.printPdf}</span>
            </button>
          )}
          {canManage && (
            <button
              onClick={() => (editorOpen ? setEditorOpen(false) : startNewReport())}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
            >
              <Plus size={16} />
              <span>{editorOpen ? 'Cancel' : c.newReport}</span>
            </button>
          )}
        </div>
      </div>

      {noticeBanner && (
        <div className="no-print p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 flex items-center gap-2">
          <Bell size={15} className="shrink-0" />
          <span>{noticeBanner}</span>
        </div>
      )}

      {editorOpen ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
            <div className="font-serif-display text-lg font-bold text-stone-900">
              {editingId ? `Editing Report (${reportingPeriod})` : 'New Monthly Inspection'}
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                editingStatus === 'draft'
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {editingStatus}
            </span>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Reporting Period (YYYY-MM)
              </label>
              <input
                type="month"
                required
                value={reportingPeriod}
                onChange={(e) => setReportingPeriod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Inspection Date
              </label>
              <input
                type="date"
                required
                value={inspectionDate}
                onChange={(e) => setInspectionDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-stone-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={poolSeasonActive}
                  onChange={(e) => setPoolSeasonActive(e.target.checked)}
                  className="rounded border-stone-300 text-amber-600"
                />
                <span>Pool Season Active (15 Apr – 15 Oct)</span>
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif-display text-lg font-semibold text-stone-900">{c.part1}</h2>
            {renderChecklistEditor(infraItems, 'infra')}
          </div>

          {poolSeasonActive && (
            <div className="space-y-3">
              <h2 className="font-serif-display text-lg font-semibold text-stone-900">{c.part2}</h2>
              {renderChecklistEditor(poolItems, 'pool')}
            </div>
          )}

          <div className="space-y-4">
            <h2 className="font-serif-display text-lg font-semibold text-stone-900">{c.part3}</h2>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Landscaping & Grounds Oversight (Mowing / Shrubs / Weeding)
              </label>
              <textarea
                rows={2}
                value={landscapingNotes}
                onChange={(e) => setLandscapingNotes(e.target.value)}
                placeholder="Gardener dates, lawn height < 15cm, beds clean..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Contractor Non-Responsiveness Escalations (2+ follow-ups)
              </label>
              <textarea
                rows={2}
                value={contractorEscalations}
                onChange={(e) => setContractorEscalations(e.target.value)}
                placeholder="Any contractors unresponsive after 2 documented attempts..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                General Summary & Outstanding Issues
              </label>
              <textarea
                rows={3}
                value={summaryNotes}
                onChange={(e) => setSummaryNotes(e.target.value)}
                placeholder="Overall property status for Committee & HOA Administrator..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3 pt-2 border-t border-stone-100">
            {editingStatus !== 'published' ? (
              <>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveReport('draft', false)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-60 text-stone-800 font-semibold text-sm"
                >
                  <Save size={15} />
                  <span>{saving ? 'Saving...' : 'Save Draft'}</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveReport('published', true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-semibold text-sm"
                >
                  <Send size={15} />
                  <span>{saving ? 'Publishing...' : 'Publish & Notify Community'}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveReport('published', false)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white font-semibold text-sm"
                >
                  <Save size={15} />
                  <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveReport('published', true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-semibold text-sm"
                >
                  <Send size={15} />
                  <span>Save & Resend Email Alert</span>
                </button>
              </>
            )}
          </div>
        </div>
      ) : loading ? (
        <div className="text-sm text-stone-500">Loading inspection reports...</div>
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
          <ClipboardCheck className="mx-auto text-stone-400" size={32} />
          <div className="font-semibold text-stone-800">No monthly inspection reports yet</div>
          <p className="text-sm text-stone-500">
            The Property Manager or a Committee member can start a draft or publish a monthly
            inspection above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Year & Status Filter Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200 p-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-stone-500 mr-1">Year:</span>
              <button
                onClick={() => setYearFilter('all')}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  yearFilter === 'all'
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-300 hover:border-amber-500'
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
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-stone-50 text-stone-700 border-stone-300 hover:border-amber-500'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'issues', ...(canManage ? ['drafts'] : [])] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f as 'all' | 'issues' | 'drafts')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    statusFilter === f
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-stone-700 border-stone-300 hover:border-amber-500'
                  }`}
                >
                  {f === 'all' ? 'All Reports' : f === 'issues' ? 'Issues Only' : 'Drafts'}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Compact Dropdown Selector (avoids scrolling past 100 cards on phones) */}
          <div className="no-print lg:hidden bg-white rounded-2xl border border-stone-200 p-3.5 space-y-2">
            <label className="block text-xs font-semibold text-stone-600">
              Select Monthly Report ({filteredReports.length})
            </label>
            <select
              value={selectedReport?.id || ''}
              onChange={(e) => {
                const found = filteredReports.find((r) => r.id === e.target.value);
                if (found) setSelectedReport(found);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-stone-50 text-sm font-medium text-stone-900"
            >
              {filteredReports.map((rep) => {
                const issuesCount = [...rep.infrastructureItems, ...rep.poolItems].filter(
                  (i) => i.status !== 'pass'
                ).length;
                return (
                  <option key={rep.id} value={rep.id}>
                    {rep.reportingPeriod}
                    {rep.status === 'draft' ? ' [DRAFT]' : ''} — {rep.inspectionDate} (
                    {issuesCount === 0 ? 'All Pass' : `${issuesCount} Attn/Fail`})
                  </option>
                );
              })}
            </select>
            {hasMore && (
              <button
                onClick={() => fetchReports(true)}
                disabled={loadingMore}
                className="w-full py-2 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                {loadingMore ? 'Loading older reports...' : 'Load Older Reports'}
              </button>
            )}
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Desktop Scrollable History Sidebar */}
            <div className="no-print hidden lg:flex lg:flex-col lg:col-span-4 space-y-2 max-h-[78vh] overflow-y-auto pr-1">
              {filteredReports.length === 0 ? (
                <div className="p-4 rounded-xl bg-white border border-stone-200 text-xs text-stone-500">
                  No reports match this filter.
                </div>
              ) : (
                filteredReports.map((rep) => {
                  const issuesCount = [...rep.infrastructureItems, ...rep.poolItems].filter(
                    (i) => i.status !== 'pass'
                  ).length;
                  const isDraft = rep.status === 'draft';
                  return (
                    <button
                      key={rep.id}
                      onClick={() => setSelectedReport(rep)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors ${
                        selectedReport?.id === rep.id
                          ? 'bg-amber-50 border-amber-500'
                          : 'bg-white border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-stone-900">{rep.reportingPeriod}</span>
                        <div className="flex items-center gap-1.5">
                          {isDraft && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-900 text-amber-300 uppercase">
                              Draft
                            </span>
                          )}
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              issuesCount === 0
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {issuesCount === 0 ? 'All Pass' : `${issuesCount} Attn/Fail`}
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-stone-500 mt-1">
                        Inspected {rep.inspectionDate} · {rep.managerName}
                      </div>
                    </button>
                  );
                })
              )}

              {hasMore && (
                <button
                  onClick={() => fetchReports(true)}
                  disabled={loadingMore}
                  className="w-full py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-stone-700"
                >
                  {loadingMore ? 'Loading older reports...' : 'Load Older Reports'}
                </button>
              )}
            </div>

          {/* Report Detail (Printable) */}
          {selectedReport && (
            <div className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
              <div className="border-b border-stone-200 pb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-amber-700 uppercase tracking-wide">
                      Campecolle Alto · Article 25 Inspection Report
                    </span>
                    {selectedReport.status === 'draft' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-900 text-amber-300 uppercase">
                        Draft — Hidden from Owners
                      </span>
                    )}
                  </div>
                  <h2 className="font-serif-display text-2xl font-bold text-stone-900 mt-1">
                    Period: {selectedReport.reportingPeriod}
                  </h2>
                  <div className="text-xs text-stone-600 mt-1">
                    Date: {selectedReport.inspectionDate} · Property Manager:{' '}
                    {selectedReport.managerName}
                    {selectedReport.notifiedAt &&
                      ` · Community notified ${selectedReport.notifiedAt.slice(0, 10)}`}
                  </div>
                </div>

                {canManage && (
                  <button
                    onClick={() => startEditingReport(selectedReport)}
                    className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold"
                  >
                    <Edit3 size={14} />
                    <span>
                      {selectedReport.status === 'draft' ? 'Continue Editing Draft' : 'Edit Report'}
                    </span>
                  </button>
                )}
              </div>

              {(['infrastructureItems', 'poolItems'] as const).map((key) => {
                const items = selectedReport[key];
                if (!items || items.length === 0) return null;
                return (
                  <div key={key} className="space-y-2.5">
                    <h3 className="font-serif-display font-semibold text-stone-900 text-base">
                      {key === 'infrastructureItems' ? c.part1 : c.part2}
                    </h3>
                    <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl overflow-hidden">
                      {items.map((it) => (
                        <div key={it.id} className="p-3.5 text-sm space-y-2 print-break-inside-avoid">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-stone-900">
                              {lang === 'it' ? it.labelIt : it.label}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                                it.status === 'pass'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : it.status === 'attn'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {it.status}
                            </span>
                          </div>
                          {(it.reading || it.notes) && (
                            <div className="text-xs text-stone-600">
                              {it.reading && <span className="font-medium">{it.reading}</span>}
                              {it.reading && it.notes && ' · '}
                              {it.notes}
                            </div>
                          )}
                          {it.photoUrls?.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {it.photoUrls.map((url, idx) => (
                                <a key={idx} href={url} target="_blank" rel="noreferrer">
                                  <img
                                    src={url}
                                    alt={it.label}
                                    className="w-16 h-16 object-cover rounded-lg border border-stone-200"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {(selectedReport.landscapingNotes ||
                selectedReport.contractorEscalations ||
                selectedReport.summaryNotes) && (
                <div className="space-y-3 pt-2 border-t border-stone-200 text-sm">
                  {selectedReport.landscapingNotes && (
                    <div>
                      <div className="font-semibold text-stone-800">Landscaping & Grounds</div>
                      <p className="text-stone-600">{selectedReport.landscapingNotes}</p>
                    </div>
                  )}
                  {selectedReport.contractorEscalations && (
                    <div>
                      <div className="font-semibold text-red-800">Contractor Escalations</div>
                      <p className="text-stone-600">{selectedReport.contractorEscalations}</p>
                    </div>
                  )}
                  {selectedReport.summaryNotes && (
                    <div>
                      <div className="font-semibold text-stone-800">Summary Notes</div>
                      <p className="text-stone-600">{selectedReport.summaryNotes}</p>
                    </div>
                  )}
                </div>
              )}

              <div className="text-[11px] text-stone-500 pt-2 border-t border-stone-100 flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-600" />
                <span>
                  Scope: Common Property & Shared Infrastructure Only (Article 25). Private unit
                  maintenance is contracted separately.
                </span>
              </div>
            </div>
          )}
          </div>
        </div>
      )}
    </div>
  );
};
