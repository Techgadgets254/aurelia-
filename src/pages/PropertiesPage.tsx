import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, RotateCcw } from 'lucide-react';
import type { PropertyRecord } from '../db/schema.ts';
import {
  PORTFOLIO_IMAGES,
  PROPERTY_CATEGORIES,
  PROPERTY_FEATURES,
} from '../config/siteConfig.ts';
import { usePageTitle } from '../lib/animations.ts';
import { useSite } from '../context/SiteContext.tsx';
import { PropertyCard } from '../components/PropertyCard.tsx';

export const PropertiesPage: React.FC = () => {
  const { settings } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();

  usePageTitle(
    `Property Portfolio — ${settings.businessName}`,
    'Search residential, commercial, luxury homes, offices, retail spaces, land, and investment properties for sale or rent.'
  );

  const [locationFilter, setLocationFilter] = useState(
    searchParams.get('location') || 'all'
  );
  const [propertyCategory, setPropertyCategory] = useState(
    searchParams.get('propertyCategory') || 'all'
  );
  const [listingType, setListingType] = useState(
    searchParams.get('listingType') || 'all'
  );
  const [bedrooms, setBedrooms] = useState(searchParams.get('bedrooms') || 'all');
  const [bathrooms, setBathrooms] = useState(searchParams.get('bathrooms') || 'all');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minArea, setMinArea] = useState(searchParams.get('minArea') || '');
  const [maxArea, setMaxArea] = useState(searchParams.get('maxArea') || '');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(() => {
    const raw = searchParams.get('features');
    return raw ? raw.split(',').map((f) => f.trim()).filter(Boolean) : [];
  });
  const [availability, setAvailability] = useState(
    searchParams.get('availability') || 'active'
  );
  const [newDevelopmentOnly, setNewDevelopmentOnly] = useState(
    searchParams.get('newDevelopment') === 'true'
  );
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [queryText, setQueryText] = useState(searchParams.get('q') || '');

  const [items, setItems] = useState<PropertyRecord[]>([]);
  const [facetLocations, setFacetLocations] = useState<string[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    available: 0,
    forSale: 0,
    forRent: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(18);

  const toggleFeature = (feature: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(feature) ? prev.filter((f) => f !== feature) : [...prev, feature]
    );
  };

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (locationFilter !== 'all') qs.set('location', locationFilter);
      if (propertyCategory !== 'all') qs.set('propertyCategory', propertyCategory);
      if (listingType !== 'all') qs.set('listingType', listingType);
      if (bedrooms !== 'all') qs.set('bedrooms', bedrooms);
      if (bathrooms !== 'all') qs.set('bathrooms', bathrooms);
      if (minPrice) qs.set('minPrice', minPrice);
      if (maxPrice) qs.set('maxPrice', maxPrice);
      if (minArea) qs.set('minArea', minArea);
      if (maxArea) qs.set('maxArea', maxArea);
      if (selectedFeatures.length > 0) qs.set('features', selectedFeatures.join(','));
      if (availability !== 'active') qs.set('availability', availability);
      if (newDevelopmentOnly) qs.set('newDevelopment', 'true');
      if (sort) qs.set('sort', sort);
      if (queryText.trim()) qs.set('q', queryText.trim());

      const res = await fetch(`/api/properties?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load properties.');

      setItems(data.properties || []);
      if (data.summary) setSummary(data.summary);
      if (Array.isArray(data.facets?.locations)) {
        setFacetLocations(data.facets.locations);
      }
      setVisibleCount(18);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load properties.');
    } finally {
      setLoading(false);
    }
  }, [
    locationFilter,
    propertyCategory,
    listingType,
    bedrooms,
    bathrooms,
    minPrice,
    maxPrice,
    minArea,
    maxArea,
    selectedFeatures,
    availability,
    newDevelopmentOnly,
    sort,
    queryText,
  ]);

  useEffect(() => {
    void fetchCatalog();
    const nextParams = new URLSearchParams();
    if (locationFilter !== 'all') nextParams.set('location', locationFilter);
    if (propertyCategory !== 'all') nextParams.set('propertyCategory', propertyCategory);
    if (listingType !== 'all') nextParams.set('listingType', listingType);
    if (bedrooms !== 'all') nextParams.set('bedrooms', bedrooms);
    if (bathrooms !== 'all') nextParams.set('bathrooms', bathrooms);
    if (minPrice) nextParams.set('minPrice', minPrice);
    if (maxPrice) nextParams.set('maxPrice', maxPrice);
    if (minArea) nextParams.set('minArea', minArea);
    if (maxArea) nextParams.set('maxArea', maxArea);
    if (selectedFeatures.length > 0) nextParams.set('features', selectedFeatures.join(','));
    if (availability !== 'active') nextParams.set('availability', availability);
    if (newDevelopmentOnly) nextParams.set('newDevelopment', 'true');
    if (sort !== 'featured') nextParams.set('sort', sort);
    if (queryText.trim()) nextParams.set('q', queryText.trim());
    setSearchParams(nextParams, { replace: true });
  }, [
    fetchCatalog,
    locationFilter,
    propertyCategory,
    listingType,
    bedrooms,
    bathrooms,
    minPrice,
    maxPrice,
    minArea,
    maxArea,
    selectedFeatures,
    availability,
    newDevelopmentOnly,
    sort,
    queryText,
    setSearchParams,
  ]);

  const resetFilters = () => {
    setLocationFilter('all');
    setPropertyCategory('all');
    setListingType('all');
    setBedrooms('all');
    setBathrooms('all');
    setMinPrice('');
    setMaxPrice('');
    setMinArea('');
    setMaxArea('');
    setSelectedFeatures([]);
    setAvailability('active');
    setNewDevelopmentOnly(false);
    setSort('featured');
    setQueryText('');
  };

  const FilterPanel = (
    <div className="space-y-5">
      <div>
        <label className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
          Keyword or Reference
        </label>
        <input
          type="text"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="e.g. ARE-101, Villa, Office..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
        />
      </div>

      <div>
        <span className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
          For Sale or For Rent
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { value: 'all', label: 'All' },
            { value: 'For Sale', label: 'For Sale' },
            { value: 'For Rent', label: 'For Rent' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setListingType(opt.value)}
              className={`min-h-[40px] px-2 py-2 rounded-lg text-[11px] sm:text-xs font-display font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                listingType === opt.value
                  ? 'bg-[#161616] text-white'
                  : 'bg-white border border-black/10 text-[#5f5a52] hover:bg-[#ebe5da]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label className="mt-3 flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white border border-black/10 text-xs font-display font-medium text-[#161616] cursor-pointer">
          <input
            type="checkbox"
            checked={newDevelopmentOnly}
            onChange={(e) => setNewDevelopmentOnly(e.target.checked)}
            className="w-4 h-4 accent-[#8f6a43] rounded"
          />
          <span>New Developments Only</span>
        </label>
      </div>

      <div>
        <label className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
          Location
        </label>
        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
        >
          <option value="all">All Locations</option>
          {facetLocations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
          Property Category
        </label>
        <select
          value={propertyCategory}
          onChange={(e) => setPropertyCategory(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
        >
          <option value="all">All Categories</option>
          {PROPERTY_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
          Price Range (KES)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            step={100000}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min KES"
            className="w-full px-3 py-2 rounded-xl border border-black/15 bg-white text-sm tabular-nums focus:outline-none focus:border-[#b8936a]"
          />
          <input
            type="number"
            min={0}
            step={100000}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max KES"
            className="w-full px-3 py-2 rounded-xl border border-black/15 bg-white text-sm tabular-nums focus:outline-none focus:border-[#b8936a]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
            Bedrooms
          </label>
          <select
            value={bedrooms}
            onChange={(e) => setBedrooms(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
          >
            <option value="all">Any</option>
            <option value="1">1 Bed</option>
            <option value="2">2 Bed</option>
            <option value="3">3 Bed</option>
            <option value="4+">4+ Bed</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
            Bathrooms
          </label>
          <select
            value={bathrooms}
            onChange={(e) => setBathrooms(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
          >
            <option value="all">Any</option>
            <option value="1+">1+ Bath</option>
            <option value="2+">2+ Bath</option>
            <option value="3+">3+ Bath</option>
            <option value="4+">4+ Bath</option>
          </select>
        </div>
      </div>

      <div>
        <span className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
          Property Size (m²)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minArea}
            onChange={(e) => setMinArea(e.target.value)}
            placeholder="Min m²"
            className="w-full px-3 py-2 rounded-xl border border-black/15 bg-white text-sm tabular-nums focus:outline-none focus:border-[#b8936a]"
          />
          <input
            type="number"
            min={0}
            value={maxArea}
            onChange={(e) => setMaxArea(e.target.value)}
            placeholder="Max m²"
            className="w-full px-3 py-2 rounded-xl border border-black/15 bg-white text-sm tabular-nums focus:outline-none focus:border-[#b8936a]"
          />
        </div>
      </div>

      <div>
        <span className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
          Property Features
        </span>
        <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
          {PROPERTY_FEATURES.map((feat) => {
            const checked = selectedFeatures.includes(feat);
            return (
              <label
                key={feat}
                className="flex items-center gap-2.5 text-xs text-[#1f1e1c] cursor-pointer py-1"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleFeature(feat)}
                  className="w-4 h-4 accent-[#8f6a43] rounded"
                />
                <span>{feat}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52] mb-2">
          Availability Status
        </label>
        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
        >
          <option value="active">Active Portfolio (Available &amp; Reserved)</option>
          <option value="Available">Available Only</option>
          <option value="Under Offer">Under Offer</option>
          <option value="Reserved">Reserved</option>
        </select>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full btn-t sm flex items-center justify-center gap-2"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset All Filters
      </button>
    </div>
  );

  const visibleItems = items.slice(0, visibleCount);

  return (
    <div className="pt-[60px] md:pt-[68px] lg:pt-[72px]">
      {/* Portfolio Catalog Header Banner */}
      <section className="relative bg-[#161616] text-white py-12 sm:py-16 md:py-20 overflow-hidden">
        <img
          src={PORTFOLIO_IMAGES.skyline}
          alt="Multi-location real estate skyline"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161616] via-[#161616]/75 to-transparent" />
        <div className="wrap-editorial relative z-10 space-y-3.5 md:space-y-4">
          <p className="eyebrow-label !text-[#e6cfb4]">
            {settings.businessName} · Property Portfolio
          </p>
          <h1 className="heading-editorial text-white">
            Curated <strong className="font-medium">properties</strong>
          </h1>
          <p className="text-white/80 max-w-2xl text-sm md:text-base font-light">
            Explore residential homes, apartments, villas, commercial offices, retail spaces,
            land parcels, and investment opportunities across prime locations.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-4 sm:gap-6 text-xs font-display tracking-[0.12em] uppercase text-white/80 tabular-nums">
            <span>{summary.available} Available</span>
            <span>·</span>
            <span>{summary.forSale} For Sale</span>
            <span>·</span>
            <span>{summary.forRent} For Rent</span>
          </div>
        </div>
      </section>

      {/* Catalog Main Layout */}
      <section className="py-8 sm:py-12 md:py-16 bg-white">
        <div className="wrap-editorial">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Desktop Sticky Sidebar Filters */}
            <aside
              aria-label="Property filters"
              className="hidden lg:block lg:col-span-3"
            >
              <div className="sticky top-24 rounded-[20px] bg-[#f7f5f1] border border-black/10 p-6">
                <h2 className="font-display font-medium text-base text-[#161616] mb-5">
                  Search &amp; Filter
                </h2>
                {FilterPanel}
              </div>
            </aside>

            {/* Results Column */}
            <div className="lg:col-span-9 space-y-6 md:space-y-8">
              {/* Mobile & Tablet Portrait Quick Category Strip */}
              <div className="lg:hidden space-y-3">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {(['all', ...PROPERTY_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPropertyCategory(cat)}
                      className={`min-h-[42px] px-4 rounded-xl text-xs font-display font-semibold uppercase tracking-[0.08em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        propertyCategory === cat
                          ? 'bg-[#161616] text-white'
                          : 'bg-[#f7f5f1] text-[#5f5a52] hover:bg-[#ebe5da]'
                      }`}
                    >
                      {cat === 'all' ? 'All Categories' : cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Top Sort, Tablet Inline Transaction Selector & All Filters Trigger */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 md:pb-5 border-b border-black/10">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="lg:hidden btn-t sm !min-h-[44px]"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    All Filters
                  </button>
                  <p className="text-xs sm:text-sm text-[#5f5a52] tabular-nums">
                    <strong className="text-[#161616]">{items.length}</strong> properties
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
                  {/* Inline Sale/Rent Filter visible on Tablet Portrait */}
                  <select
                    aria-label="Filter by sale or rent"
                    value={listingType}
                    onChange={(e) => setListingType(e.target.value)}
                    className="hidden sm:block lg:hidden min-h-[44px] px-3.5 py-2 rounded-xl border border-black/15 bg-[#f7f5f1] text-xs sm:text-sm font-medium text-[#161616] focus:outline-none focus:border-[#b8936a]"
                  >
                    <option value="all">For Sale &amp; Rent</option>
                    <option value="For Sale">For Sale</option>
                    <option value="For Rent">For Rent</option>
                  </select>

                  <label
                    htmlFor="catalog-sort"
                    className="hidden md:inline text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52]"
                  >
                    Sort
                  </label>
                  <select
                    id="catalog-sort"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="min-h-[44px] flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-black/15 bg-[#f7f5f1] text-xs sm:text-sm font-medium text-[#161616] focus:outline-none focus:border-[#b8936a]"
                  >
                    <option value="featured">Featured First</option>
                    <option value="newest">Newest Listings</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="area_desc">Largest Size</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800">
                  {error}
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-x-5 sm:gap-x-6 md:gap-x-7 gap-y-8 md:gap-y-10">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="space-y-4 animate-pulse">
                      <div className="aspect-[4/3] rounded-[20px] bg-[#ece8e1]" />
                      <div className="h-4 w-2/3 bg-[#ece8e1] rounded" />
                      <div className="h-5 w-1/2 bg-[#ece8e1] rounded" />
                    </div>
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="py-16 text-center rounded-[20px] bg-[#f7f5f1] border border-black/10 space-y-4 px-6">
                  <h3 className="font-display text-xl font-medium text-[#161616]">
                    No properties match your current criteria
                  </h3>
                  <p className="text-sm text-[#5f5a52] max-w-md mx-auto">
                    Try expanding your location, price range, property category, or clearing
                    active feature filters.
                  </p>
                  <button type="button" onClick={resetFilters} className="btn-p sm">
                    Show All Active Properties
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-x-5 sm:gap-x-6 md:gap-x-7 gap-y-9 md:gap-y-11">
                    {visibleItems.map((prop) => (
                      <PropertyCard key={prop.id} property={prop} />
                    ))}
                  </div>

                  {visibleCount < items.length && (
                    <div className="pt-4 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((c) => c + 18)}
                        className="btn-s w-full sm:w-auto"
                      >
                        Load More ({items.length - visibleCount} remaining)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Bottom Sheet / Tablet Left Drawer for All Filters */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden flex items-end md:items-stretch"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full md:max-w-sm bg-white rounded-t-[24px] md:rounded-none p-5 sm:p-6 max-h-[88vh] md:max-h-none md:h-full overflow-y-auto shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="md:hidden w-10 h-1 rounded-full bg-black/15 mx-auto mb-3 shrink-0" />
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-black/10 shrink-0">
              <h2 className="font-display font-medium text-lg text-[#161616]">
                Filter Properties
              </h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-11 h-11 rounded-xl bg-[#f7f5f1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pb-4">{FilterPanel}</div>
            <div className="pt-4 border-t border-black/10 shrink-0 bg-white">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full btn-p"
              >
                Show {items.length} Properties
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
