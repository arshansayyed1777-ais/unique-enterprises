import React, { useState } from 'react';
import { ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { removeAuthorizedBroker, saveAuthorizedBroker } from '../lib/firestoreService';
import { isValidEmailFormat } from '../lib/format';
import { VALIDATION_BOUNDS } from '../types';

export function AuthorizedBrokersPanel() {
  const { user, isOwner, authorizedBrokers, showToast } = useApp();

  const seat1 = authorizedBrokers.find((b) => b.slot === 1);
  const seat2 = authorizedBrokers.find((b) => b.slot === 2);

  const [name1, setName1] = useState(seat1?.name || '');
  const [email1, setEmail1] = useState(seat1?.email || '');
  const [role1, setRole1] = useState<'admin' | 'broker'>(seat1?.role || 'admin');

  const [name2, setName2] = useState(seat2?.name || '');
  const [email2, setEmail2] = useState(seat2?.email || '');
  const [role2, setRole2] = useState<'admin' | 'broker'>(seat2?.role || 'admin');

  const [savingSlot, setSavingSlot] = useState<1 | 2 | null>(null);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    setName1(seat1?.name || '');
    setEmail1(seat1?.email || '');
    setRole1(seat1?.role || 'admin');
  }, [seat1?.name, seat1?.email, seat1?.role]);

  React.useEffect(() => {
    setName2(seat2?.name || '');
    setEmail2(seat2?.email || '');
    setRole2(seat2?.role || 'admin');
  }, [seat2?.name, seat2?.email, seat2?.role]);

  if (!isOwner) {
    return (
      <div className="border border-neutral-200 bg-white p-6 space-y-2 max-w-2xl">
        <h2 className="font-serif text-xl font-medium text-neutral-950">
          Owner Permission Required
        </h2>
        <p className="text-sm text-neutral-600">
          Only the primary owner (Seat 1 of 3) can add or remove co-admins and colleagues.
        </p>
      </div>
    );
  }

  const handleSaveSeat = async (
    slot: 1 | 2,
    name: string,
    email: string,
    role: 'admin' | 'broker',
    prevEmail?: string
  ) => {
    setError(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 1) {
      setError(`Enter a name for Seat ${slot + 1}.`);
      return;
    }
    if (!isValidEmailFormat(trimmedEmail)) {
      setError(`Enter a valid Google email address for Seat ${slot + 1}.`);
      return;
    }
    if (user?.email && trimmedEmail === user.email.toLowerCase()) {
      setError('You already hold Seat 1 (Primary Owner). Enter another colleague account.');
      return;
    }
    const otherSeat = slot === 1 ? seat2 : seat1;
    if (otherSeat && otherSeat.email.toLowerCase() === trimmedEmail) {
      setError('This account is already assigned to the other seat.');
      return;
    }

    setSavingSlot(slot);
    try {
      await saveAuthorizedBroker(slot, trimmedName, trimmedEmail, role, prevEmail);
      showToast(
        `${trimmedName} authorized as ${role === 'admin' ? 'Co-Admin' : 'Broker'} (Seat ${slot + 1} of 3).`
      );
    } catch {
      setError('Could not save admin access. Please try again.');
    } finally {
      setSavingSlot(null);
    }
  };

  const handleRemoveSeat = async (slot: 1 | 2, email: string) => {
    setError(null);
    setSavingSlot(slot);
    try {
      await removeAuthorizedBroker(email);
      if (slot === 1) {
        setName1('');
        setEmail1('');
        setRole1('admin');
      } else {
        setName2('');
        setEmail2('');
        setRole2('admin');
      }
      showToast(`Seat ${slot + 1} access revoked.`);
    } finally {
      setSavingSlot(null);
    }
  };

  const activeCount = 1 + (seat1 ? 1 : 0) + (seat2 ? 1 : 0);

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-medium text-neutral-950">
            Add Admins &amp; Colleagues (3 Seats Max)
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            Add up to 2 other people alongside yourself (3 total). They sign in with Google using
            the exact email you enter below.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums font-semibold text-neutral-950 whitespace-nowrap">
          {activeCount} / 3 seats active
        </span>
      </div>

      {error && (
        <p className="text-xs font-medium border border-neutral-950 bg-white px-4 py-3">{error}</p>
      )}

      {/* Seat 1: Owner (Permanent) */}
      <div className="border border-neutral-950 bg-neutral-950 text-white p-5 flex items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-mono text-neutral-400">Seat 1 of 3 · Primary Owner Admin</p>
          <p className="font-serif text-xl font-medium">
            {user?.displayName || 'Primary Admin'}
          </p>
          <p className="text-xs text-neutral-300">
            Full control over all properties, leads, analytics, site settings, and adding/removing
            the 2 co-admin seats.
          </p>
        </div>
        <ShieldCheck className="w-6 h-6 text-white shrink-0" />
      </div>

      {/* Seat 2: Co-Admin / Colleague 1 */}
      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono text-neutral-500">
              Seat 2 of 3 · {seat1 ? (seat1.role === 'admin' ? 'Co-Admin' : 'Broker') : 'Open Seat'}
            </p>
            <p className="text-sm font-semibold text-neutral-950 mt-0.5">
              {seat1 ? `Assigned to ${seat1.name}` : 'Add Admin / Colleague 1'}
            </p>
          </div>
          {seat1 && (
            <button
              type="button"
              disabled={savingSlot === 1}
              onClick={() => void handleRemoveSeat(1, seat1.email)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-neutral-300 hover:bg-neutral-950 hover:text-white cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Full Name</label>
            <input
              type="text"
              maxLength={VALIDATION_BOUNDS.NAME_MAX}
              value={name1}
              onChange={(e) => setName1(e.target.value)}
              placeholder="e.g. Irfan Sayyed"
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Google Sign-In Email
            </label>
            <input
              type="email"
              maxLength={VALIDATION_BOUNDS.EMAIL_MAX}
              value={email1}
              onChange={(e) => setEmail1(e.target.value)}
              placeholder="admin2@gmail.com"
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Access Level</label>
            <select
              value={role1}
              onChange={(e) => setRole1(e.target.value as 'admin' | 'broker')}
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 bg-white focus:border-neutral-950 focus:outline-none min-h-[42px]"
            >
              <option value="admin">Co-Admin (Full Edit)</option>
              <option value="broker">Broker (Own Listings)</option>
            </select>
          </div>
        </div>
        <button
          type="button"
          disabled={savingSlot === 1}
          onClick={() => void handleSaveSeat(1, name1, email1, role1, seat1?.email)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-50 cursor-pointer min-h-[40px]"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>
            {savingSlot === 1
              ? 'Saving…'
              : seat1
                ? 'Update Admin / Colleague 1'
                : 'Add as Admin / Colleague 1'}
          </span>
        </button>
      </div>

      {/* Seat 3: Co-Admin / Colleague 2 */}
      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono text-neutral-500">
              Seat 3 of 3 · {seat2 ? (seat2.role === 'admin' ? 'Co-Admin' : 'Broker') : 'Open Seat'}
            </p>
            <p className="text-sm font-semibold text-neutral-950 mt-0.5">
              {seat2 ? `Assigned to ${seat2.name}` : 'Add Admin / Colleague 2'}
            </p>
          </div>
          {seat2 && (
            <button
              type="button"
              disabled={savingSlot === 2}
              onClick={() => void handleRemoveSeat(2, seat2.email)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-neutral-300 hover:bg-neutral-950 hover:text-white cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Full Name</label>
            <input
              type="text"
              maxLength={VALIDATION_BOUNDS.NAME_MAX}
              value={name2}
              onChange={(e) => setName2(e.target.value)}
              placeholder="Colleague full name"
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Google Sign-In Email
            </label>
            <input
              type="email"
              maxLength={VALIDATION_BOUNDS.EMAIL_MAX}
              value={email2}
              onChange={(e) => setEmail2(e.target.value)}
              placeholder="admin3@gmail.com"
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Access Level</label>
            <select
              value={role2}
              onChange={(e) => setRole2(e.target.value as 'admin' | 'broker')}
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 bg-white focus:border-neutral-950 focus:outline-none min-h-[42px]"
            >
              <option value="admin">Co-Admin (Full Edit)</option>
              <option value="broker">Broker (Own Listings)</option>
            </select>
          </div>
        </div>
        <button
          type="button"
          disabled={savingSlot === 2}
          onClick={() => void handleSaveSeat(2, name2, email2, role2, seat2?.email)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-50 cursor-pointer min-h-[40px]"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>
            {savingSlot === 2
              ? 'Saving…'
              : seat2
                ? 'Update Admin / Colleague 2'
                : 'Add as Admin / Colleague 2'}
          </span>
        </button>
      </div>
    </div>
  );
}
