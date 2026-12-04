import { Bookmark } from 'lucide-react';
import type { Property } from '../types';
import { PROPERTY_STATUS_LABELS } from '../types';
import { formatINR, formatPricePerSqFt } from '../lib/format';
import { SafeImage } from './SafeImage';

interface PropertyCardProps {
  property: Property;
  isSaved?: boolean;
  onToggleSave?: (property: Property) => void;
  onSelect: (property: Property) => void;
  large?: boolean;
}

export function PropertyCard({
  property,
  isSaved = false,
  onToggleSave,
  onSelect,
  large = false,
}: PropertyCardProps) {
  const coverPhoto = property.photos[0];
  const isAvailable = property.status === 'available';

  return (
    <article className="group border border-neutral-200 bg-white flex flex-col transition-colors duration-200 hover:border-neutral-950">
      <div
        className={`relative overflow-hidden bg-neutral-100 cursor-pointer ${
          large ? 'aspect-[16/10]' : 'aspect-[4/3]'
        }`}
        onClick={() => onSelect(property)}
      >
        <SafeImage
          src={coverPhoto}
          alt={`${property.title} — ${property.unitType} in ${property.location}`}
          fallbackTitle={property.title}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        {!isAvailable && (
          <div className="absolute inset-0 bg-black/45 flex items-end p-4">
            <span className="text-xs font-mono tracking-wide text-white bg-neutral-950 px-2.5 py-1">
              {PROPERTY_STATUS_LABELS[property.status]}
            </span>
          </div>
        )}
        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(property);
            }}
            aria-label={isSaved ? 'Remove from saved shortlist' : 'Save to shortlist'}
            className={`absolute top-3 right-3 w-10 h-10 flex items-center justify-center border transition-colors cursor-pointer ${
              isSaved
                ? 'bg-neutral-950 text-white border-neutral-950'
                : 'bg-white/95 text-neutral-950 border-neutral-300 hover:bg-neutral-950 hover:text-white hover:border-neutral-950'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      <div
        className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4 cursor-pointer"
        onClick={() => onSelect(property)}
      >
        <div className="space-y-2">
          {/* Unboxed quiet metadata line (zero pills) */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 font-medium">
            <span className="text-neutral-950">
              {property.listingType === 'sell' ? 'For Sale' : 'For Rent'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{property.unitType}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {property.areaSqFt.toLocaleString('en-IN')} sq.ft
            </span>
            <span aria-hidden="true">·</span>
            <span>{property.furnishing}</span>
          </div>

          <h3
            className={`font-serif font-medium tracking-tight text-neutral-950 group-hover:underline underline-offset-4 decoration-1 ${
              large ? 'text-2xl' : 'text-xl'
            }`}
          >
            {property.title}
          </h3>

          <p className="text-sm text-neutral-600">
            {property.location}, {property.city}
          </p>

          {large && (
            <p className="text-sm text-neutral-600 leading-relaxed line-clamp-2 pt-1">
              {property.description}
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-neutral-200 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-neutral-950">
              {formatINR(property.price, property.listingType)}
            </p>
            <p className="text-xs font-mono tabular-nums text-neutral-500 mt-0.5">
              {property.listingType === 'sell'
                ? formatPricePerSqFt(property.price, property.areaSqFt)
                : property.deposit > 0
                  ? `Deposit ${formatINR(property.deposit)}`
                  : 'Standard lease deposit'}
            </p>
          </div>
          <span className="text-xs font-medium text-neutral-950 border-b border-neutral-950 pb-0.5 whitespace-nowrap shrink-0">
            View Details
          </span>
        </div>
      </div>
    </article>
  );
}
