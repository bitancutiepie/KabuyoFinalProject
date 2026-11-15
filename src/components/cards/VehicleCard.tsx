import React from 'react';
import { Link } from 'react-router-dom';
import type { Car } from '../../types';
import { formatPeso, formatKm } from '../../services/api';
import { GlassCard } from '../ui/GlassCard';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { useCompare } from '../../context/CompareContext';
import {
  GasPump,
  Gauge,
  GearSix,
  CheckCircle,
  ArrowsLeftRight,
  ShieldCheck,
  BookmarkSimple,
} from '@phosphor-icons/react';

interface VehicleCardProps {
  car: Car;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({ car }) => {
  const { isInCompare, toggleCompare } = useCompare();
  const comparing = isInCompare(car.id);

  // Compute image URL (handle relative /uploads or /assets)
  const rawImg =
    car.primaryImage ||
    car.primary_image ||
    (car.images && car.images[0]?.url) ||
    '/assets/car-innova.png';
  const imageUrl = rawImg.startsWith('http') || rawImg.startsWith('/') ? rawImg : `/${rawImg}`;

  const isAvailable = car.status === 'available';
  const isReserved = car.status === 'reserved';
  const displayYear = car.year || car.model_year;
  const displayMileage = car.mileageKm ?? car.mileage_km;

  return (
    <GlassCard className="group flex flex-col h-full overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
      {/* Top Media Container */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/40">
        <img
          src={imageUrl}
          alt={`${displayYear} ${car.brand} ${car.model}`}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          loading="lazy"
        />

        {/* Status Badge */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start z-10">
          {isAvailable && (
            <Badge variant="available" icon={<CheckCircle weight="fill" size={13} />}>
              Available
            </Badge>
          )}
          {isReserved && (
            <Badge variant="reserved">
              Under Hold
            </Badge>
          )}
          {car.status === 'sold' && (
            <Badge variant="sold">
              Sold
            </Badge>
          )}

          {car.assurance === '160-point' && (
            <Badge variant="verified" icon={<ShieldCheck weight="fill" size={13} />}>
              160-Point Certified
            </Badge>
          )}
        </div>

        {/* Compare Toggle Button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            toggleCompare(car.id);
          }}
          title={comparing ? 'Remove from compare' : 'Add to compare'}
          className={`absolute top-3 right-3 p-2 rounded-xl backdrop-blur-md transition-all duration-200 z-10 cursor-pointer ${
            comparing
              ? 'bg-white text-black shadow-lg scale-105'
              : 'bg-black/50 text-white/80 hover:bg-black/70 hover:text-white border border-white/15'
          }`}
        >
          <ArrowsLeftRight size={16} weight={comparing ? 'bold' : 'regular'} />
        </button>

        {/* Bottom vignette */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
      </div>

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-5 gap-3.5">
        <div>
          <div className="flex items-center justify-between text-xs text-[#a8afb7] mb-1">
            <span className="font-semibold uppercase tracking-wider">{car.brand}</span>
            <span>{displayYear}</span>
          </div>
          <Link
            to={`/cars/${car.id}`}
            className="text-lg font-bold font-heading text-white hover:text-sky-300 transition-colors line-clamp-1"
          >
            {car.brand} {car.model} {car.variant || ''}
          </Link>
        </div>

        {/* Specs Strip */}
        <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-xl bg-white/[0.03] border border-white/5 text-xs text-[#b6bdc4]">
          <div className="flex items-center gap-1.5 truncate" title={`${displayMileage} km`}>
            <Gauge size={14} className="shrink-0 text-[#7b828a]" />
            <span className="truncate">{formatKm(displayMileage)}</span>
          </div>
          <div className="flex items-center gap-1.5 capitalize truncate" title={car.transmission}>
            <GearSix size={14} className="shrink-0 text-[#7b828a]" />
            <span className="truncate">{car.transmission}</span>
          </div>
          <div className="flex items-center gap-1.5 capitalize truncate" title={car.fuel}>
            <GasPump size={14} className="shrink-0 text-[#7b828a]" />
            <span className="truncate">{car.fuel}</span>
          </div>
        </div>

        {/* Footer: Price & CTA */}
        <div className="mt-auto pt-3 flex items-center justify-between border-t border-white/10 gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#7b828a] font-medium">Price</div>
            <div className="text-xl font-extrabold font-heading text-white">{formatPeso(car.price)}</div>
          </div>

          <div className="flex items-center gap-2">
            {isAvailable ? (
              <Link to={`/reserve?carId=${car.id}`}>
                <Button size="sm" variant="primary" icon={<BookmarkSimple size={14} weight="bold" />}>
                  Hold
                </Button>
              </Link>
            ) : (
              <Link to={`/cars/${car.id}`}>
                <Button size="sm" variant="subtle">
                  Details
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </GlassCard>
  );
};

