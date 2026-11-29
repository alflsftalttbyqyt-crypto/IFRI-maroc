import { FormEvent, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Search } from 'lucide-react';
import { ERRACHIDIA_DISTRICTS, PROPERTY_TYPES } from '../data/errachidia';
import { DistrictId, Language, Listing, PropertyType, SearchFilters, User } from '../types/housing';
import { Translations } from '../i18n/translations';
import { DEFAULT_FILTERS } from '../utils/listings';
import { ErrachidiaMap } from './ErrachidiaMap';
import { PropertyCard } from './PropertyCard';

interface HomeViewProps {
  lang: Language;
  t: Translations;
  user: User | null;
  listings: Listing[];
  favorites: string[];
  onSearchSubmit: (filters: Partial<SearchFilters>) => void;
  onSelectListing: (id: string) => void;
  onToggleSave: (id: string) => void;
  onGoPublish: () => void;
}

export function HomeView({
  lang,
  t,
  user,
  listings,
  favorites,
  onSearchSubmit,
  onSelectListing,
  onToggleSave,
  onGoPublish,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState<DistrictId | 'all'>('all');
  const [propertyType, setPropertyType] = useState<PropertyType | 'all'>('all');
  const [maxPrice, setMaxPrice] = useState('');

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit({
      ...DEFAULT_FILTERS,
      query,
      district,
      propertyType,
      maxPrice,
    });
  };

  const featuredListings = listings.filter((l) => l.available).slice(0, 6);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-semibold text-teal-800 tracking-wide">
                  {t.hero.kicker}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-slate-900 leading-[1.28] text-balance">
                  {t.hero.title}
                </h1>
                <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                  {t.hero.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSearchSubmit(DEFAULT_FILTERS)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t.hero.searchCta}</span>
                  <ArrowIcon className="w-4 h-4" aria-hidden="true" />
                </button>
                {user?.role !== 'student' && (
                  <button
                    type="button"
                    onClick={onGoPublish}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.hero.publishCta}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <ErrachidiaMap
                lang={lang}
                t={t}
                mode="view-many"
                listings={listings}
                onSelectListing={onSelectListing}
                heightClass="h-72 sm:h-80 lg:h-[340px]"
              />
            </div>
          </div>

          {/* Full-width Search Bar Strip below Hero Split */}
          <form
            onSubmit={handleSubmit}
            aria-label={t.hero.searchCta}
            className="mt-10 p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          >
            <div className="lg:col-span-3 space-y-1.5">
              <label htmlFor="home-search-query" className="block text-xs font-semibold text-slate-700">
                {t.search.keywordLabel}
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="home-search-query"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.hero.searchPlaceholder}
                  className="w-full ps-9 pe-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
              </div>
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <label htmlFor="home-search-district" className="block text-xs font-semibold text-slate-700">
                {t.search.districtLabel}
              </label>
              <select
                id="home-search-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value as DistrictId | 'all')}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              >
                <option value="all">{t.hero.allDistricts}</option>
                {ERRACHIDIA_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {lang === 'ar' ? d.nameAr : d.nameFr}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <label htmlFor="home-search-type" className="block text-xs font-semibold text-slate-700">
                {t.search.typeLabel}
              </label>
              <select
                id="home-search-type"
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value as PropertyType | 'all')}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              >
                <option value="all">{t.hero.allTypes}</option>
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {t.propertyTypes[pt]}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <label htmlFor="home-search-maxprice" className="block text-xs font-semibold text-slate-700">
                {t.hero.maxPriceLabel}
              </label>
              <input
                id="home-search-maxprice"
                type="number"
                min="0"
                step="100"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="2500"
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700 font-mono-num"
              />
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.hero.searchCta}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Errachidia Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-slate-900">{t.home.featuredTitle}</h2>
            <p className="text-sm text-slate-600">{t.home.featuredSubtitle}</p>
          </div>
          {featuredListings.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchSubmit(DEFAULT_FILTERS)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:text-teal-900 whitespace-nowrap cursor-pointer"
            >
              <span>{t.home.viewAll}</span>
              <ArrowIcon className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {featuredListings.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center space-y-3">
            <h3 className="text-base font-bold text-slate-900">{t.home.noFeaturedTitle}</h3>
            <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
              {t.home.noFeaturedDesc}
            </p>
            {user?.role !== 'student' && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onGoPublish}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
                >
                  <span>{t.hero.publishCta}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredListings.map((listing) => (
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
        )}
      </section>

      {/* Errachidia Districts Explorer */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-slate-900">{t.home.districtsTitle}</h2>
          <p className="text-sm text-slate-600">{t.home.districtsSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {ERRACHIDIA_DISTRICTS.map((d) => {
            const count = listings.filter((l) => l.district === d.id).length;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onSearchSubmit({ ...DEFAULT_FILTERS, district: d.id })}
                className="text-start p-4 bg-white border border-slate-200 hover:border-teal-700 rounded-xl transition-colors space-y-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <MapPin className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-mono-num text-slate-500">{count}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 leading-snug">
                  {lang === 'ar' ? d.nameAr : d.nameFr}
                </p>
                <p className="text-xs text-slate-500 line-clamp-1">
                  {lang === 'ar' ? d.nearbyLandmarkAr : d.nearbyLandmarkFr}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* How IFRI Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-100 pb-6">
            <h2 className="text-2xl font-bold text-slate-900">{t.home.howTitle}</h2>
            <span className="text-xs font-medium text-slate-500">
              {t.home.errachidiaScopeNote}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <h3 className="text-base font-bold text-slate-900">{t.home.studentsStepTitle}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{t.home.studentsStepDesc}</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-bold text-slate-900">{t.home.landlordsStepTitle}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{t.home.landlordsStepDesc}</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-bold text-slate-900">{t.home.mapStepTitle}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{t.home.mapStepDesc}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
