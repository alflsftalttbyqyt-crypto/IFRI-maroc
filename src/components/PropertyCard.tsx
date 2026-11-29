import { useState } from 'react';
import { Bookmark, Building2, MapPin } from 'lucide-react';
import { Language, Listing } from '../types/housing';
import { Translations } from '../i18n/translations';
import { formatPriceMAD, getDistrictLabel, getLocalizedListingText } from '../utils/listings';

interface PropertyCardProps {
  listing: Listing;
  lang: Language;
  t: Translations;
  isSaved: boolean;
  onSelect: (id: string) => void;
  onToggleSave: (id: string) => void;
}

export function PropertyCard({
  listing,
  lang,
  t,
  isSaved,
  onSelect,
  onToggleSave,
}: PropertyCardProps) {
  const [imgError, setImgError] = useState(false);
  const { title, description } = getLocalizedListingText(listing, lang);
  const districtLabel = getDistrictLabel(listing.district, lang);
  const typeLabel = t.propertyTypes[listing.propertyType];
  const roomsText =
    listing.rooms === 1
      ? t.card.roomSingle
      : `${listing.rooms} ${t.card.rooms}`;
  const coverPhoto = listing.photos[0];

  return (
    <article
      data-testid={`property-card-${listing.id}`}
      className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-colors hover:border-teal-600/50"
    >
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        {coverPhoto && !imgError ? (
          <img
            src={coverPhoto}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-slate-100 to-teal-50/60 text-slate-600 p-6 text-center border-b border-slate-100">
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center mb-3">
              <Building2 className="w-5 h-5 text-teal-700" aria-hidden="true" />
            </div>
            <span className="text-xs font-bold text-slate-800">{districtLabel}</span>
            <span className="text-[11px] text-slate-500 mt-1">{t.card.noPhotosTitle}</span>
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(listing.id);
          }}
          aria-label={`${isSaved ? t.card.unsaveAria : t.card.saveAria}: ${title}`}
          className={`absolute top-3 end-3 w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            isSaved
              ? 'bg-teal-700 text-white'
              : 'bg-white/95 text-slate-700 hover:text-teal-800 border border-slate-200'
          }`}
        >
          <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          {/* Clean unboxed metadata line with typographic separators */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 text-teal-800 font-medium">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {districtLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{typeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{roomsText}</span>
          </div>

          <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-2">
            {title}
          </h3>

          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
            {description}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div>
            <span className="text-lg font-extrabold text-slate-900 font-mono-num">
              {formatPriceMAD(listing.priceMAD, lang)}
            </span>
            <span className="text-xs text-slate-500 ms-1">{t.card.perMonth}</span>
            {!listing.available && (
              <span className="block text-xs font-semibold text-amber-700 mt-0.5">
                {t.card.unavailable}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelect(listing.id)}
            className="px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-700 hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.card.viewDetails}
          </button>
        </div>
      </div>
    </article>
  );
}
