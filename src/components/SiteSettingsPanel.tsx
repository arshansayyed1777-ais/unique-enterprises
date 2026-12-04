import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { saveSiteSettings } from '../lib/firestoreService';
import type { SiteSettings } from '../types';

export function SiteSettingsPanel() {
  const { siteSettings, showToast } = useApp();
  const [form, setForm] = useState<SiteSettings>(siteSettings);
  const [newPhone, setNewPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(siteSettings);
  }, [siteSettings]);

  const addPhone = () => {
    const cleaned = newPhone.trim();
    if (cleaned.replace(/\D/g, '').length < 7) return;
    if (form.phoneNumbers.length >= 5) return;
    setForm((prev) => ({
      ...prev,
      phoneNumbers: [...prev.phoneNumbers, cleaned],
    }));
    setNewPhone('');
  };

  const removePhone = (idx: number) => {
    if (form.phoneNumbers.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      phoneNumbers: prev.phoneNumbers.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.phoneNumbers.length === 0) {
      setError('At least one support phone number is required.');
      return;
    }

    setSaving(true);
    try {
      await saveSiteSettings({ ...form, supportEmail: '' });
      showToast('Website settings updated live.');
    } catch {
      setError('Could not save settings. Ensure you are signed in with the admin account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-3xl">
      <div>
        <h2 className="font-serif text-2xl font-medium text-neutral-950">
          Site Content &amp; Branding Controls
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Changes saved here immediately update the public storefront, navigation wordmark, hero,
          about section, contact page, and footer across all devices.
        </p>
      </div>

      {/* Brand & Attribution */}
      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <h3 className="text-sm font-semibold text-neutral-950">Identity &amp; Attribution</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Company Name</label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Founder Name</label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.founderName}
              onChange={(e) => setForm({ ...form, founderName: e.target.value })}
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Created By</label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.createdBy}
              onChange={(e) => setForm({ ...form, createdBy: e.target.value })}
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Years Experience (Proof Strip)
            </label>
            <input
              type="number"
              min={0}
              max={200}
              value={form.yearsExperience ?? 14}
              onChange={(e) => setForm({ ...form, yearsExperience: Number(e.target.value) })}
              className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Closed Transactions (Proof Strip)
            </label>
            <input
              type="number"
              min={0}
              max={1000000}
              value={form.closedDealsCount ?? 640}
              onChange={(e) => setForm({ ...form, closedDealsCount: Number(e.target.value) })}
              className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
            />
          </div>
        </div>
      </div>

      {/* Homepage Editorial Copy */}
      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <h3 className="text-sm font-semibold text-neutral-950">Homepage Copy</h3>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Top Announcement Bar (leave blank to hide)
          </label>
          <input
            type="text"
            maxLength={200}
            value={form.announcementText || ''}
            onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">Hero Headline</label>
          <input
            type="text"
            required
            maxLength={180}
            value={form.heroHeadline}
            onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">Hero Subtitle</label>
          <textarea
            rows={3}
            required
            maxLength={400}
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">About Heading</label>
          <input
            type="text"
            required
            maxLength={160}
            value={form.aboutTitle}
            onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            About Description
          </label>
          <textarea
            rows={4}
            required
            maxLength={1200}
            value={form.aboutDescription}
            onChange={(e) => setForm({ ...form, aboutDescription: e.target.value })}
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none"
          />
        </div>
      </div>

      {/* Contact & Support Numbers */}
      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <h3 className="text-sm font-semibold text-neutral-950">
          Support Phone Numbers &amp; Office
        </h3>
        <div className="space-y-2">
          {form.phoneNumbers.map((num, idx) => (
            <div key={`${num}-${idx}`} className="flex items-center gap-2">
              <input
                type="tel"
                value={num}
                onChange={(e) => {
                  const next = [...form.phoneNumbers];
                  next[idx] = e.target.value;
                  setForm({ ...form, phoneNumbers: next });
                }}
                className="flex-1 px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[40px]"
              />
              <button
                type="button"
                disabled={form.phoneNumbers.length <= 1}
                onClick={() => removePhone(idx)}
                aria-label="Remove phone number"
                className="p-2.5 border border-neutral-300 hover:bg-neutral-950 hover:text-white disabled:opacity-30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {form.phoneNumbers.length < 5 && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Add another phone number…"
                className="flex-1 px-3 py-2 text-sm font-mono border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[40px]"
              />
              <button
                type="button"
                onClick={addPhone}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium border border-neutral-300 hover:border-neutral-950 cursor-pointer min-h-[40px]"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          )}
        </div>

        <div className="pt-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Office Address
          </label>
          <input
            type="text"
            required
            maxLength={300}
            value={form.officeAddress}
            onChange={(e) => setForm({ ...form, officeAddress: e.target.value })}
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
          />
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium border border-neutral-950 bg-neutral-50 px-4 py-3">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="px-7 py-3 bg-neutral-950 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 cursor-pointer min-h-[44px]"
      >
        {saving ? 'Saving Site Changes…' : 'Save Website Settings'}
      </button>
    </form>
  );
}
