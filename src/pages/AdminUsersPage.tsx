import React, { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';
import { Plus, Trash2, Users } from 'lucide-react';
import { db } from '../firebase';
import { UNIT_OPTIONS, UserProfile, UserRole } from '../types';

interface AllowlistEntry {
  email: string;
  displayName: string;
  role: UserRole;
  unitNumber: string | null;
  millesimi?: number;
}

export const AdminUsersPage: React.FC = () => {
  const [allowlist, setAllowlist] = useState<AllowlistEntry[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('owner');
  const [unitNumber, setUnitNumber] = useState<string>(UNIT_OPTIONS[0]);
  const [millesimi, setMillesimi] = useState('');

  const loadAll = async () => {
    const [aSnap, uSnap] = await Promise.all([
      getDocs(collection(db, 'allowlist')),
      getDocs(collection(db, 'users')),
    ]);
    setAllowlist(
      aSnap.docs.map((d) => ({ email: d.id, ...(d.data() as Omit<AllowlistEntry, 'email'>) }))
    );
    setUsers(uSnap.docs.map((d) => d.data() as UserProfile));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.toLowerCase().trim();
    const entry: Omit<AllowlistEntry, 'email'> = {
      displayName: displayName.trim(),
      role,
      unitNumber: role === 'property_manager' || role === 'administrator' ? null : unitNumber,
      ...(millesimi ? { millesimi: Number(millesimi) } : {}),
    };
    await setDoc(doc(db, 'allowlist', cleanEmail), entry);
    setAllowlist((prev) => [
      ...prev.filter((x) => x.email !== cleanEmail),
      { email: cleanEmail, ...entry },
    ]);
    setEmail('');
    setDisplayName('');
    setMillesimi('');
  };

  const handleRemove = async (em: string) => {
    await deleteDoc(doc(db, 'allowlist', em));
    setAllowlist((prev) => prev.filter((x) => x.email !== em));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-900">
          Units (1–14) & User Allowlist
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Pre-authorize owners, Committee members, Tony, and Federica so they can activate their
          Email/Password account.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs"
      >
        <h2 className="font-semibold text-sm text-stone-900">Add / Update Allowlist Entry</h2>
        <div className="grid sm:grid-cols-5 gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm sm:col-span-2"
          />
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Full Name"
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
          >
            <option value="owner">Owner</option>
            <option value="committee">Committee</option>
            <option value="property_manager">Property Manager (Tony)</option>
            <option value="administrator">Administrator (Federica)</option>
          </select>
          <select
            value={unitNumber}
            disabled={role === 'property_manager' || role === 'administrator'}
            onChange={(e) => setUnitNumber(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white disabled:opacity-50"
          >
            {UNIT_OPTIONS.map((u) => (
              <option key={u} value={u}>
                Unit {u}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between gap-3">
          <input
            type="number"
            step="0.01"
            value={millesimi}
            onChange={(e) => setMillesimi(e.target.value)}
            placeholder="Millesimi (optional)"
            className="w-48 px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
          >
            <Plus size={16} />
            <span>Save Entry</span>
          </button>
        </div>
      </form>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
          <h3 className="font-semibold text-sm text-stone-900 flex items-center gap-2">
            <Users size={16} className="text-amber-600" />
            <span>Allowlist ({allowlist.length})</span>
          </h3>
          <div className="divide-y divide-stone-100 text-xs">
            {allowlist.map((a) => (
              <div key={a.email} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-stone-900">
                    {a.displayName} ({a.email})
                  </div>
                  <div className="text-stone-500">
                    Role: {a.role} {a.unitNumber ? `· Unit #${a.unitNumber}` : ''}
                    {a.millesimi ? ` · ${a.millesimi} mill.` : ''}
                  </div>
                </div>
                <button
                  onClick={() => handleRemove(a.email)}
                  className="p-1.5 text-stone-400 hover:text-red-600"
                  title="Remove"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
          <h3 className="font-semibold text-sm text-stone-900">
            Active Registered Accounts ({users.length})
          </h3>
          <div className="divide-y divide-stone-100 text-xs">
            {users.map((u) => (
              <div key={u.uid} className="py-2.5">
                <div className="font-semibold text-stone-900">
                  {u.displayName} ({u.email})
                </div>
                <div className="text-stone-500">
                  Role: {u.role} {u.unitNumber ? `· Unit #${u.unitNumber}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
