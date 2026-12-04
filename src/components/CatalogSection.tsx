import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { FurnishingType, ListingType, Property, UnitType } from '../types';
import { FURNISHING_TYPES, UNIT_TYPES } from '../types';
import { PropertyCard } from './PropertyCard';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'area_desc' | 'views_desc';

interface CatalogSectionProps {
  mode: ListingType;
  properties: Property[];
  initialUnit?: UnitType | 'ALL';
  initialQuery?: string;
  savedIds: string[];
  onToggleSave: (property: Property) => void;
  onSelectProperty: (property: Property) => void;
  onSwitchMode: (mode: ListingType) => void;
  onOpenAlerts: () => void;
}

export function CatalogSection({
  mode,
  properties,
  initialUnit = 'ALL',
  initialQuery = '',
  savedIds,
  onToggleSave,
  onSelectProperty,
  onSwitchMode,
  onOpenAlerts,
}: CatalogSectionProps) {
  const [unitFilter, setUnitFilter] = useState<UnitType | 'ALL'>(initialUnit);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [furnishingFilter, setFurnishingFilter] = useState<FurnishingType | 'ALL'>('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const modeProperties = useMemo(
    () => properties.filter((p) => p.listingType === mode),
    [properties, mode]
  );

  const unitCounts = useMemo(() => {
    const counts: Record<UnitType, number> = { '1BHK': 0, '2BHK': 0, '3BHK': 0, '4BHK': 0 };
    for (const p of modeProperties) {
      if (counts[p.unitType] !== undefined) counts[p.unitType] += 1;
    }
    return counts;
  }, [modeProperties]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const rows = modeProperties.filter((p) => {
      if (unitFilter !== 'ALL' && p.unitType !== unitFilter) return false;
      if (furnishingFilter !== 'ALL' && p.furnishing !== furnishingFilter) return false;
      if (onlyAvailable && p.status !== 'available') return false;
      if (q) {
        const hay = `${p.title} ${p.location} ${p.city} ${p.address || ''} ${p.unitType} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (sortBy) {
      case 'price_asc':
        return [...rows].sort((a, b) => a.price - b.price);
      case 'price_desc':
        return [...rows].sort((a, b) => b.price - a.price);
      case 'area_desc':
        return [...rows].sort((a, b) => b.areaSqFt - a.areaSqFt);
      case 'views_desc':
        return [...rows].sort((a, b) => b.viewsCount - a.viewsCount);
      default:
        return rows;
    }
  }, [modeProperties, unitFilter, furnishingFilter, onlyAvailable, searchQuery, sortBy]);

  const resetFilters = () => {
    setUnitFilter('ALL');
    setSearchQuery('');
    setFurnishingFilter('ALL');
    setOnlyAvailable(false);
    setSortBy('newest');
  };

  const hasActiveFilters =
    unitFilter !== 'ALL' ||
    searchQuery.trim().length > 0 ||
    furnishingFilter !== 'ALL' ||
    onlyAvailable;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-neutral-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-neutral-500">
            {mode === 'sell' ? 'Sale Portfolio' : 'Rental & Lease Portfolio'}
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-tight text-neutral-950">
            {mode === 'sell' ? 'Residences for Sale' : 'Residences for Rent'}
          </h1>
          <p className="text-sm sm:text-base text-neutral-600">
            {mode === 'sell'
              ? 'Verified 1BHK, 2BHK, 3BHK, and 4BHK properties available for direct purchase and registration.'
              : 'Move-in ready 1BHK, 2BHK, 3BHK, and 4BHK apartments curated for family and corporate leasing.'}
          </p>
        </div>

        {/* Interactive Module Switch */}
        <div className="inline-flex border border-neutral-300 bg-neutral-50 p-1 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => onSwitchMode('sell')}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer transition-colors ${
              mode === 'sell'
                ? 'bg-neutral-950 text-white'
                : 'text-neutral-700 hover:text-neutral-950'
            }`}
          >
            Buy ({properties.filter((p) => p.listingType === 'sell').length})
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('rent')}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer transition-colors ${
              mode === 'rent'
                ? 'bg-neutral-950 text-white'
                : 'text-neutral-700 hover:text-neutral-950'
            }`}
          >
            Rent ({properties.filter((p) => p.listingType === 'rent').length})
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="space-y-4">
        {/* 1BHK, 2BHK, 3BHK, 4BHK Interactive Segmented Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Unit type filter">
            <button
              type="button"
              onClick={() => setUnitFilter('ALL')}
              className={`px-4 py-2.5 text-xs font-medium border min-h-[42px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                unitFilter === 'ALL'
                  ? 'bg-neutral-950 text-white border-neutral-950'
                  : 'bg-white text-neutral-800 border-neutral-300 hover:border-neutral-950'
              }`}
            >
              All Units ({modeProperties.length})
            </button>
            {UNIT_TYPES.map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => setUnitFilter(unit)}
                className={`px-4 py-2.5 text-xs font-mono tabular-nums font-medium border min-h-[42px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  unitFilter === unit
                    ? 'bg-neutral-950 text-white border-neutral-950'
                    : 'bg-white text-neutral-800 border-neutral-300 hover:border-neutral-950'
                }`}
              >
                {unit} ({unitCounts[unit]})
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenAlerts}
            className="text-xs font-medium text-neutral-950 underline underline-offset-4 hover:text-neutral-600 cursor-pointer whitespace-nowrap shrink-0"
          >
            Get email alerts for new {unitFilter === 'ALL' ? '' : `${unitFilter} `}matches
          </button>
        </div>

        {/* Search, Furnishing, Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by locality, city, or building name…"
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[44px]"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by furnishing"
              value={furnishingFilter}
              onChange={(e) => setFurnishingFilter(e.target.value as FurnishingType | 'ALL')}
              className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 bg-white focus:border-neutral-950 focus:outline-none min-h-[44px]"
            >
              <option value="ALL">All Furnishing</option>
              {FURNISHING_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Sort listings"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 bg-white focus:border-neutral-950 focus:outline-none min-h-[44px]"
            >
              <option value="newest">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="area_desc">Area: Largest</option>
              <option value="views_desc">Most Viewed</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center">
            <button
              type="button"
              onClick={() => setOnlyAvailable((v) => !v)}
              className={`w-full px-3 py-2.5 text-xs font-medium border min-h-[44px] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                onlyAvailable
                  ? 'bg-neutral-950 text-white border-neutral-950'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="whitespace-nowrap">Available Only</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-neutral-500 pt-1">
          <p className="font-mono tabular-nums">
            Showing {filtered.length} of {modeProperties.length}{' '}
            {mode === 'sell' ? 'sale' : 'rental'} listings
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-neutral-950 font-medium hover:underline cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="border border-neutral-200 bg-neutral-50 py-16 px-6 text-center space-y-4">
          <h3 className="font-serif text-2xl font-medium text-neutral-950">
            No matching residences found
          </h3>
          <p className="text-sm text-neutral-600 max-w-md mx-auto">
            Adjust your unit filter or search term, or register an automated email alert so we
            notify you the moment a matching home arrives.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 cursor-pointer min-h-[42px]"
            >
              Show All Listings
            </button>
            <button
              type="button"
              onClick={onOpenAlerts}
              className="px-5 py-2.5 border border-neutral-950 text-neutral-950 text-xs font-medium hover:bg-neutral-100 cursor-pointer min-h-[42px]"
            >
              Create Match Alert
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              isSaved={savedIds.includes(property.id)}
              onToggleSave={onToggleSave}
              onSelect={onSelectProperty}
            />
          ))}
        </div>
      )}
    </section>
  );
}
