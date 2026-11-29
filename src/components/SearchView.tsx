import { useState } from 'react';
import { LayoutGrid, Map as MapIcon, RotateCcw, Search } from 'lucide-react';
import { AMENITIES, ERRACHIDIA_DISTRICTS, PROPERTY_TYPES } from '../data/errachidia';
import {
  AmenityId,
  DistrictId,
  Language,
  Listing,
  PropertyType,
  SearchFilters,
} from '../types/housing';
import { Translations } from '../i18n/translations';
import { DEFAULT_FILTERS, filterAndSortListings } from '../utils/listings';
import { ErrachidiaMap } from './ErrachidiaMap';
import { PropertyCard } from './PropertyCard';

interface SearchViewProps {
  lang: Language;
  t: Translations;
  listings: Listing[];
  favorites: string[];
  filters: SearchFilters;
  onUpdateFilters: (next: SearchFilters) => void;
  onSelectListing: (id: string) => void;
  onToggleSave: (id: string) => void;
}

export function SearchView({
  lang,
  t,
  listings,
  favorites,
  filters,
  onUpdateFilters,
  onSelectListing,
  onToggleSave,
}: SearchViewProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [mapSelectedId, setMapSelectedId] = useState<string | null>(null);

  const results = filterAndSortListings(listings, filters);

  const toggleAmenity = (amenity: AmenityId) => {
    const exists = filters.amenities.includes(amenity);
    onUpdateFilters({
      ...filters,
      amenities: exists
        ? filters.amenities.filter((a) => a !== amenity)
        : [...filters.amenities, amenity],
    });
  };

  const selectedMapListing =
    results.find((r) => r.id === mapSelectedId) || results[0] || null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & View Mode Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900">{t.search.title}</h1>
          <p className="text-xs font-medium text-teal-800">{t.search.scopeNotice}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.search.viewList}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.search.viewMap}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="search-sort" className="text-xs font-medium text-slate-600">
              {t.search.sortLabel}
            </label>
            <select
              id="search-sort"
              value={filters.sortBy}
              onChange={(e) =>
                onUpdateFilters({
                  ...filters,
                  sortBy: e.target.value as SearchFilters['sortBy'],
                })
              }
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
            >
              <option value="newest">{t.search.sortNewest}</option>
              <option value="price_asc">{t.search.sortPriceAsc}</option>
              <option value="price_desc">{t.search.sortPriceDesc}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filters Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">{t.search.filtersTitle}</h2>
            <button
              type="button"
              onClick={() => onUpdateFilters(DEFAULT_FILTERS)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:text-teal-900 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>{t.search.resetFilters}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-keyword" className="block text-xs font-semibold text-slate-700">
              {t.search.keywordLabel}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="filter-keyword"
                type="text"
                value={filters.query}
                onChange={(e) => onUpdateFilters({ ...filters, query: e.target.value })}
                placeholder={t.search.keywordPlaceholder}
                className="w-full ps-9 pe-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-district" className="block text-xs font-semibold text-slate-700">
              {t.search.districtLabel}
            </label>
            <select
              id="filter-district"
              value={filters.district}
              onChange={(e) =>
                onUpdateFilters({ ...filters, district: e.target.value as DistrictId | 'all' })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            >
              <option value="all">{t.hero.allDistricts}</option>
              {ERRACHIDIA_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {lang === 'ar' ? d.nameAr : d.nameFr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-type" className="block text-xs font-semibold text-slate-700">
              {t.search.typeLabel}
            </label>
            <select
              id="filter-type"
              value={filters.propertyType}
              onChange={(e) =>
                onUpdateFilters({
                  ...filters,
                  propertyType: e.target.value as PropertyType | 'all',
                })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            >
              <option value="all">{t.hero.allTypes}</option>
              {PROPERTY_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {t.propertyTypes[pt]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="filter-minprice" className="block text-xs font-semibold text-slate-700">
                {t.search.minPrice}
              </label>
              <input
                id="filter-minprice"
                type="number"
                min="0"
                step="100"
                value={filters.minPrice}
                onChange={(e) => onUpdateFilters({ ...filters, minPrice: e.target.value })}
                placeholder="500"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700 font-mono-num"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="filter-maxprice" className="block text-xs font-semibold text-slate-700">
                {t.search.maxPrice}
              </label>
              <input
                id="filter-maxprice"
                type="number"
                min="0"
                step="100"
                value={filters.maxPrice}
                onChange={(e) => onUpdateFilters({ ...filters, maxPrice: e.target.value })}
                placeholder="3500"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700 font-mono-num"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-rooms" className="block text-xs font-semibold text-slate-700">
              {t.search.minRooms}
            </label>
            <select
              id="filter-rooms"
              value={filters.minRooms}
              onChange={(e) => onUpdateFilters({ ...filters, minRooms: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            >
              <option value="">{t.search.anyRooms}</option>
              <option value="1">1+</option>
              <option value="2">2+</option>
              <option value="3">3+</option>
              <option value="4">4+</option>
            </select>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-700">{t.search.amenitiesLabel}</p>
            <div className="space-y-2">
              {AMENITIES.map((am) => (
                <label
                  key={am}
                  className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={filters.amenities.includes(am)}
                    onChange={() => toggleAmenity(am)}
                    className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                  />
                  <span>{t.amenities[am]}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Results Panel */}
        <div className="lg:col-span-9 space-y-5">
          <div className="flex items-center justify-between text-sm text-slate-700 bg-white border border-slate-200 rounded-xl px-4 py-3">
            <span data-testid="search-results-count" className="font-semibold tabular-nums">
              {results.length} {t.search.resultsCount}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <h2 className="text-lg font-bold text-slate-900">{t.search.emptyTitle}</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">{t.search.emptyDesc}</p>
              <button
                type="button"
                onClick={() => onUpdateFilters(DEFAULT_FILTERS)}
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
              >
                {t.search.resetFilters}
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {results.map((listing) => (
                <PropertyCard
                  key={listing.id}
                  listing={listing}
                  lang={lang}
                  t={t}
                  isSaved={favorites.includes(listing.id)}
                  onSelect={onSelectListing}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              <ErrachidiaMap
                lang={lang}
                t={t}
                mode="view-many"
                listings={results}
                selectedListingId={selectedMapListing?.id}
                onSelectListing={(id) => setMapSelectedId(id)}
                heightClass="h-[420px]"
              />
              {selectedMapListing && (
                <div className="max-w-md">
                  <PropertyCard
                    listing={selectedMapListing}
                    lang={lang}
                    t={t}
                    isSaved={favorites.includes(selectedMapListing.id)}
                    onSelect={onSelectListing}
                    onToggleSave={onToggleSave}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
