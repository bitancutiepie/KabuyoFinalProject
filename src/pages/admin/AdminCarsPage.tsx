import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso, formatKm } from '../../services/api';
import type { Car } from '../../types';
import { GlassCard } from '../../components/ui/GlassCard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import {
  Car as CarIcon,
  Plus,
  MagnifyingGlass,
  Trash,
  CheckCircle,
  Eye,
} from '@phosphor-icons/react';

export const AdminCarsPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);

  const { data: carsData, isLoading, refetch } = useQuery({
    queryKey: ['admin-cars', searchTerm, statusFilter],
    queryFn: () =>
      api.admin.cars({
        q: searchTerm || undefined,
        status: statusFilter || undefined,
        limit: 50,
      }),
  });

  const [newCar, setNewCar] = useState({
    stock_no: '',
    brand: 'Toyota',
    model: '',
    variant: '',
    model_year: 2022,
    price: 750000,
    mileage_km: 35000,
    transmission: 'automatic' as const,
    fuel: 'gasoline' as const,
    body_type: 'suv' as const,
    assurance: '160-point' as const,
    description: '',
  });

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await api.admin.setCarStatus(id, status);
      refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    }
  };

  const handleHideCar = async (id: number) => {
    if (!confirm('Are you sure you want to hide this vehicle from the public catalog?')) return;
    try {
      await api.admin.hideCar(id);
      refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to hide vehicle');
    }
  };

  const handleCreateCar = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createCar(newCar);
      setAddModalOpen(false);
      refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to create vehicle');
    }
  };

  const items = carsData?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">
            Catalog Administration
          </div>
          <h1 className="text-3xl font-black font-heading text-white">Inventory Management</h1>
        </div>

        <Button
          variant="primary"
          icon={<Plus size={16} weight="bold" />}
          onClick={() => setAddModalOpen(true)}
        >
          Add New Vehicle
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="w-full sm:w-72">
          <Input
            placeholder="Search make, model, stock #"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<MagnifyingGlass size={16} />}
            className="py-2 text-xs"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
        >
          <option value="" className="bg-[#14171c]">All Statuses</option>
          <option value="available" className="bg-[#14171c]">Available</option>
          <option value="reserved" className="bg-[#14171c]">Reserved</option>
          <option value="sold" className="bg-[#14171c]">Sold</option>
          <option value="hidden" className="bg-[#14171c]">Hidden</option>
        </select>
      </div>

      {/* Vehicles Table */}
      <GlassCard className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-[#7b828a] uppercase font-bold text-[10px] tracking-wider">
              <th className="p-4">Stock #</th>
              <th className="p-4">Vehicle</th>
              <th className="p-4">Price</th>
              <th className="p-4">Specs</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#7b828a]">
                  Loading inventory...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#7b828a]">
                  No vehicles found matching filters.
                </td>
              </tr>
            ) : (
              items.map((car) => (
                <tr key={car.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono font-bold text-sky-200">#{car.stock_no}</td>
                  <td className="p-4">
                    <div className="font-bold text-white text-sm">
                      {car.model_year} {car.brand} {car.model}
                    </div>
                    <div className="text-[#7b828a] text-[11px]">{car.variant || ''}</div>
                  </td>
                  <td className="p-4 font-bold text-white">{formatPeso(car.price)}</td>
                  <td className="p-4 text-[#a2aab2]">
                    <div>{formatKm(car.mileage_km)} · {car.transmission}</div>
                    <div className="capitalize">{car.fuel} · {car.body_type}</div>
                  </td>
                  <td className="p-4">
                    <select
                      value={car.status}
                      onChange={(e) => handleStatusChange(car.id, e.target.value)}
                      className="bg-white/10 border border-white/15 rounded-lg px-2 py-1 text-xs text-white focus:outline-none cursor-pointer capitalize"
                    >
                      <option value="available" className="bg-[#14171c]">Available</option>
                      <option value="reserved" className="bg-[#14171c]">Reserved</option>
                      <option value="sold" className="bg-[#14171c]">Sold</option>
                      <option value="hidden" className="bg-[#14171c]">Hidden</option>
                    </select>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      onClick={() => handleHideCar(car.id)}
                      title="Hide vehicle"
                      className="p-1.5 rounded-lg text-red-300 hover:text-red-100 hover:bg-red-500/20 cursor-pointer"
                    >
                      <Trash size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </GlassCard>

      {/* Create New Car Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add New Vehicle to Inventory"
      >
        <form onSubmit={handleCreateCar} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Stock #"
              required
              placeholder="e.g. KB-108"
              value={newCar.stock_no}
              onChange={(e) => setNewCar({ ...newCar, stock_no: e.target.value })}
            />
            <Input
              label="Brand"
              required
              placeholder="Toyota"
              value={newCar.brand}
              onChange={(e) => setNewCar({ ...newCar, brand: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Model"
              required
              placeholder="Innova, Fortuner, Vios"
              value={newCar.model}
              onChange={(e) => setNewCar({ ...newCar, model: e.target.value })}
            />
            <Input
              label="Variant"
              placeholder="2.5 E, 2.8 GR-S"
              value={newCar.variant}
              onChange={(e) => setNewCar({ ...newCar, variant: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Input
              label="Year"
              type="number"
              required
              value={newCar.model_year}
              onChange={(e) => setNewCar({ ...newCar, model_year: Number(e.target.value) })}
            />
            <Input
              label="Price (₱)"
              type="number"
              required
              value={newCar.price}
              onChange={(e) => setNewCar({ ...newCar, price: Number(e.target.value) })}
            />
            <Input
              label="Mileage (km)"
              type="number"
              required
              value={newCar.mileage_km}
              onChange={(e) => setNewCar({ ...newCar, mileage_km: Number(e.target.value) })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Button type="button" variant="subtle" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Vehicle
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

