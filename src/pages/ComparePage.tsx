import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso, formatKm } from '../services/api';
import { useCompare } from '../context/CompareContext';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import {
  ArrowsLeftRight,
  Plus,
  Trash,
  CheckCircle,
  XCircle,
  BookmarkSimple,
  Car as CarIcon,
} from '@phosphor-icons/react';

export const ComparePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedIds, removeFromCompare, addToCompare, clearCompare } = useCompare();

  // If URL has ?ids=..., sync with compare
  const urlIds = searchParams.get('ids');
  const activeIds = urlIds
    ? urlIds.split(',').map((s) => Number(s.trim())).filter((n) => !isNaN(n) && n > 0)
    : selectedIds;

  // Fetch cars being compared
  const { data: compareData, isLoading } = useQuery({
    queryKey: ['compare-cars', activeIds],
    queryFn: () => (activeIds.length > 0 ? api.cars.compare(activeIds) : Promise.resolve({ items: [] })),
    enabled: activeIds.length > 0,
  });

  // Fetch full inventory list for the "Add car to slot" dropdown
  const { data: inventoryData } = useQuery({
    queryKey: ['inventory-all'],
    queryFn: () => api.cars.list({ limit: 50 }),
  });

  const cars = compareData?.items || [];

  const handleAddSlotCar = (id: number) => {
    addToCompare(id);
    const nextIds = [...activeIds, id];
    setSearchParams({ ids: nextIds.join(',') });
  };

  const handleRemoveCar = (id: number) => {
    removeFromCompare(id);
    const nextIds = activeIds.filter((item) => item !== id);
    if (nextIds.length > 0) {
      setSearchParams({ ids: nextIds.join(',') });
    } else {
      setSearchParams({});
    }
  };

  const availableToAdd = inventoryData?.items.filter((c) => !activeIds.includes(c.id)) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-8 mb-8 border-b border-white/10 gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1 flex items-center gap-2">
            <ArrowsLeftRight size={16} /> Side-by-Side Evaluation
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-heading text-white">
            Compare Certified Vehicles
          </h1>
        </div>

        {cars.length > 0 && (
          <div className="flex items-center gap-3">
            <Button
              variant="subtle"
              size="sm"
              icon={<Trash size={14} />}
              onClick={clearCompare}
            >
              Clear Matrix
            </Button>
            <Link to="/cars">
              <Button variant="glass" size="sm" icon={<Plus size={14} />}>
                Browse More
              </Button>
            </Link>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="py-20 text-center">
          <div className="inline-block w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <p className="mt-4 text-xs text-[#a8afb7]">Loading comparison specs...</p>
        </div>
      ) : cars.length === 0 ? (
        <GlassCard className="p-12 text-center max-w-xl mx-auto flex flex-col items-center gap-4">
          <CarIcon size={48} className="text-[#7b828a]" />
          <h2 className="text-xl font-bold font-heading text-white">No Vehicles in Comparison</h2>
          <p className="text-xs text-[#a2aab2]">
            Select vehicles from the inventory catalog or add one from below to compare specifications, pricing, and 48-hour hold terms side-by-side.
          </p>
          <Link to="/cars">
            <Button variant="primary">Explore Inventory</Button>
          </Link>
        </GlassCard>
      ) : (
        <div className="overflow-x-auto pb-6">
          <table className="w-full min-w-[700px] border-collapse text-left text-xs">
            {/* Header row: Car cards */}
            <thead>
              <tr className="border-b border-white/10">
                <th className="w-48 p-4 font-bold text-[#7b828a] uppercase tracking-wider align-top">
                  Vehicle
                </th>
                {cars.map((car) => {
                  const deposit = Math.round(Number(car.price || 0) * 0.02);
                  const img = car.primary_image || (car.images && car.images[0]?.url) || '/assets/car-innova.png';

                  return (
                    <th key={car.id} className="p-4 align-top min-w-[220px]">
                      <div className="space-y-3">
                        <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-black/40 border border-white/10">
                          <img src={img} alt={car.model} className="w-full h-full object-cover" />
                          <button
                            onClick={() => handleRemoveCar(car.id)}
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 text-white hover:text-red-300 backdrop-blur-md cursor-pointer"
                            title="Remove from comparison"
                          >
                            <Trash size={14} />
                          </button>
                        </div>

                        <div>
                          <span className="text-[10px] uppercase font-bold text-[#7b828a]">
                            {car.brand} · {car.model_year}
                          </span>
                          <h3 className="text-sm font-bold font-heading text-white line-clamp-1">
                            {car.model} {car.variant || ''}
                          </h3>
                        </div>

                        <div className="text-lg font-black font-heading text-white">
                          {formatPeso(car.price)}
                        </div>

                        <div className="flex flex-col gap-2 pt-1">
                          {car.status === 'available' ? (
                            <Link to={`/reserve?carId=${car.id}`} className="block">
                              <Button
                                size="sm"
                                variant="primary"
                                className="w-full"
                                icon={<BookmarkSimple size={14} weight="bold" />}
                              >
                                Hold ({formatPeso(deposit)})
                              </Button>
                            </Link>
                          ) : (
                            <Button size="sm" variant="subtle" disabled className="w-full">
                              Under Hold
                            </Button>
                          )}
                          <Link to={`/cars/${car.id}`} className="block">
                            <Button size="sm" variant="glass" className="w-full">
                              Full Specs
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </th>
                  );
                })}

                {/* Add slot column if fewer than 4 */}
                {cars.length < 4 && (
                  <th className="p-4 align-top w-56">
                    <div className="h-64 rounded-2xl border-2 border-dashed border-white/10 hover:border-white/25 flex flex-col items-center justify-center p-4 text-center gap-3 transition-colors">
                      <Plus size={24} className="text-[#7b828a]" />
                      <span className="text-xs font-semibold text-[#b6bdc4]">Add Vehicle to Compare</span>
                      <select
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val) handleAddSlotCar(val);
                        }}
                        defaultValue=""
                        className="w-full bg-white/10 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none cursor-pointer"
                      >
                        <option value="" disabled className="bg-[#14171c]">
                          Select from stock...
                        </option>
                        {availableToAdd.map((inv) => (
                          <option key={inv.id} value={inv.id} className="bg-[#14171c]">
                            {inv.model_year} {inv.brand} {inv.model} ({formatPeso(inv.price)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </th>
                )}
              </tr>
            </thead>

            {/* Spec Comparison Rows */}
            <tbody className="divide-y divide-white/5">
              <tr>
                <td className="p-4 font-semibold text-[#7b828a]">Stock Number</td>
                {cars.map((car) => (
                  <td key={car.id} className="p-4 text-white font-mono font-medium">
                    #{car.stock_no}
                  </td>
                ))}
                {cars.length < 4 && <td />}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-[#7b828a]">48-Hour Deposit</td>
                {cars.map((car) => {
                  const dep = Math.round(Number(car.price || 0) * 0.02);
                  return (
                    <td key={car.id} className="p-4 text-sky-300 font-bold">
                      {formatPeso(dep)} (2%)
                    </td>
                  );
                })}
                {cars.length < 4 && <td />}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-[#7b828a]">Mileage</td>
                {cars.map((car) => (
                  <td key={car.id} className="p-4 text-white font-medium">
                    {formatKm(car.mileage_km)}
                  </td>
                ))}
                {cars.length < 4 && <td />}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-[#7b828a]">Transmission</td>
                {cars.map((car) => (
                  <td key={car.id} className="p-4 text-white capitalize font-medium">
                    {car.transmission}
                  </td>
                ))}
                {cars.length < 4 && <td />}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-[#7b828a]">Fuel Type</td>
                {cars.map((car) => (
                  <td key={car.id} className="p-4 text-white capitalize font-medium">
                    {car.fuel}
                  </td>
                ))}
                {cars.length < 4 && <td />}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-[#7b828a]">Body Style</td>
                {cars.map((car) => (
                  <td key={car.id} className="p-4 text-white capitalize font-medium">
                    {car.body_type}
                  </td>
                ))}
                {cars.length < 4 && <td />}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-[#7b828a]">Assurance</td>
                {cars.map((car) => (
                  <td key={car.id} className="p-4">
                    {car.assurance === '160-point' ? (
                      <Badge variant="verified" icon={<CheckCircle weight="fill" size={12} />}>
                        160-Point Certified
                      </Badge>
                    ) : (
                      <span className="text-[#a2aab2] capitalize">{car.assurance}</span>
                    )}
                  </td>
                ))}
                {cars.length < 4 && <td />}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-[#7b828a]">Showroom Hub</td>
                {cars.map((car) => (
                  <td key={car.id} className="p-4 text-[#b6bdc4]">
                    {car.city_hub || 'Sta. Teresita, Batangas'}
                  </td>
                ))}
                {cars.length < 4 && <td />}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

