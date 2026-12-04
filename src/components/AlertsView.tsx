import React, { useMemo, useState } from 'react';
import { Bell, Check, Trash2 } from 'lucide-react';
import type { ListingType, Property, UnitType } from '../types';
import { UNIT_TYPES, VALIDATION_BOUNDS } from '../types';
import { useApp } from '../context/AppContext';
import {
  createPropertyAlert,
  deletePropertyAlert,
  toggleAlertActive,
} from '../lib/firestoreService';
import { formatINR, isValidEmailFormat } from '../lib/format';
import { PropertyCard } from './PropertyCard';

interface AlertsViewProps {
  properties: Property[];
  savedIds: string[];
  onToggleSave: (property: Property) => void;
  onSelectProperty: (property: Property) => void;
}

export function AlertsView({
  properties,
  savedIds,
  onToggleSave,
  onSelectProperty,
}: AlertsViewProps) {
  const { user, alerts, showToast } = useApp();
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [listingType, setListingType] = useState<ListingType | 'both'>('sell');
  const [selectedUnits, setSelectedUnits] = useState<UnitType[]>(['2BHK', '3BHK']);
  const [maxBudget, setMaxBudget] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdSuccess, setCreatedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleUnit = (unit: UnitType) => {
    setSelectedUnits((prev) =>
      prev.includes(unit)
        ? prev.length > 1
          ? prev.filter((u) => u !== unit)
          : prev
        : [...prev, unit]
    );
  };

  const liveMatches = useMemo(() => {
    const budgetNum = Number(maxBudget) || 0;
    const loc = preferredLocation.trim().toLowerCase();
    return properties.filter((p) => {
      if (listingType !== 'both' && p.listingType !== listingType) return false;
      if (!selectedUnits.includes(p.unitType)) return false;
      if (budgetNum > 0 && p.price > budgetNum) return false;
      if (loc && !`${p.location} ${p.city} ${p.address || ''}`.toLowerCase().includes(loc)) {
        return false;
      }
      return true;
    });
  }, [properties, listingType, selectedUnits, maxBudget, preferredLocation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!isValidEmailFormat(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (selectedUnits.length === 0) {
      setError('Select at least one BHK unit type.');
      return;
    }

    setSubmitting(true);
    try {
      await createPropertyAlert({
        name,
        email,
        phone,
        listingType,
        unitTypes: selectedUnits,
        maxBudget: Number(maxBudget) || 0,
        preferredLocation,
      });
      setCreatedSuccess(true);
      showToast('Automated email match alert saved.');
    } catch {
      setError('Could not save alert right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
      <div className="max-w-2xl space-y-2 pb-8 border-b border-neutral-200">
        <p className="text-xs font-medium text-neutral-500">Automated Email Notifications</p>
        <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-tight text-neutral-950">
          Property Match Alerts
        </h1>
        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
          Register your unit configuration, budget ceiling, and preferred locality. Whenever Unique
          Enterprises publishes a matching property, an automated email match notification is
          triggered immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Alert Registration Form */}
        <div className="lg:col-span-5 border border-neutral-200 bg-neutral-50 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-neutral-950" />
            <h2 className="font-serif text-2xl font-medium text-neutral-950">
              Create Match Rule
            </h2>
          </div>

          {createdSuccess ? (
            <div className="bg-white border border-neutral-950 p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Check className="w-4 h-4" />
                <span>Alert Activated</span>
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed">
                You will be automatically matched on{' '}
                <span className="font-mono text-neutral-950">{email}</span> for new{' '}
                <span className="font-mono">{selectedUnits.join(', ')}</span> listings (
                {listingType === 'both' ? 'Buy & Rent' : listingType === 'sell' ? 'For Sale' : 'For Rent'}).
              </p>
              <button
                type="button"
                onClick={() => setCreatedSuccess(false)}
                className="text-xs font-medium underline underline-offset-4 cursor-pointer"
              >
                Add another alert rule
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_BOUNDS.NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Notification Email
                </label>
                <input
                  type="email"
                  required
                  maxLength={VALIDATION_BOUNDS.EMAIL_MAX}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Phone Number (optional)
                </label>
                <input
                  type="tel"
                  maxLength={VALIDATION_BOUNDS.PHONE_MAX}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Transaction Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'sell', label: 'Buy' },
                      { id: 'rent', label: 'Rent' },
                      { id: 'both', label: 'Both' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setListingType(opt.id)}
                      className={`py-2.5 text-xs font-medium border min-h-[40px] cursor-pointer transition-colors ${
                        listingType === opt.id
                          ? 'bg-neutral-950 text-white border-neutral-950'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Unit Configurations
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {UNIT_TYPES.map((unit) => {
                    const active = selectedUnits.includes(unit);
                    return (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => toggleUnit(unit)}
                        className={`py-2.5 text-xs font-mono tabular-nums font-medium border min-h-[40px] cursor-pointer transition-colors ${
                          active
                            ? 'bg-neutral-950 text-white border-neutral-950'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950'
                        }`}
                      >
                        {unit}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Max Budget (INR, optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    placeholder={listingType === 'rent' ? 'e.g. 85000' : 'e.g. 25000000'}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Preferred Locality
                  </label>
                  <input
                    type="text"
                    maxLength={VALIDATION_BOUNDS.LOCATION_MAX}
                    value={preferredLocation}
                    onChange={(e) => setPreferredLocation(e.target.value)}
                    placeholder="e.g. Baner, Bandra"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium border border-neutral-950 bg-white px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 bg-neutral-950 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors cursor-pointer min-h-[44px]"
              >
                {submitting ? 'Activating Alert…' : 'Activate Automated Email Alert'}
              </button>
            </form>
          )}

          {/* Signed-in user's active alerts */}
          {user && alerts.length > 0 && (
            <div className="pt-6 border-t border-neutral-200 space-y-3">
              <h3 className="text-xs font-semibold text-neutral-950">
                Your Active Subscriptions ({alerts.length})
              </h3>
              <div className="space-y-2.5">
                {alerts.slice(0, 6).map((alert) => (
                  <div
                    key={alert.id}
                    className="bg-white border border-neutral-200 p-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-mono text-neutral-950 truncate">
                        {alert.unitTypes.join(', ')} ·{' '}
                        {alert.listingType === 'both'
                          ? 'Buy & Rent'
                          : alert.listingType === 'sell'
                            ? 'Sale'
                            : 'Rent'}
                      </p>
                      <p className="text-neutral-500 truncate">
                        {alert.email}
                        {alert.maxBudget > 0 ? ` · Max ${formatINR(alert.maxBudget)}` : ''}
                        {alert.preferredLocation ? ` · ${alert.preferredLocation}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void toggleAlertActive(alert.id, !alert.active)}
                        className="px-2.5 py-1 border border-neutral-300 hover:border-neutral-950 cursor-pointer"
                      >
                        {alert.active ? 'Pause' : 'Resume'}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete alert"
                        onClick={() => void deletePropertyAlert(alert.id)}
                        className="p-1.5 border border-neutral-300 hover:bg-neutral-950 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Instant Live Preview Matches */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-end justify-between border-b border-neutral-200 pb-4">
            <div>
              <h2 className="font-serif text-2xl font-medium text-neutral-950">
                Current Matching Listings
              </h2>
              <p className="text-xs text-neutral-500 mt-1">
                Live preview of residences matching your selected criteria right now.
              </p>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums">
              {liveMatches.length} {liveMatches.length === 1 ? 'match' : 'matches'}
            </span>
          </div>

          {liveMatches.length === 0 ? (
            <div className="border border-neutral-200 p-10 text-center space-y-2">
              <p className="font-serif text-xl text-neutral-950">No exact match right now</p>
              <p className="text-xs text-neutral-600">
                Activate your alert rule on the left—you will be notified immediately when we add a
                matching residence.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {liveMatches.slice(0, 4).map((p) => (
                <PropertyCard
                  key={p.id}
                  property={p}
                  isSaved={savedIds.includes(p.id)}
                  onToggleSave={onToggleSave}
                  onSelect={onSelectProperty}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
