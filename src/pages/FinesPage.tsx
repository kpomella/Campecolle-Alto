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
  where,
} from 'firebase/firestore';
import { Camera, CheckCircle2, FileWarning, Plus, Printer } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { FineNotice, FineStatus, UNIT_OPTIONS } from '../types';
import { uploadPhotos } from '../utils/upload';
import { sendFineIssuedAlert } from '../utils/notifications';

export const FinesPage: React.FC = () => {
  const { profile, lang, t } = useAuth();
  const f = t.fines;

  const [fines, setFines] = useState<FineNotice[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'active' | 'contested' | 'paid' | 'all'>('active');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [creating, setCreating] = useState(false);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);

  // Issue form
  const [unitNumber, setUnitNumber] = useState<string>(UNIT_OPTIONS[0]);
  const [policyArticle, setPolicyArticle] = useState('Article 10 — Pool Furniture & Towel Rule');
  const [category, setCategory] = useState<FineNotice['category']>('pool_damage');
  const [amountEur, setAmountEur] = useState('');
  const [dueDate, setDueDate] = useState(() =>
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionIt, setDescriptionIt] = useState('');
  const [photoFiles, setPhotoFiles] = useState<FileList | null>(null);
  const [saving, setSaving] = useState(false);

  const canIssue = profile?.role === 'administrator' || profile?.role === 'committee';
  const canViewAll = canIssue || profile?.role === 'property_manager';

  const PAGE_SIZE = 20;

  const loadFines = async (append = false) => {
    if (!profile) return;
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      if (!canViewAll) {
        if (!profile.unitNumber) {
          setFines([]);
          setHasMore(false);
          return;
        }
        // Owner query scoped strictly to their unit to satisfy Firestore per-unit security rules
        const q = query(
          collection(db, 'fines'),
          where('unitNumber', '==', profile.unitNumber)
        );
        const snap = await getDocs(q);
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as FineNotice))
          .sort((a, b) => (b.issuedAt || '').localeCompare(a.issuedAt || ''));
        setFines(list);
        setHasMore(false);
        return;
      }

      const constraints = [
        orderBy('issuedAt', 'desc'),
        ...(append && lastDoc ? [startAfter(lastDoc)] : []),
        limit(PAGE_SIZE),
      ];
      const q = query(collection(db, 'fines'), ...constraints);
      const snap = await getDocs(q);
      const batch = snap.docs.map((d) => ({ id: d.id, ...d.data() } as FineNotice));
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === PAGE_SIZE);
      if (append) {
        setFines((prev) => {
          const ids = new Set(prev.map((x) => x.id));
          return [...prev, ...batch.filter((b) => !ids.has(b.id))];
        });
      } else {
        setFines(batch);
      }
    } catch (err) {
      console.error('Error loading fines:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadFines(false);
  }, [profile?.uid, profile?.role, profile?.unitNumber]);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const photoUrls = photoFiles ? await uploadPhotos('fines', photoFiles) : [];
      const payload: Omit<FineNotice, 'id'> = {
        unitNumber,
        policyArticle: policyArticle.trim(),
        category,
        descriptionEn: descriptionEn.trim(),
        descriptionIt: descriptionIt.trim() || descriptionEn.trim(),
        amountEur: Number(amountEur) || 0,
        dueDate,
        status: 'issued',
        photoUrls,
        issuedByUid: profile.uid,
        issuedByName: profile.displayName,
        issuedAt: new Date().toISOString(),
      };
      const refDoc = await addDoc(collection(db, 'fines'), payload);
      const created: FineNotice = { id: refDoc.id, ...payload };
      setFines((prev) => [created, ...prev]);
      setCreating(false);
      setAmountEur('');
      setDescriptionEn('');
      setDescriptionIt('');
      setPhotoFiles(null);
      try {
        const res = await sendFineIssuedAlert(created);
        if (res.sent) {
          setAlertBanner(
            `Official notice issued! Email notification sent to Unit ${created.unitNumber} (${res.recipientCount} recipient${res.recipientCount === 1 ? '' : 's'}).`
          );
        } else {
          setAlertBanner(
            `Official notice issued for Unit ${created.unitNumber}. (${res.reason || 'No email sent.'})`
          );
        }
      } catch (emailErr) {
        console.error('Fine email alert failed:', emailErr);
      }
    } catch (err) {
      alert('Could not issue fine notice.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const updateFineStatus = async (
    id: string,
    status: FineStatus,
    extra: Partial<FineNotice> = {}
  ) => {
    const patch = { status, ...extra };
    await updateDoc(doc(db, 'fines', id), patch);
    setFines((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const roleVisibleFines =
    canIssue || profile?.role === 'property_manager'
      ? fines
      : fines.filter((item) => item.unitNumber === profile?.unitNumber);

  const visibleFines = useMemo(() => {
    return roleVisibleFines.filter((item) => {
      if (statusFilter === 'active' && item.status === 'paid') return false;
      if (statusFilter === 'contested' && item.status !== 'contested') return false;
      if (statusFilter === 'paid' && item.status !== 'paid') return false;
      if (unitFilter !== 'all' && item.unitNumber !== unitFilter) return false;
      return true;
    });
  }, [roleVisibleFines, statusFilter, unitFilter]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900">
            {f.title}
          </h1>
          <p className="text-sm text-stone-600 mt-1">{f.subtitle}</p>
        </div>
        {canIssue && (
          <button
            onClick={() => setCreating(!creating)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
          >
            <Plus size={16} />
            <span>{creating ? 'Cancel' : f.issueNew}</span>
          </button>
        )}
      </div>

      {alertBanner && (
        <div className="no-print p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
          {alertBanner}
        </div>
      )}

      {creating && (
        <form
          onSubmit={handleIssue}
          className="no-print bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs"
        >
          <div className="grid sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">{f.unit}</label>
              <select
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>
                    Unit {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FineNotice['category'])}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
              >
                <option value="pool_damage">Pool Furniture / Direct Cost</option>
                <option value="noise_quiet_hours">Quiet Hours (22:00)</option>
                <option value="parking_road">Driveway / 3.5t Vehicle</option>
                <option value="rental_compliance">CIN / Safety Compliance</option>
                <option value="other">Other Rule Violation</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">{f.amount}</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={amountEur}
                onChange={(e) => setAmountEur(e.target.value)}
                placeholder="150.00"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">{f.dueDate}</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">{f.article}</label>
            <input
              type="text"
              required
              value={policyArticle}
              onChange={(e) => setPolicyArticle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Notice Details (English)
              </label>
              <textarea
                rows={3}
                required
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                placeholder="Describe incident, date, and direct replacement/cleaning cost or fine..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Dettagli Avviso (Italiano)
              </label>
              <textarea
                rows={3}
                value={descriptionIt}
                onChange={(e) => setDescriptionIt(e.target.value)}
                placeholder="Descrizione in italiano per l'avviso ufficiale..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-medium text-stone-700 cursor-pointer">
              <Camera size={15} />
              <span>
                {photoFiles && photoFiles.length > 0
                  ? `${photoFiles.length} photo(s) attached`
                  : 'Attach Photo Evidence'}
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
              {saving ? 'Issuing...' : 'Issue Official Notice'}
            </button>
          </div>
        </form>
      )}

      {!loading && roleVisibleFines.length > 0 && (
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200 p-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['active', 'Active / Unpaid'],
                ['contested', 'Contested'],
                ['paid', 'Paid'],
                ['all', 'All'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  statusFilter === key
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-300 hover:border-amber-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {(canIssue || profile?.role === 'property_manager') && (
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              aria-label="Filter by Unit"
              className="px-3 py-1.5 rounded-xl border border-stone-300 bg-stone-50 text-xs font-medium text-stone-800"
            >
              <option value="all">All Units</option>
              {UNIT_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  Unit {u}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-stone-500">Loading fines ledger...</div>
      ) : visibleFines.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
          <FileWarning className="mx-auto text-stone-400" size={32} />
          <div className="font-semibold text-stone-800">
            {roleVisibleFines.length === 0
              ? 'No fines or direct charges recorded'
              : 'No notices match this filter'}
          </div>
          <p className="text-sm text-stone-500">
            {roleVisibleFines.length === 0
              ? canIssue
                ? 'Use the button above to issue a fine or direct-cost responsibility notice.'
                : 'Your unit has no outstanding fines or direct-cost notices.'
              : 'Try switching status pills or selecting All Units.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleFines.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4 print-break-inside-avoid"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif-display font-bold text-lg text-stone-900">
                      Unit #{item.unitNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                        item.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'contested'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="text-xs text-stone-500 mt-0.5">
                    {item.policyArticle} · Issued {item.issuedAt.slice(0, 10)} by{' '}
                    {item.issuedByName} · Due {item.dueDate}
                  </div>
                </div>
                <div className="text-xl font-bold text-stone-900">
                  €{item.amountEur.toFixed(2)}
                </div>
              </div>

              <p className="text-sm text-stone-800">
                {lang === 'it' ? item.descriptionIt : item.descriptionEn}
              </p>

              {item.contestReason && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">
                  <strong>Owner Dispute Note:</strong> {item.contestReason}
                </div>
              )}

              {item.photoUrls?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {item.photoUrls.map((url, idx) => (
                    <a key={idx} href={url} target="_blank" rel="noreferrer">
                      <img
                        src={url}
                        alt="Evidence"
                        className="w-20 h-20 object-cover rounded-xl border border-stone-200"
                      />
                    </a>
                  ))}
                </div>
              )}

              <div className="no-print pt-2 border-t border-stone-100 flex flex-wrap items-center gap-2">
                {item.status === 'issued' && profile?.unitNumber === item.unitNumber && (
                  <>
                    <button
                      onClick={() => updateFineStatus(item.id, 'acknowledged')}
                      className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-semibold"
                    >
                      {f.acknowledge}
                    </button>
                    <button
                      onClick={() => {
                        const reason = window.prompt('Enter reason for contesting this notice:');
                        if (reason) {
                          updateFineStatus(item.id, 'contested', { contestReason: reason });
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50"
                    >
                      {f.contest}
                    </button>
                  </>
                )}
                {canIssue && item.status !== 'paid' && (
                  <button
                    onClick={() =>
                      updateFineStatus(item.id, 'paid', { paidAt: new Date().toISOString() })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <CheckCircle2 size={13} />
                    <span>{f.markPaid}</span>
                  </button>
                )}
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-100"
                >
                  <Printer size={13} />
                  <span>{f.printNotice}</span>
                </button>
              </div>
            </div>
          ))}

          {hasMore && (
            <div className="no-print text-center pt-2">
              <button
                onClick={() => loadFines(true)}
                disabled={loadingMore}
                className="px-5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-stone-700"
              >
                {loadingMore ? 'Loading older notices...' : 'Load Older Notices'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
