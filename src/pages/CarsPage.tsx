import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import type { CarFilterParams } from '../types';
import { VehicleCard } from '../components/cards/VehicleCard';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import {
  MagnifyingGlass,
  Funnel,
  X,
  CaretLeft,
  CaretRight,
  ArrowsClockwise,
} from '@phosphor-icons/react';

export const CarsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Parse filters from URL
  const query = searchParams.get('q') || '';
  const brand = searchParams.get('brand') || '';
  const body = searchParams.get('body') || '';
  const fuel = searchParams.get('fuel') || '';
  const transmission = searchParams.get('transmission') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = (searchParams.get('sort') as CarFilterParams['sort']) || 'newest';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const [searchInput, setSearchInput] = useState(query);

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  // Fetch facets
  const { data: facets } = useQuery({
    queryKey: ['car-facets'],
    queryFn: () => api.cars.facets(),
  });

  // Fetch cars
  const { data: carsData, isLoading, refetch } = useQuery({
    queryKey: ['cars-list', brand, body, fuel, transmission, minPrice, maxPrice, query, sort, page],
    queryFn: () =>
      api.cars.list({
        brand: brand || undefined,
        body: body || undefined,
        fuel: fuel || undefined,
        transmission: transmission || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        q: query || undefined,
        sort,
        page,
        limit: 9,
      }),
  });

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter('q', searchInput.trim());
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
    setSearchInput('');
  };

  const hasActiveFilters = Boolean(
    brand || body || fuel || transmission || minPrice || maxPrice || query || sort !== 'newest'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-8 mb-8 border-b border-white/10 gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">
            Certified Pre-Owned Inventory
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-heading text-white">
            Available Vehicles
          </h1>
        </div>

        {/* Search Bar & Mobile Filter Trigger */}
        <div className="flex items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-72">
            <Input
              placeholder="Search make, model, stock #"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              leftIcon={<MagnifyingGlass size={16} />}
              className="py-2 text-xs"
            />
          </form>

          <Button
            variant="glass"
            className="md:hidden"
            icon={<Funnel size={16} />}
            onClick={() => setShowMobileFilters(true)}
          >
            Filters
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* ── DESKTOP FILTER SIDEBAR ─────────────────────────────────── */}
        <aside className="hidden md:block md:col-span-3 space-y-6">
          <GlassCard className="p-5 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Funnel size={16} /> Filters
              </span>
              {hasActiveFilters && (
                <button
                  onClick={clearAllFilters}
                  className="text-xs text-sky-300 hover:text-white transition-colors cursor-pointer"
                >
                  Reset All
                </button>
              )}
            </div>

            {/* Brand Filter */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4] mb-2 block">
                Brand
              </label>
              <select
                value={brand}
                onChange={(e) => updateFilter('brand', e.target.value)}
                className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
              >
                <option value="" className="bg-[#14171c]">All Brands</option>
                {facets?.brands.map((b) => (
                  <option key={b.brand} value={b.brand} className="bg-[#14171c]">
                    {b.brand} ({b.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Body Type Filter */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4] mb-2 block">
                Body Type
              </label>
              <select
                value={body}
                onChange={(e) => updateFilter('body', e.target.value)}
                className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer capitalize"
              >
                <option value="" className="bg-[#14171c]">All Body Types</option>
                {facets?.bodyTypes.map((bt) => (
                  <option key={bt.body_type} value={bt.body_type} className="bg-[#14171c]">
                    {bt.body_type} ({bt.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Transmission */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4] mb-2 block">
                Transmission
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['automatic', 'manual'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => updateFilter('transmission', transmission === t ? '' : t)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium capitalize border transition-all cursor-pointer ${
                      transmission === t
                        ? 'bg-white text-black border-white shadow-sm'
                        : 'bg-white/[0.04] border-white/10 text-[#b6bdc4] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Fuel Type */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4] mb-2 block">
                Fuel
              </label>
              <select
                value={fuel}
                onChange={(e) => updateFilter('fuel', e.target.value)}
                className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer capitalize"
              >
                <option value="" className="bg-[#14171c]">All Fuel Types</option>
                {facets?.fuels.map((f) => (
                  <option key={f.fuel} value={f.fuel} className="bg-[#14171c]">
                    {f.fuel} ({f.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Price Cap */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4] mb-2 block">
                Max Price
              </label>
              <select
                value={maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
              >
                <option value="" className="bg-[#14171c]">No Maximum</option>
                <option value="400000" className="bg-[#14171c]">₱400,000</option>
                <option value="600000" className="bg-[#14171c]">₱600,000</option>
                <option value="800000" className="bg-[#14171c]">₱800,000</option>
                <option value="1000000" className="bg-[#14171c]">₱1,000,000</option>
                <option value="1500000" className="bg-[#14171c]">₱1,500,000</option>
              </select>
            </div>
          </GlassCard>
        </aside>

        {/* ── VEHICLE GRID & CONTROLS ───────────────────────────────── */}
        <section className="md:col-span-9 flex flex-col gap-6">
          {/* Subheader: Results count & Sort */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-2 px-4 rounded-xl bg-white/[0.02] border border-white/5">
            <div className="text-xs text-[#a8afb7]">
              Showing <span className="font-bold text-white">{carsData?.items.length || 0}</span> of{' '}
              <span className="font-bold text-white">{carsData?.total || 0}</span> vehicles
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[#7b828a] font-medium">Sort by:</span>
              <select
                value={sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="bg-transparent text-xs text-white font-medium focus:outline-none cursor-pointer"
              >
                <option value="newest" className="bg-[#14171c]">Newest Listed</option>
                <option value="price_asc" className="bg-[#14171c]">Price: Low to High</option>
                <option value="price_desc" className="bg-[#14171c]">Price: High to Low</option>
                <option value="year_desc" className="bg-[#14171c]">Model Year (Newest)</option>
                <option value="mileage_asc" className="bg-[#14171c]">Lowest Mileage</option>
              </select>
            </div>
          </div>

          {/* Active Filter Tags */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2">
              {brand && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-white border border-white/15">
                  Brand: {brand}
                  <button onClick={() => updateFilter('brand', '')} className="hover:text-red-300">
                    <X size={12} />
                  </button>
                </span>
              )}
              {body && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-white border border-white/15 capitalize">
                  Body: {body}
                  <button onClick={() => updateFilter('body', '')} className="hover:text-red-300">
                    <X size={12} />
                  </button>
                </span>
              )}
              {fuel && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-white border border-white/15 capitalize">
                  Fuel: {fuel}
                  <button onClick={() => updateFilter('fuel', '')} className="hover:text-red-300">
                    <X size={12} />
                  </button>
                </span>
              )}
              {transmission && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-white border border-white/15 capitalize">
                  {transmission}
                  <button onClick={() => updateFilter('transmission', '')} className="hover:text-red-300">
                    <X size={12} />
                  </button>
                </span>
              )}
              {query && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-white border border-white/15">
                  Query: "{query}"
                  <button onClick={() => updateFilter('q', '')} className="hover:text-red-300">
                    <X size={12} />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Grid of Vehicles */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-96 rounded-2xl bg-white/[0.03] animate-pulse border border-white/5" />
              ))}
            </div>
          ) : !carsData?.items || carsData.items.length === 0 ? (
            <GlassCard className="p-12 text-center flex flex-col items-center justify-center gap-4">
              <ArrowsClockwise size={36} className="text-[#7b828a]" />
              <h3 className="text-lg font-bold font-heading text-white">No Vehicles Match Your Filter</h3>
              <p className="text-xs text-[#a2aab2] max-w-sm">
                Try adjusting your search criteria or resetting filters to see our full inventory.
              </p>
              <Button variant="primary" onClick={clearAllFilters}>
                Reset Filters
              </Button>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {carsData.items.map((car) => (
                <VehicleCard key={car.id} car={car} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {carsData && carsData.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-8">
              <Button
                variant="subtle"
                size="sm"
                disabled={page <= 1}
                onClick={() => updateFilter('page', String(page - 1))}
                icon={<CaretLeft size={14} />}
              >
                Previous
              </Button>
              <span className="text-xs text-[#b6bdc4] px-4 font-medium">
                Page {page} of {carsData.totalPages}
              </span>
              <Button
                variant="subtle"
                size="sm"
                disabled={page >= carsData.totalPages}
                onClick={() => updateFilter('page', String(page + 1))}
                icon={<CaretRight size={14} />}
              >
                Next
              </Button>
            </div>
          )}
        </section>
      </div>

      {/* ── MOBILE FILTER MODAL / DRAWER ────────────────────────────── */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => setShowMobileFilters(false)}
          />
          <div className="relative w-full max-w-lg z-10">
            <GlassCard variant="elevated" className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-sm font-bold uppercase tracking-wider text-white">Filters</span>
                <button
                  onClick={() => setShowMobileFilters(false)}
                  className="p-1 rounded-lg text-[#b6bdc4] hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Brand */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4] mb-1.5 block">
                  Brand
                </label>
                <select
                  value={brand}
                  onChange={(e) => updateFilter('brand', e.target.value)}
                  className="w-full bg-white/[0.06] border border-white/15 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option value="" className="bg-[#14171c]">All Brands</option>
                  {facets?.brands.map((b) => (
                    <option key={b.brand} value={b.brand} className="bg-[#14171c]">
                      {b.brand} ({b.count})
                    </option>
                  ))}
                </select>
              </div>

              {/* Body Type */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4] mb-1.5 block">
                  Body Type
                </label>
                <select
                  value={body}
                  onChange={(e) => updateFilter('body', e.target.value)}
                  className="w-full bg-white/[0.06] border border-white/15 rounded-xl px-3 py-2.5 text-xs text-white capitalize"
                >
                  <option value="" className="bg-[#14171c]">All Body Types</option>
                  {facets?.bodyTypes.map((bt) => (
                    <option key={bt.body_type} value={bt.body_type} className="bg-[#14171c]">
                      {bt.body_type} ({bt.count})
                    </option>
                  ))}
                </select>
              </div>

              {/* Transmission */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4] mb-1.5 block">
                  Transmission
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['automatic', 'manual'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateFilter('transmission', transmission === t ? '' : t)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-medium capitalize border transition-all ${
                        transmission === t
                          ? 'bg-white text-black border-white'
                          : 'bg-white/[0.04] border-white/10 text-[#b6bdc4]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex items-center gap-3">
                <Button variant="subtle" className="w-1/2" onClick={clearAllFilters}>
                  Reset All
                </Button>
                <Button
                  variant="primary"
                  className="w-1/2"
                  onClick={() => setShowMobileFilters(false)}
                >
                  Show Results
                </Button>
              </div>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
};

