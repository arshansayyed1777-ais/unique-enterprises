import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Phone,
  X,
} from 'lucide-react';
import type { Property } from '../types';
import { PROPERTY_STATUS_LABELS, VALIDATION_BOUNDS } from '../types';
import { useApp } from '../context/AppContext';
import {
  calculateMonthlyEMI,
  formatINR,
  formatPhoneDisplay,
  formatPricePerSqFt,
  isValidEmailFormat,
} from '../lib/format';
import {
  incrementPropertyView,
  recordAnalyticsEvent,
  submitInquiry,
} from '../lib/firestoreService';
import { SafeImage } from './SafeImage';

interface PropertyDetailModalProps {
  property: Property | null;
  onClose: () => void;
  isSaved: boolean;
  onToggleSave: (property: Property) => void;
}

export function PropertyDetailModal({
  property,
  onClose,
  isSaved,
  onToggleSave,
}: PropertyDetailModalProps) {
  const { user, siteSettings, showToast } = useApp();
  const [photoIdx, setPhotoIdx] = useState(0);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [preferredVisitDate, setPreferredVisitDate] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!property) return;
    setPhotoIdx(0);
    setSubmitted(false);
    setFormError(null);
    setClientName(user?.displayName || '');
    setClientEmail(user?.email || '');
    setMessage(
      `I am interested in ${property.title} (${property.unitType}, ${
        property.listingType === 'sell' ? 'For Sale' : 'For Rent'
      }) in ${property.location}. Please share availability for a site visit.`
    );
    void incrementPropertyView(property);
  }, [property, user]);

  useEffect(() => {
    if (!property) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [property, onClose]);

  if (!property) return null;

  const photos = property.photos.length > 0 ? property.photos : [''];
  const currentPhoto = photos[photoIdx] || photos[0];
  const monthlyEmi =
    property.listingType === 'sell' ? calculateMonthlyEMI(property.price) : 0;

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (clientName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidEmailFormat(clientEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (clientPhone.replace(/\D/g, '').length < 7) {
      setFormError('Please enter a valid phone number.');
      return;
    }
    if (message.trim().length < 5) {
      setFormError('Please include a short message.');
      return;
    }

    setSubmitting(true);
    try {
      await submitInquiry(
        {
          propertyId: property.id,
          propertyTitle: property.title,
          propertyOwnerId: property.ownerId,
          listingType: property.listingType,
          unitType: property.unitType,
          clientName,
          clientEmail,
          clientPhone,
          message,
          preferredVisitDate,
        },
        property
      );
      setSubmitted(true);
      showToast('Inquiry submitted to Unique Enterprises.');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? 'Could not submit inquiry right now. Please try calling us directly.'
          : 'Submission failed.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-start justify-center overflow-y-auto p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={property.title}
      onClick={onClose}
    >
      <div
        className="bg-white text-neutral-950 w-full max-w-5xl sm:my-6 border border-neutral-300 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-white border-b border-neutral-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-neutral-500 font-medium truncate">
              {property.listingType === 'sell' ? 'For Sale' : 'For Rent'} · {property.unitType} ·{' '}
              {PROPERTY_STATUS_LABELS[property.status]}
            </p>
            <h2 className="font-serif text-lg sm:text-xl font-medium truncate">
              {property.title}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(property)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border min-h-[40px] cursor-pointer transition-colors ${
                isSaved
                  ? 'bg-neutral-950 text-white border-neutral-950'
                  : 'bg-white text-neutral-950 border-neutral-300 hover:border-neutral-950'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close property details"
              className="w-10 h-10 inline-flex items-center justify-center border border-neutral-300 hover:bg-neutral-950 hover:text-white hover:border-neutral-950 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Photo Gallery */}
        <div className="relative bg-neutral-100 aspect-[16/9] max-h-[520px] w-full overflow-hidden">
          <SafeImage
            src={currentPhoto}
            alt={`${property.title} photo ${photoIdx + 1}`}
            fallbackTitle={property.title}
            className="w-full h-full object-cover"
            loading="eager"
          />
          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() => setPhotoIdx((i) => (i === 0 ? photos.length - 1 : i - 1))}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/95 text-neutral-950 border border-neutral-300 flex items-center justify-center hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => setPhotoIdx((i) => (i === photos.length - 1 ? 0 : i + 1))}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/95 text-neutral-950 border border-neutral-300 flex items-center justify-center hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 right-4 bg-neutral-950/90 text-white px-3 py-1 text-xs font-mono tabular-nums">
                {photoIdx + 1} / {photos.length}
              </div>
            </>
          )}
        </div>

        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto px-4 sm:px-8 py-3 border-b border-neutral-200 bg-neutral-50">
            {photos.map((url, idx) => (
              <button
                key={`${url.slice(0, 40)}-${idx}`}
                type="button"
                onClick={() => setPhotoIdx(idx)}
                className={`w-20 h-14 shrink-0 overflow-hidden border-2 cursor-pointer transition-opacity ${
                  idx === photoIdx
                    ? 'border-neutral-950 opacity-100'
                    : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <SafeImage src={url} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-4 sm:p-8">
          {/* Left 7 cols: specs & description */}
          <div className="lg:col-span-7 space-y-8">
            <div className="pb-6 border-b border-neutral-200 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-neutral-600">
                  {property.address ? `${property.address}, ` : ''}
                  {property.location}, {property.city}
                </p>
                <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-neutral-950 mt-2">
                  {formatINR(property.price, property.listingType)}
                </p>
              </div>
              <div className="text-left sm:text-right text-xs font-mono tabular-nums text-neutral-600 space-y-1">
                {property.listingType === 'sell' ? (
                  <>
                    <p>{formatPricePerSqFt(property.price, property.areaSqFt)}</p>
                    <p>Est. EMI {formatINR(monthlyEmi)}/mo (20 yr @ 8.5%)</p>
                  </>
                ) : (
                  <>
                    <p>Security Deposit: {formatINR(property.deposit)}</p>
                    <p>Maintenance: {formatINR(property.maintenance)}/mo</p>
                  </>
                )}
              </div>
            </div>

            {/* Key Specifications */}
            <div>
              <h3 className="text-sm font-semibold text-neutral-950 mb-4">
                Specifications
              </h3>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 border-t border-neutral-200 pt-5 text-sm">
                <div>
                  <dt className="text-xs text-neutral-500">Configuration</dt>
                  <dd className="font-mono tabular-nums font-medium mt-0.5">{property.unitType}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Built-Up Area</dt>
                  <dd className="font-mono tabular-nums font-medium mt-0.5">
                    {property.areaSqFt.toLocaleString('en-IN')} sq.ft
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Furnishing</dt>
                  <dd className="font-medium mt-0.5">{property.furnishing}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Floor</dt>
                  <dd className="font-medium mt-0.5">{property.floor}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Bathrooms / Balconies</dt>
                  <dd className="font-mono tabular-nums font-medium mt-0.5">
                    {property.bathrooms} / {property.balconies}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Parking</dt>
                  <dd className="font-medium mt-0.5">{property.parking}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Facing</dt>
                  <dd className="font-medium mt-0.5">{property.facing}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Possession</dt>
                  <dd className="font-medium mt-0.5">{property.possession}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Maintenance</dt>
                  <dd className="font-mono tabular-nums font-medium mt-0.5">
                    {property.maintenance > 0 ? `${formatINR(property.maintenance)}/mo` : 'Included'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Description */}
            <div className="space-y-3 border-t border-neutral-200 pt-6">
              <h3 className="text-sm font-semibold text-neutral-950">Architectural Overview</h3>
              <p className="text-sm sm:text-base text-neutral-700 leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>

            {/* Amenities as clean typographic grid (zero pills) */}
            {property.amenities.length > 0 && (
              <div className="space-y-3 border-t border-neutral-200 pt-6">
                <h3 className="text-sm font-semibold text-neutral-950">Building Amenities</h3>
                <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 text-sm text-neutral-700">
                  {property.amenities.map((amenity) => (
                    <li key={amenity} className="flex items-center gap-2">
                      <span className="w-1 h-1 bg-neutral-950 shrink-0" aria-hidden="true" />
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Listing engagement metadata */}
            <div className="border-t border-neutral-200 pt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-neutral-500">
              <span>{property.viewsCount.toLocaleString('en-IN')} views</span>
              <span aria-hidden="true">·</span>
              <span>{property.inquiriesCount.toLocaleString('en-IN')} inquiries</span>
              <span aria-hidden="true">·</span>
              <span>Listed by {property.ownerName}</span>
            </div>
          </div>

          {/* Right 5 cols: Client Inquiry Form & Direct Support Lines */}
          <div className="lg:col-span-5 space-y-6">
            <div className="border border-neutral-200 bg-neutral-50 p-6 space-y-5">
              <div>
                <h3 className="font-serif text-xl font-medium text-neutral-950">
                  Schedule a Site Visit
                </h3>
                <p className="text-xs text-neutral-600 mt-1">
                  Submit an inquiry directly to {siteSettings.companyName}. Every request is
                  tracked in our lead desk.
                </p>
              </div>

              {submitted ? (
                <div className="border border-neutral-950 bg-white p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
                    <Check className="w-4 h-4" />
                    <span>Inquiry Received</span>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Thank you, {clientName}. Our broker advisor will contact you shortly on{' '}
                    <span className="font-mono text-neutral-950">{clientPhone}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="text-xs font-medium underline underline-offset-4 cursor-pointer"
                  >
                    Send another note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} className="space-y-4">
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
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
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
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Preferred Visit Date (optional)
                    </label>
                    <input
                      type="date"
                      value={preferredVisitDate}
                      onChange={(e) => setPreferredVisitDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Message
                    </label>
                    <textarea
                      rows={3}
                      required
                      maxLength={VALIDATION_BOUNDS.MESSAGE_MAX}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none resize-none"
                    />
                  </div>
                  {formError && (
                    <p className="text-xs text-neutral-950 font-medium border border-neutral-950 px-3 py-2 bg-white">
                      {formError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-4 bg-neutral-950 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors cursor-pointer min-h-[44px]"
                  >
                    {submitting ? 'Submitting Inquiry…' : 'Send Property Inquiry'}
                  </button>
                </form>
              )}
            </div>

            {/* Direct Phone Lines */}
            <div className="border border-neutral-200 p-6 space-y-3">
              <p className="text-xs font-medium text-neutral-500">
                Direct Advisory Lines — {siteSettings.founderName}
              </p>
              <div className="space-y-2">
                {siteSettings.phoneNumbers.map((num) => (
                  <a
                    key={num}
                    href={`tel:+91${num.replace(/\D/g, '')}`}
                    onClick={() => void recordAnalyticsEvent(property, 'call')}
                    className="flex items-center justify-between px-3.5 py-2.5 border border-neutral-200 hover:border-neutral-950 transition-colors text-sm"
                  >
                    <span className="font-mono tabular-nums font-medium">
                      {formatPhoneDisplay(num)}
                    </span>
                    <Phone className="w-3.5 h-3.5 text-neutral-600" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
