import React, { useState } from 'react';
import { Check, MapPin, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitInquiry } from '../lib/firestoreService';
import { formatPhoneDisplay, isValidEmailFormat } from '../lib/format';
import type { ListingType, UnitType } from '../types';
import { UNIT_TYPES, VALIDATION_BOUNDS } from '../types';

export function ContactView() {
  const { user, siteSettings, showToast } = useApp();
  const [clientName, setClientName] = useState(user?.displayName || '');
  const [clientEmail, setClientEmail] = useState(user?.email || '');
  const [clientPhone, setClientPhone] = useState('');
  const [listingType, setListingType] = useState<ListingType | 'general'>('general');
  const [unitType, setUnitType] = useState<UnitType | 'Any'>('Any');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (clientName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmailFormat(clientEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (clientPhone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Please tell us how we can assist you.');
      return;
    }

    setSubmitting(true);
    try {
      await submitInquiry({
        propertyId: 'general',
        propertyTitle: 'General Brokerage Consultation',
        propertyOwnerId: 'unique_enterprises_broker',
        listingType,
        unitType,
        clientName,
        clientEmail,
        clientPhone,
        message,
      });
      setSubmitted(true);
      setMessage('');
      showToast('Consultation request received.');
    } catch {
      setError('Unable to submit right now. Please call any of our direct lines.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="max-w-2xl space-y-2 pb-8 border-b border-neutral-200">
        <p className="text-xs font-medium text-neutral-500">Advisory & Support</p>
        <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-tight text-neutral-950">
          Contact {siteSettings.companyName}
        </h1>
        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
          Reach our brokerage desk for property valuations, private site visits, mandate listings,
          and corporate lease inquiries.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Details */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-neutral-500">Direct Phone Numbers</h2>
            <div className="space-y-2.5">
              {siteSettings.phoneNumbers.map((num, idx) => (
                <a
                  key={num}
                  href={`tel:+91${num.replace(/\D/g, '')}`}
                  className="flex items-center justify-between p-4 border border-neutral-200 hover:border-neutral-950 transition-colors"
                >
                  <div>
                    <p className="font-mono text-lg font-medium tabular-nums text-neutral-950">
                      {formatPhoneDisplay(num)}
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {idx === 0
                        ? 'Founder & Principal Advisory'
                        : idx === 1
                          ? 'Sales, Mandates & Viewings'
                          : 'Rentals & Client Support'}
                    </p>
                  </div>
                  <Phone className="w-4 h-4 text-neutral-700" />
                </a>
              ))}
            </div>
          </div>

          <div className="border-t border-neutral-200 pt-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-neutral-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-neutral-500">Office Desk</p>
                <p className="text-neutral-800">{siteSettings.officeAddress}</p>
              </div>
            </div>
          </div>

          <div className="border border-neutral-200 bg-neutral-50 p-6 space-y-3">
            <div>
              <p className="text-xs text-neutral-500">Founder of {siteSettings.companyName}</p>
              <p className="font-serif text-xl font-medium text-neutral-950">
                {siteSettings.founderName}
              </p>
            </div>
            <div className="border-t border-neutral-200 pt-3">
              <p className="text-xs text-neutral-500">Created By</p>
              <p className="font-serif text-xl font-medium text-neutral-950">
                {siteSettings.createdBy}
              </p>
            </div>
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-7 border border-neutral-200 p-6 sm:p-10 space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-medium text-neutral-950">
              Professional Inquiry Form
            </h2>
            <p className="text-xs text-neutral-600 mt-1">
              All messages are logged directly into the Unique Enterprises client inquiry tracking
              system.
            </p>
          </div>

          {submitted ? (
            <div className="border border-neutral-950 bg-neutral-50 p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Check className="w-4 h-4" />
                <span>Inquiry Logged Successfully</span>
              </div>
              <p className="text-sm text-neutral-600">
                Thank you, {clientName}. Our team will follow up promptly via phone or email.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs font-medium underline underline-offset-4 cursor-pointer"
              >
                Submit another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_BOUNDS.NAME_MAX}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={VALIDATION_BOUNDS.PHONE_MAX}
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  maxLength={VALIDATION_BOUNDS.EMAIL_MAX}
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Requirement Type
                  </label>
                  <select
                    value={listingType}
                    onChange={(e) => setListingType(e.target.value as ListingType | 'general')}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 bg-white focus:border-neutral-950 focus:outline-none min-h-[44px]"
                  >
                    <option value="general">General Consultation / List Property</option>
                    <option value="sell">Buying / Selling Property</option>
                    <option value="rent">Renting / Leasing Property</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Preferred Unit Size
                  </label>
                  <select
                    value={unitType}
                    onChange={(e) => setUnitType(e.target.value as UnitType | 'Any')}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 bg-white focus:border-neutral-950 focus:outline-none min-h-[44px]"
                  >
                    <option value="Any">Any Configuration</option>
                    {UNIT_TYPES.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Details & Message
                </label>
                <textarea
                  rows={5}
                  required
                  maxLength={VALIDATION_BOUNDS.MESSAGE_MAX}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your target locality, budget, timeline, or property details if you wish to sell or rent out a residence…"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none resize-y"
                />
              </div>

              {error && (
                <p className="text-xs font-medium border border-neutral-950 bg-neutral-50 px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-3 bg-neutral-950 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors cursor-pointer min-h-[44px]"
              >
                {submitting ? 'Sending…' : 'Submit Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
