import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { VehicleCard } from '../components/cards/VehicleCard';
import {
  Car,
  ArrowsLeftRight,
  ShieldCheck,
  Clock,
  Sparkle,
  MagnifyingGlass,
  CheckCircle,
  CurrencyCircleDollar,
  HandCoins,
  ArrowRight,
  Buildings,
} from '@phosphor-icons/react';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedBudget, setSelectedBudget] = useState<string>('any');
  const [selectedBrand, setSelectedBrand] = useState<string>('any');
  const [selectedBody, setSelectedBody] = useState<string>('any');

  const { data: carsData, isLoading } = useQuery({
    queryKey: ['featured-cars'],
    queryFn: () => api.cars.list({ limit: 6, sort: 'newest' }),
  });

  const handleFilterSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedBudget !== 'any') params.set('maxPrice', selectedBudget);
    if (selectedBrand !== 'any') params.set('brand', selectedBrand);
    if (selectedBody !== 'any') params.set('body', selectedBody);
    navigate(`/cars?${params.toString()}`);
  };

  const brands = [
    { name: 'Toyota', icon: '🚗' },
    { name: 'Mitsubishi', icon: '🚙' },
    { name: 'Isuzu', icon: '🚚' },
    { name: 'Honda', icon: '🏎️' },
    { name: 'Nissan', icon: '🚘' },
    { name: 'Ford', icon: '🛻' },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* ── HERO SECTION ──────────────────────────────────────────────── */}
      <section className="relative min-h-[85vh] flex flex-col justify-center px-4 sm:px-6 lg:px-8 pt-8 pb-16">
        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Content */}
          <div className="lg:col-span-7 flex flex-col items-start gap-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.08] border border-white/15 backdrop-blur-md text-xs font-semibold text-sky-200">
              <Sparkle size={14} weight="fill" className="text-sky-300" />
              <span>Sta. Teresita & Batangas' Premier Certified Dealer</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black font-display tracking-tight text-white leading-[1.1]">
              Drive Your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#c9cfd6] to-[#8fd8ff]">
                Dream Car Home
              </span>{' '}
              Today
            </h1>

            <p className="text-base sm:text-lg text-[#b3bac1] max-w-xl leading-relaxed">
              Find your perfect certified pre-owned ride or get the best cash consignment offer right here at CJM Auto Garage, Calayaan, Sta. Teresita, Batangas.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/cars">
                <Button size="lg" variant="primary" icon={<Car size={18} weight="bold" />}>
                  Browse Inventory
                </Button>
              </Link>
              <Link to="/compare">
                <Button size="lg" variant="glass" icon={<ArrowsLeftRight size={18} />}>
                  Compare Vehicles
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Floating Promise Stack */}
          <div className="lg:col-span-5 relative flex flex-col gap-4">
            {/* Main Promise Glass Card */}
            <GlassCard variant="elevated" className="p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/10 rounded-full blur-2xl pointer-events-none" />
              <div className="text-[11px] font-bold tracking-widest text-[#a8afb7] uppercase mb-2">
                The KaBuyo Guarantee
              </div>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-6xl font-black font-display text-white">48</span>
                <span className="text-2xl font-bold text-sky-300">HOURS</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Exclusive Online Vehicle Hold</h3>
              <p className="text-xs text-[#a2aab2] leading-relaxed mb-6">
                Lock any certified listing with a refundable 2% deposit. The car is 100% held while financing or paperwork clears.
              </p>
              <div className="flex items-center gap-3 pt-4 border-t border-white/10 text-xs text-[#b6bdc4]">
                <div className="flex items-center gap-1.5">
                  <CheckCircle size={16} weight="fill" className="text-sky-300" />
                  <span>100% Transparent</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock size={16} weight="fill" className="text-sky-300" />
                  <span>Auto-Expiring Lock</span>
                </div>
              </div>
            </GlassCard>

            {/* Micro badges below */}
            <div className="grid grid-cols-2 gap-3">
              <GlassCard variant="subtle" className="p-4 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/10 text-sky-200">
                  <ShieldCheck size={20} weight="fill" />
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#7b828a]">Inspection</div>
                  <div className="text-xs font-semibold text-white">160-Point Dossier</div>
                </div>
              </GlassCard>

              <GlassCard variant="subtle" className="p-4 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/10 text-amber-200">
                  <Buildings size={20} weight="fill" />
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#7b828a]">Showroom</div>
                  <div className="text-xs font-semibold text-white">CJM Auto Garage</div>
                </div>
              </GlassCard>
            </div>
          </div>
        </div>

        {/* ── HERO QUICK FILTER BAR ────────────────────────────────────── */}
        <div className="max-w-5xl mx-auto w-full mt-12">
          <form
            onSubmit={handleFilterSearch}
            className="p-3 sm:p-4 rounded-2xl lg-glass lg-edge-rim grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center"
          >
            {/* Filter 1: Budget */}
            <div className="flex flex-col px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/5">
              <label className="text-[10px] uppercase tracking-wider font-semibold text-[#a8afb7]">
                Budget Cap
              </label>
              <select
                value={selectedBudget}
                onChange={(e) => setSelectedBudget(e.target.value)}
                className="bg-transparent text-xs text-white font-medium focus:outline-none cursor-pointer mt-0.5"
              >
                <option value="any" className="bg-[#14171c] text-white">Any Budget</option>
                <option value="400000" className="bg-[#14171c] text-white">Up to ₱400,000</option>
                <option value="600000" className="bg-[#14171c] text-white">Up to ₱600,000</option>
                <option value="800000" className="bg-[#14171c] text-white">Up to ₱800,000</option>
                <option value="1200000" className="bg-[#14171c] text-white">Up to ₱1,200,000</option>
              </select>
            </div>

            {/* Filter 2: Brand */}
            <div className="flex flex-col px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/5">
              <label className="text-[10px] uppercase tracking-wider font-semibold text-[#a8afb7]">
                Make / Brand
              </label>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="bg-transparent text-xs text-white font-medium focus:outline-none cursor-pointer mt-0.5"
              >
                <option value="any" className="bg-[#14171c] text-white">All Brands</option>
                <option value="Toyota" className="bg-[#14171c] text-white">Toyota</option>
                <option value="Mitsubishi" className="bg-[#14171c] text-white">Mitsubishi</option>
                <option value="Isuzu" className="bg-[#14171c] text-white">Isuzu</option>
                <option value="Honda" className="bg-[#14171c] text-white">Honda</option>
                <option value="Nissan" className="bg-[#14171c] text-white">Nissan</option>
              </select>
            </div>

            {/* Filter 3: Body */}
            <div className="flex flex-col px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/5">
              <label className="text-[10px] uppercase tracking-wider font-semibold text-[#a8afb7]">
                Body Type
              </label>
              <select
                value={selectedBody}
                onChange={(e) => setSelectedBody(e.target.value)}
                className="bg-transparent text-xs text-white font-medium focus:outline-none cursor-pointer mt-0.5"
              >
                <option value="any" className="bg-[#14171c] text-white">All Body Types</option>
                <option value="suv" className="bg-[#14171c] text-white">SUV</option>
                <option value="sedan" className="bg-[#14171c] text-white">Sedan</option>
                <option value="mpv" className="bg-[#14171c] text-white">MPV / AUV</option>
                <option value="pickup" className="bg-[#14171c] text-white">Pickup</option>
                <option value="van" className="bg-[#14171c] text-white">Van</option>
              </select>
            </div>

            {/* Submit */}
            <Button type="submit" variant="primary" icon={<MagnifyingGlass size={16} weight="bold" />}>
              Find Vehicles
            </Button>
          </form>
        </div>
      </section>

      {/* ── BRAND STRIP ────────────────────────────────────────────────── */}
      <section className="px-4 sm:px-6 lg:px-8 py-8 border-y border-white/5 bg-black/20">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7b828a]">
            Top Makes in Stock
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {brands.map((b) => (
              <button
                key={b.name}
                onClick={() => navigate(`/cars?brand=${b.name}`)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 hover:border-white/20 text-xs font-semibold text-white transition-all cursor-pointer"
              >
                <span>{b.icon}</span>
                <span>{b.name}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED CERTIFIED INVENTORY ───────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">
              Verified & Inspected
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white">
              Featured Inventory
            </h2>
          </div>
          <Link to="/cars">
            <Button variant="subtle" icon={<ArrowRight size={16} />}>
              View All Vehicles
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-96 rounded-2xl bg-white/[0.03] animate-pulse border border-white/5" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {carsData?.items.map((car) => (
              <VehicleCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </section>

      {/* ── WHY KABUYO / VALUE PROPOSITIONS ────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">
            The Marketplace Standard
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white mb-4">
            Engineered For Absolute Peace of Mind
          </h2>
          <p className="text-sm text-[#a2aab2] leading-relaxed">
            Every vehicle in our showroom goes through rigorous diagnostic checks, title verification, and transparent paperwork.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <GlassCard className="p-8 flex flex-col gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-sky-300">
              <ShieldCheck size={28} weight="fill" />
            </div>
            <h3 className="text-xl font-bold font-heading text-white">160-Point Diagnostic Check</h3>
            <p className="text-xs text-[#a2aab2] leading-relaxed">
              Full chassis inspection, computerized engine scanning, flood history audit, and road testing before listing.
            </p>
          </GlassCard>

          <GlassCard className="p-8 flex flex-col gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-sky-300">
              <Clock size={28} weight="fill" />
            </div>
            <h3 className="text-xl font-bold font-heading text-white">48-Hour Deposit Lock</h3>
            <p className="text-xs text-[#a2aab2] leading-relaxed">
              Hold your chosen vehicle with an official 2% deposit. If you change your mind during inspection, terms apply seamlessly.
            </p>
          </GlassCard>

          <GlassCard className="p-8 flex flex-col gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-sky-300">
              <CurrencyCircleDollar size={28} weight="fill" />
            </div>
            <h3 className="text-xl font-bold font-heading text-white">Low 6.5% Consignment Fee</h3>
            <p className="text-xs text-[#a2aab2] leading-relaxed">
              Sellers receive maximum net payout. We handle professional detailing, photography, and buyer financing.
            </p>
          </GlassCard>
        </div>
      </section>

      {/* ── CONSIGN / SELL BANNER ───────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <GlassCard variant="elevated" className="p-8 sm:p-12 relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">
                Sell or Consign Your Vehicle
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-white mb-3">
                Get Top Market Value For Your Car in Batangas
              </h2>
              <p className="text-xs sm:text-sm text-[#b3bac1] leading-relaxed">
                Submit your vehicle details in 3 minutes. Our expert appraisers will inspect, detail, and list your car to thousands of qualified buyers.
              </p>
            </div>
            <div className="shrink-0 flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              <Link to="/sell" className="w-full sm:w-auto">
                <Button size="lg" variant="primary" icon={<HandCoins size={20} weight="bold" />} className="w-full">
                  Submit Car Details
                </Button>
              </Link>
              <Link to="/contact" className="w-full sm:w-auto">
                <Button size="lg" variant="glass" className="w-full">
                  Visit Showroom
                </Button>
              </Link>
            </div>
          </div>
        </GlassCard>
      </section>
    </div>
  );
};

