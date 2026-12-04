import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Trash2, Upload, X } from 'lucide-react';
import type {
  FurnishingType,
  ListingType,
  Property,
  PropertyStatus,
  UnitType,
} from '../types';
import {
  FURNISHING_TYPES,
  PROPERTY_STATUS_LABELS,
  UNIT_TYPES,
  VALIDATION_BOUNDS,
} from '../types';
import { CURATED_PHOTO_PRESETS, GALLERY_ASSETS } from '../data/seedData';
import { useApp } from '../context/AppContext';
import {
  createProperty,
  doesPropertyMatchAlert,
  updateProperty,
} from '../lib/firestoreService';
import { compressImageFileToDataUrl } from '../lib/format';
import { SafeImage } from './SafeImage';

interface PropertyEditorModalProps {
  open: boolean;
  editingProperty: Property | null;
  defaultListingType?: ListingType;
  onClose: () => void;
}

const DEFAULT_AMENITIES = [
  '24/7 Security',
  'Covered Parking',
  'High-Speed Lift',
  'Power Backup',
];

export function PropertyEditorModal({
  open,
  editingProperty,
  defaultListingType = 'sell',
  onClose,
}: PropertyEditorModalProps) {
  const { isAdmin, alerts, siteSettings, showToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [listingType, setListingType] = useState<ListingType>(defaultListingType);
  const [unitType, setUnitType] = useState<UnitType>('3BHK');
  const [price, setPrice] = useState('');
  const [deposit, setDeposit] = useState('0');
  const [maintenance, setMaintenance] = useState('0');
  const [areaSqFt, setAreaSqFt] = useState('1200');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('Pune');
  const [address, setAddress] = useState('');
  const [furnishing, setFurnishing] = useState<FurnishingType>('Semi-Furnished');
  const [floor, setFloor] = useState('6th of 14');
  const [parking, setParking] = useState('1 Covered Bay');
  const [bathrooms, setBathrooms] = useState('2');
  const [balconies, setBalconies] = useState('1');
  const [facing, setFacing] = useState('East');
  const [possession, setPossession] = useState('Ready to Move');
  const [status, setStatus] = useState<PropertyStatus>('available');
  const [featured, setFeatured] = useState(false);
  const [ownerPhone, setOwnerPhone] = useState(siteSettings.phoneNumbers[0] || '9890088202');
  const [photos, setPhotos] = useState<string[]>([GALLERY_ASSETS.residence3BHK]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [convertMonochrome, setConvertMonochrome] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [amenities, setAmenities] = useState<string[]>(DEFAULT_AMENITIES);
  const [amenityInput, setAmenityInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProperty) {
      setTitle(editingProperty.title);
      setDescription(editingProperty.description);
      setListingType(editingProperty.listingType);
      setUnitType(editingProperty.unitType);
      setPrice(String(editingProperty.price));
      setDeposit(String(editingProperty.deposit || 0));
      setMaintenance(String(editingProperty.maintenance || 0));
      setAreaSqFt(String(editingProperty.areaSqFt));
      setLocation(editingProperty.location);
      setCity(editingProperty.city);
      setAddress(editingProperty.address || '');
      setFurnishing(editingProperty.furnishing);
      setFloor(editingProperty.floor);
      setParking(editingProperty.parking);
      setBathrooms(String(editingProperty.bathrooms));
      setBalconies(String(editingProperty.balconies));
      setFacing(editingProperty.facing);
      setPossession(editingProperty.possession);
      setStatus(editingProperty.status);
      setFeatured(Boolean(editingProperty.featured));
      setOwnerPhone(editingProperty.ownerPhone || siteSettings.phoneNumbers[0] || '9890088202');
      setPhotos(
        editingProperty.photos.length > 0 ? [...editingProperty.photos] : [GALLERY_ASSETS.modern2BHK]
      );
      setAmenities([...editingProperty.amenities]);
    } else {
      setTitle('');
      setDescription('');
      setListingType(defaultListingType);
      setUnitType('3BHK');
      setPrice(defaultListingType === 'rent' ? '45000' : '12500000');
      setDeposit(defaultListingType === 'rent' ? '150000' : '0');
      setMaintenance(defaultListingType === 'rent' ? '3500' : '6000');
      setAreaSqFt('1350');
      setLocation('');
      setCity('Pune');
      setAddress('');
      setFurnishing('Semi-Furnished');
      setFloor('8th of 16');
      setParking('1 Covered Bay');
      setBathrooms('2');
      setBalconies('2');
      setFacing('East');
      setPossession(defaultListingType === 'rent' ? 'Immediate Lease' : 'Ready to Move');
      setStatus('available');
      setFeatured(false);
      setOwnerPhone(siteSettings.phoneNumbers[0] || '9890088202');
      setPhotos([
        defaultListingType === 'rent'
          ? GALLERY_ASSETS.rentalLoft3BHK
          : GALLERY_ASSETS.residence3BHK,
      ]);
      setAmenities(DEFAULT_AMENITIES);
    }
  }, [open, editingProperty, defaultListingType, siteSettings.phoneNumbers]);

  const potentialMatches = useMemo(() => {
    if (!isAdmin || editingProperty) return 0;
    const priceNum = Number(price) || 0;
    if (priceNum <= 0) return 0;
    const draft: Property = {
      id: 'draft',
      title,
      description,
      listingType,
      unitType,
      price: priceNum,
      deposit: Number(deposit) || 0,
      maintenance: Number(maintenance) || 0,
      areaSqFt: Number(areaSqFt) || 1000,
      location,
      city,
      address,
      furnishing,
      floor,
      parking,
      bathrooms: Number(bathrooms) || 1,
      balconies: Number(balconies) || 0,
      facing,
      possession,
      status,
      featured,
      photos,
      amenities,
      viewsCount: 0,
      inquiriesCount: 0,
      ownerId: 'draft',
      ownerName: 'draft',
    };
    return alerts.filter((a) => doesPropertyMatchAlert(draft, a)).length;
  }, [
    isAdmin,
    editingProperty,
    alerts,
    title,
    description,
    listingType,
    unitType,
    price,
    deposit,
    maintenance,
    areaSqFt,
    location,
    city,
    address,
    furnishing,
    floor,
    parking,
    bathrooms,
    balconies,
    facing,
    possession,
    status,
    featured,
    photos,
    amenities,
  ]);

  if (!open) return null;

  const handleAddPhotoUrl = () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    if (photos.length >= VALIDATION_BOUNDS.MAX_PHOTOS) {
      setError(`Maximum ${VALIDATION_BOUNDS.MAX_PHOTOS} photos per listing.`);
      return;
    }
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
      setError('Enter a valid https:// image URL or local asset path.');
      return;
    }
    setPhotos((prev) => [...prev, trimmed]);
    setPhotoUrlInput('');
    setError(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      const remaining = VALIDATION_BOUNDS.MAX_PHOTOS - photos.length;
      const toProcess = Array.from(files).slice(0, remaining);
      const uploaded: string[] = [];
      for (const file of toProcess) {
        const dataUrl = await compressImageFileToDataUrl(file, convertMonochrome);
        uploaded.push(dataUrl);
      }
      setPhotos((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setPhotos(next);
  };

  const removePhoto = (idx: number) => {
    if (photos.length <= 1) {
      setError('At least one property photo is required.');
      return;
    }
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const addAmenity = () => {
    const trimmed = amenityInput.trim();
    if (!trimmed) return;
    if (amenities.length >= VALIDATION_BOUNDS.MAX_AMENITIES) return;
    if (!amenities.includes(trimmed)) {
      setAmenities((prev) => [...prev, trimmed]);
    }
    setAmenityInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < VALIDATION_BOUNDS.TITLE_MIN) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < VALIDATION_BOUNDS.DESC_MIN) {
      setError('Description must be at least 10 characters.');
      return;
    }
    if (Number(price) <= 0) {
      setError('Please enter a valid price greater than 0.');
      return;
    }
    if (Number(areaSqFt) < 100) {
      setError('Built-up area must be at least 100 sq.ft.');
      return;
    }
    if (location.trim().length < 2 || city.trim().length < 2) {
      setError('Location and city are required.');
      return;
    }
    if (photos.length === 0) {
      setError('Add at least one property photo.');
      return;
    }

    const totalPhotoChars = photos.reduce((sum, p) => sum + p.length, 0);
    if (totalPhotoChars > 820000) {
      setError(
        'Combined uploaded photo size is too large for a single record. Keep at most 4 uploaded files or use image URLs.'
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        description,
        listingType,
        unitType,
        price: Number(price),
        deposit: Number(deposit) || 0,
        maintenance: Number(maintenance) || 0,
        areaSqFt: Number(areaSqFt),
        location,
        city,
        address,
        furnishing,
        floor,
        parking,
        bathrooms: Number(bathrooms) || 1,
        balconies: Number(balconies) || 0,
        facing,
        possession,
        status,
        featured,
        photos,
        amenities,
        ownerPhone,
      };

      if (editingProperty && !editingProperty.id.startsWith('seed_')) {
        await updateProperty(editingProperty.id, payload, isAdmin);
        showToast('Listing updated successfully.');
      } else {
        const res = await createProperty(payload, isAdmin, alerts, siteSettings);
        if (res.matchedCount > 0) {
          showToast(
            `Listing published. ${res.matchedCount} automated email match notification${
              res.matchedCount === 1 ? '' : 's'
            } queued.`
          );
        } else {
          showToast('Listing published successfully.');
        }
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? 'Could not save listing. Verify you are signed in with a verified email.'
          : 'Save failed.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-start justify-center overflow-y-auto p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={editingProperty ? 'Edit Listing' : 'Add New Listing'}
      onClick={onClose}
    >
      <div
        className="bg-white text-neutral-950 w-full max-w-4xl sm:my-6 border border-neutral-300 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white border-b border-neutral-200 px-5 sm:px-8 h-16 flex items-center justify-between">
          <div>
            <p className="text-xs text-neutral-500">Property Management</p>
            <h2 className="font-serif text-xl font-medium">
              {editingProperty ? 'Edit Property Listing' : 'Add New Property Listing'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="w-10 h-10 inline-flex items-center justify-center border border-neutral-300 hover:bg-neutral-950 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-8 space-y-8">
          {/* Core Classification */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Module</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['sell', 'rent'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setListingType(t)}
                    className={`py-2.5 text-xs font-medium border cursor-pointer min-h-[42px] ${
                      listingType === t
                        ? 'bg-neutral-950 text-white border-neutral-950'
                        : 'bg-white text-neutral-700 border-neutral-300'
                    }`}
                  >
                    {t === 'sell' ? 'For Sale' : 'For Rent'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Unit Size</label>
              <select
                value={unitType}
                onChange={(e) => setUnitType(e.target.value as UnitType)}
                className="w-full px-3 py-2.5 text-sm font-mono border border-neutral-300 bg-white focus:border-neutral-950 focus:outline-none min-h-[42px]"
              >
                {UNIT_TYPES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 bg-white focus:border-neutral-950 focus:outline-none min-h-[42px]"
              >
                {(Object.keys(PROPERTY_STATUS_LABELS) as PropertyStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {PROPERTY_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Property Title
              </label>
              <input
                type="text"
                required
                maxLength={VALIDATION_BOUNDS.TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The Monolith 3BHK Corner Residence"
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Property Description ({description.length}/{VALIDATION_BOUNDS.DESC_MAX})
              </label>
              <textarea
                rows={4}
                required
                maxLength={VALIDATION_BOUNDS.DESC_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe architectural layout, natural light, materials, views, and neighborhood access…"
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none"
              />
            </div>
          </div>

          {/* Pricing & Area */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-neutral-200 pt-6">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {listingType === 'sell' ? 'Sale Price (INR ₹)' : 'Monthly Rent (INR ₹)'}
              </label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Security Deposit (INR ₹)
              </label>
              <input
                type="number"
                min={0}
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Maintenance / mo (INR ₹)
              </label>
              <input
                type="number"
                min={0}
                value={maintenance}
                onChange={(e) => setMaintenance(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Built-Up Area (sq.ft)
              </label>
              <input
                type="number"
                required
                min={100}
                max={100000}
                value={areaSqFt}
                onChange={(e) => setAreaSqFt(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
              />
            </div>
          </div>

          {/* Location */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-neutral-200 pt-6">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Locality</label>
              <input
                type="text"
                required
                maxLength={VALIDATION_BOUNDS.LOCATION_MAX}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Koregaon Park"
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">City</label>
              <input
                type="text"
                required
                maxLength={VALIDATION_BOUNDS.CITY_MAX}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Pune"
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Contact Phone
              </label>
              <input
                type="tel"
                maxLength={VALIDATION_BOUNDS.PHONE_MAX}
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Street Address / Tower (optional)
              </label>
              <input
                type="text"
                maxLength={VALIDATION_BOUNDS.ADDRESS_MAX}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Tower, wing, street name"
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
              />
            </div>
          </div>

          {/* Specs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 border-t border-neutral-200 pt-6">
            <div className="col-span-2 sm:col-span-1 lg:col-span-2">
              <label className="block text-xs font-medium text-neutral-700 mb-1">Furnishing</label>
              <select
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 bg-white min-h-[42px]"
              >
                {FURNISHING_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Floor</label>
              <input
                type="text"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Parking</label>
              <input
                type="text"
                value={parking}
                onChange={(e) => setParking(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Baths</label>
              <input
                type="number"
                min={1}
                max={20}
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono border border-neutral-300 min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Balconies</label>
              <input
                type="number"
                min={0}
                max={20}
                value={balconies}
                onChange={(e) => setBalconies(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono border border-neutral-300 min-h-[42px]"
              />
            </div>
            <div className="col-span-1 sm:col-span-1 lg:col-span-2">
              <label className="block text-xs font-medium text-neutral-700 mb-1">Facing</label>
              <input
                type="text"
                value={facing}
                onChange={(e) => setFacing(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 min-h-[42px]"
              />
            </div>
            <div className="col-span-1 sm:col-span-2 lg:col-span-2">
              <label className="block text-xs font-medium text-neutral-700 mb-1">Possession</label>
              <input
                type="text"
                value={possession}
                onChange={(e) => setPossession(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 min-h-[42px]"
              />
            </div>
            {isAdmin && (
              <div className="col-span-2 lg:col-span-2 flex items-end pb-2">
                <label className="inline-flex items-center gap-2.5 text-xs font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 accent-neutral-950"
                  />
                  <span>Feature on homepage</span>
                </label>
              </div>
            )}
          </div>

          {/* Photo Manager */}
          <div className="space-y-4 border-t border-neutral-200 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-neutral-950">
                  Property Photos ({photos.length}/{VALIDATION_BOUNDS.MAX_PHOTOS})
                </h3>
                <p className="text-xs text-neutral-500">
                  First photo acts as the cover image. Upload from device, paste a URL, or select a
                  curated gallery photo.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={convertMonochrome}
                  onChange={(e) => setConvertMonochrome(e.target.checked)}
                  className="accent-neutral-950"
                />
                <span>Convert uploads to B&amp;W</span>
              </label>
            </div>

            {/* Active Photo Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photos.map((url, idx) => (
                <div
                  key={`${url.slice(0, 32)}-${idx}`}
                  className="border border-neutral-300 bg-neutral-50 flex flex-col"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <SafeImage src={url} alt={`Property ${idx + 1}`} className="w-full h-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute top-1.5 left-1.5 bg-neutral-950 text-white text-[10px] font-mono px-1.5 py-0.5">
                        Cover
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between px-1.5 py-1 border-t border-neutral-200 bg-white">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => movePhoto(idx, -1)}
                        aria-label="Move photo left"
                        className="p-1 text-neutral-600 hover:text-neutral-950 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === photos.length - 1}
                        onClick={() => movePhoto(idx, 1)}
                        aria-label="Move photo right"
                        className="p-1 text-neutral-600 hover:text-neutral-950 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      aria-label="Remove photo"
                      className="p-1 text-neutral-500 hover:text-neutral-950 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Upload & URL Controls */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPhoto || photos.length >= VALIDATION_BOUNDS.MAX_PHOTOS}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium border border-neutral-950 bg-neutral-950 text-white hover:bg-neutral-800 disabled:opacity-40 cursor-pointer whitespace-nowrap min-h-[42px]"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingPhoto ? 'Compressing…' : 'Upload Photos'}</span>
              </button>

              <div className="flex flex-1 gap-2">
                <input
                  type="url"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  placeholder="Paste image URL (https://…)"
                  className="flex-1 px-3 py-2 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
                />
                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  className="px-4 py-2 text-xs font-medium border border-neutral-300 hover:border-neutral-950 cursor-pointer whitespace-nowrap min-h-[42px]"
                >
                  Add URL
                </button>
              </div>
            </div>

            {/* Curated Gallery Picker */}
            <div className="space-y-1.5">
              <p className="text-xs text-neutral-500">Quick-add from studio architectural gallery:</p>
              <div className="flex flex-wrap gap-2">
                {CURATED_PHOTO_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    disabled={photos.length >= VALIDATION_BOUNDS.MAX_PHOTOS}
                    onClick={() => {
                      if (!photos.includes(preset.url)) {
                        setPhotos((prev) => [...prev, preset.url]);
                      }
                    }}
                    className="px-2.5 py-1.5 text-xs border border-neutral-300 hover:border-neutral-950 bg-neutral-50 cursor-pointer disabled:opacity-40"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Amenities */}
          <div className="space-y-3 border-t border-neutral-200 pt-6">
            <h3 className="text-sm font-semibold text-neutral-950">Amenities</h3>
            <div className="flex flex-wrap gap-2">
              {amenities.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 text-xs border border-neutral-300 px-2.5 py-1 bg-neutral-50"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => setAmenities((prev) => prev.filter((a) => a !== item))}
                    aria-label={`Remove ${item}`}
                    className="text-neutral-500 hover:text-neutral-950 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 max-w-md">
              <input
                type="text"
                maxLength={60}
                value={amenityInput}
                onChange={(e) => setAmenityInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addAmenity();
                  }
                }}
                placeholder="Add amenity (e.g. Swimming Pool)"
                className="flex-1 px-3 py-2 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[40px]"
              />
              <button
                type="button"
                onClick={addAmenity}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium border border-neutral-300 hover:border-neutral-950 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          {potentialMatches > 0 && (
            <div className="border border-neutral-950 bg-neutral-50 px-4 py-3 text-xs text-neutral-800">
              Publishing this listing will automatically trigger{' '}
              <span className="font-mono font-semibold">{potentialMatches}</span> email match
              notification{potentialMatches === 1 ? '' : 's'} to active client alerts.
            </div>
          )}

          {error && (
            <p className="text-xs font-medium border border-neutral-950 bg-neutral-50 px-4 py-3">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-neutral-200 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium border border-neutral-300 hover:border-neutral-950 cursor-pointer min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-7 py-2.5 text-sm font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer min-h-[44px]"
            >
              {saving
                ? 'Saving…'
                : editingProperty
                  ? 'Save Changes'
                  : 'Publish Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
