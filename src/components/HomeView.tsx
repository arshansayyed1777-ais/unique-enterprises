import { useState } from 'react';
import { ArrowRight, Phone, Search } from 'lucide-react';
import type { AppView, DashboardModule, ListingType, Property, UnitType } from '../types';
import { UNIT_TYPES } from '../types';
import { useApp } from '../context/AppContext';
import { GALLERY_ASSETS } from '../data/seedData';
import { formatPhoneDisplay } from '../lib/format';
import { SafeImage } from './SafeImage';
import { PropertyCard } from './PropertyCard';

interface HomeViewProps {
  properties: Property[];
  savedIds: string[];
  onToggleSave: (property: Property) => void;
  onSelectProperty: (property: Property) => void;
  onBrowse: (mode: ListingType, unit?: UnitType | 'ALL', query?: string) => void;
  onOpenDashboard: (module: DashboardModule) => void;
  onNavigate: (view: AppView) => void;
}

export function HomeView({
  properties,
  savedIds,
  onToggleSave,
  onSelectProperty,
  onBrowse,
  onOpenDashboard,
  onNavigate,
}: HomeViewProps) {
  const { siteSettings } = useApp();
  const [heroMode, setHeroMode] = useState<ListingType>('sell');
  const [heroUnit, setHeroUnit] = useState<UnitType | 'ALL'>('ALL');
  const [heroQuery, setHeroQuery] = useState('');

  const sellCount = properties.filter((p) => p.listingType === 'sell').length;
  const rentCount = properties.filter((p) => p.listingType === 'rent').length;
  const featured = properties.filter((p) => p.featured).slice(0, 4);
  const displayFeatured = featured.length > 0 ? featured : properties.slice(0, 4);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onBrowse(heroMode, heroUnit, heroQuery);
  };

  return (
    <div className="bg-white">
      {/* Subtle announcement line when configured */}
      {siteSettings.announcementText && (
        <div className="bg-neutral-950 text-neutral-200 text-xs py-2.5 px-4 text-center">
          {siteSettings.announcementText}
        </div>
      )}

      {/* Hero Split — items-stretch for balanced height */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Typographic Anchor */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-2">
            <div className="space-y-5">
              <p className="text-xs font-medium text-neutral-500">
                Founded by {siteSettings.founderName} · Residential Brokerage
              </p>
              <h1
                className="font-serif font-medium tracking-tight text-neutral-950 leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
              >
                {siteSettings.heroHeadline}
              </h1>
              <p className="text-base text-neutral-600 leading-relaxed max-w-xl">
                {siteSettings.heroSubtitle}
              </p>
            </div>

            {/* Integrated Search & 1BHK-4BHK Selector */}
            <form
              onSubmit={handleHeroSearch}
              className="border border-neutral-300 bg-neutral-50 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3 border-b border-neutral-200 pb-3">
                <div className="inline-flex gap-1" role="group" aria-label="Listing module">
                  <button
                    type="button"
                    onClick={() => setHeroMode('sell')}
                    className={`px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors min-h-[38px] ${
                      heroMode === 'sell'
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    Buy Property
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroMode('rent')}
                    className={`px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors min-h-[38px] ${
                      heroMode === 'rent'
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    Rent Property
                  </button>
                </div>
                <span className="text-xs font-mono tabular-nums text-neutral-500 hidden sm:inline">
                  {heroMode === 'sell' ? `${sellCount} for sale` : `${rentCount} for rent`}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select BHK unit">
                <button
                  type="button"
                  onClick={() => setHeroUnit('ALL')}
                  className={`px-3 py-1.5 text-xs font-medium border cursor-pointer transition-colors min-h-[36px] ${
                    heroUnit === 'ALL'
                      ? 'bg-neutral-950 text-white border-neutral-950'
                      : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950'
                  }`}
                >
                  Any BHK
                </button>
                {UNIT_TYPES.map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setHeroUnit(unit)}
                    className={`px-3 py-1.5 text-xs font-mono tabular-nums font-medium border cursor-pointer transition-colors min-h-[36px] ${
                      heroUnit === unit
                        ? 'bg-neutral-950 text-white border-neutral-950'
                        : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Locality, city, or project…"
                    className="w-full pl-10 pr-3 py-2.5 text-sm bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[44px]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-neutral-950 text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  Explore Listings
                </button>
              </div>
            </form>
          </div>

          {/* Right Dominant Visual Anchor */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] lg:aspect-auto lg:h-full min-h-[320px] bg-neutral-950 overflow-hidden border border-neutral-200">
              <SafeImage
                src={GALLERY_ASSETS.heroExterior}
                alt="Cantilevered concrete and glass residential tower presented by Unique Enterprises"
                fallbackTitle="Unique Enterprises Architecture"
                className="w-full h-full object-cover"
                loading="eager"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6 text-white">
                <p className="text-xs text-neutral-300 font-mono tabular-nums">
                  Featured Architecture · 1BHK – 4BHK Collection
                </p>
                <p className="font-serif text-xl mt-1">
                  Private Viewings & Verified Valuations
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Quantitative Proof Strip Below Hero */}
        <div className="mt-10 pt-8 border-t border-b border-neutral-200 pb-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-neutral-950">
              {siteSettings.yearsExperience ?? 14}+ Years
            </p>
            <p className="text-xs text-neutral-500 mt-1">Direct Brokerage Advisory</p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-neutral-950">
              {(siteSettings.closedDealsCount ?? 640).toLocaleString('en-IN')}+
            </p>
            <p className="text-xs text-neutral-500 mt-1">Sales & Leases Closed</p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-neutral-950">
              {sellCount} Active
            </p>
            <p className="text-xs text-neutral-500 mt-1">Verified Properties for Sale</p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-neutral-950">
              {rentCount} Active
            </p>
            <p className="text-xs text-neutral-500 mt-1">Curated Homes for Rent</p>
          </div>
        </div>
      </section>

      {/* Featured Residences Collection */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-neutral-500">Selected Portfolio</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-neutral-950">
              Featured Residences
            </h2>
          </div>
          <div className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => onBrowse('sell', 'ALL', '')}
              className="inline-flex items-center gap-1.5 text-neutral-950 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              All for Sale <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onBrowse('rent', 'ALL', '')}
              className="inline-flex items-center gap-1.5 text-neutral-600 hover:text-neutral-950 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              All for Rent <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {displayFeatured.length === 0 ? (
          <div className="border border-neutral-200 bg-neutral-50 py-16 px-6 text-center space-y-4">
            <h3 className="font-serif text-2xl font-medium text-neutral-950">
              No properties listed yet
            </h3>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">
              Verified 1BHK, 2BHK, 3BHK, and 4BHK residences published by the Unique Enterprises
              team will appear here automatically.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onOpenDashboard('admin')}
                className="px-5 py-2.5 bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 cursor-pointer min-h-[42px]"
              >
                Broker Sign In / Add Listing
              </button>
              <button
                type="button"
                onClick={() => onNavigate('alerts')}
                className="px-5 py-2.5 border border-neutral-950 text-neutral-950 text-xs font-medium hover:bg-neutral-100 cursor-pointer min-h-[42px]"
              >
                Register Match Alert
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {displayFeatured.map((property, idx) => (
              <PropertyCard
                key={property.id}
                property={property}
                large={idx < 2}
                isSaved={savedIds.includes(property.id)}
                onToggleSave={onToggleSave}
                onSelect={onSelectProperty}
              />
            ))}
          </div>
        )}
      </section>

      {/* Specialized Sell & Rent Modules — Asymmetric Editorial Numbering */}
      <section className="bg-neutral-50 border-t border-b border-neutral-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-neutral-500">Dedicated Modules</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-neutral-950">
              Specialized dashboards for every role.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-neutral-200 p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="text-xs font-mono text-neutral-500">01. Sales Module</p>
                <h3 className="font-serif text-2xl font-medium text-neutral-950">
                  Sell & Acquisitions
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Track capital valuation, price per sq.ft., active offers, and publish new sale
                  mandates across 1BHK to 4BHK configurations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenDashboard('sell')}
                className="inline-flex items-center gap-2 text-xs font-medium text-neutral-950 border-b border-neutral-950 pb-1 self-start cursor-pointer hover:text-neutral-600 hover:border-neutral-600 transition-colors"
              >
                Open Sell Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white border border-neutral-200 p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="text-xs font-mono text-neutral-500">02. Leasing Module</p>
                <h3 className="font-serif text-2xl font-medium text-neutral-950">
                  Rent & Tenancy
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Monitor monthly rent rolls, security deposits, furnishing status, occupancy
                  pipeline, and incoming tenant visit requests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenDashboard('rent')}
                className="inline-flex items-center gap-2 text-xs font-medium text-neutral-950 border-b border-neutral-950 pb-1 self-start cursor-pointer hover:text-neutral-600 hover:border-neutral-600 transition-colors"
              >
                Open Rent Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-neutral-950 text-white border border-neutral-950 p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="text-xs font-mono text-neutral-400">03. Broker Control</p>
                <h3 className="font-serif text-2xl font-medium text-white">
                  Admin Command Panel
                </h3>
                <p className="text-sm text-neutral-300 leading-relaxed">
                  Full control over property descriptions, pricing, photos, client inquiry CRM,
                  automated email match alerts, live analytics, and site copy.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenDashboard('admin')}
                className="inline-flex items-center gap-2 text-xs font-medium text-white border-b border-white pb-1 self-start cursor-pointer hover:text-neutral-300 hover:border-neutral-300 transition-colors"
              >
                Open Admin Panel <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* About, Founder & Direct Support Lines */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium text-neutral-500">
              About {siteSettings.companyName}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-neutral-950">
              {siteSettings.aboutTitle}
            </h2>
            <p className="text-base text-neutral-600 leading-relaxed max-w-2xl">
              {siteSettings.aboutDescription}
            </p>
            <div className="pt-4 border-t border-neutral-200 max-w-xl">
              <div>
                <p className="text-xs text-neutral-500">Founder</p>
                <p className="font-serif text-xl font-medium text-neutral-950 mt-0.5">
                  {siteSettings.founderName}
                </p>
                <p className="text-xs text-neutral-600 mt-0.5">{siteSettings.companyName}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 border border-neutral-200 p-7 space-y-5">
            <div>
              <p className="text-xs font-medium text-neutral-500">
                Support & Professional Inquiries
              </p>
              <h3 className="font-serif text-2xl font-medium text-neutral-950 mt-1">
                Speak with our desk
              </h3>
            </div>
            <div className="space-y-2.5">
              {siteSettings.phoneNumbers.map((num, idx) => (
                <a
                  key={num}
                  href={`tel:+91${num.replace(/\D/g, '')}`}
                  className="flex items-center justify-between px-4 py-3 border border-neutral-200 hover:border-neutral-950 transition-colors"
                >
                  <div>
                    <p className="font-mono text-base font-medium tabular-nums text-neutral-950">
                      {formatPhoneDisplay(num)}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {idx === 0
                        ? 'Primary Advisory Desk'
                        : idx === 1
                          ? 'Sales & Site Visits'
                          : 'Rentals & Support'}
                    </p>
                  </div>
                  <Phone className="w-4 h-4 text-neutral-700" />
                </a>
              ))}
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('alerts')}
                className="flex-1 py-3 px-4 bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                Set Email Match Alert
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="flex-1 py-3 px-4 border border-neutral-950 text-neutral-950 text-xs font-medium hover:bg-neutral-100 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                Send Inquiry
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
