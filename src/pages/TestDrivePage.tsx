import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { SteeringWheel, CalendarBlank, Clock, MapPin, CheckCircle } from '@phosphor-icons/react';

export const TestDrivePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const carId = searchParams.get('carId');

  const { data: car } = useQuery({
    queryKey: ['test-drive-car', carId],
    queryFn: () => (carId ? api.cars.get(carId) : Promise.reject('No carId')),
    enabled: Boolean(carId),
  });

  const { data: inventory } = useQuery({
    queryKey: ['inventory-all-td'],
    queryFn: () => api.cars.list({ limit: 50 }),
    enabled: !carId,
  });

  const [selectedCarId, setSelectedCarId] = useState<string>(carId || '');
  const [formData, setFormData] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    preferredDate: '',
    preferredTime: '10:00 AM',
    notes: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (carId) setSelectedCarId(carId);
  }, [carId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCarId) {
      setError('Please select a vehicle to test drive.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const res = await api.testDrives.create({
        carId: selectedCarId,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        preferredDate: formData.preferredDate,
        preferredTime: formData.preferredTime,
        notes: formData.notes,
      });

      navigate(`/booking-confirmation?ref=${res.refNo}`);
    } catch (err: any) {
      setError(err.message || 'Failed to schedule test drive');
    } finally {
      setLoading(false);
    }
  };

  const targetCar = car || inventory?.items.find((c) => String(c.id) === selectedCarId);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="mb-8">
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1 flex items-center gap-2">
          <SteeringWheel size={16} /> VIP Showroom Experience
        </div>
        <h1 className="text-3xl font-black font-heading text-white">Schedule a Test Drive</h1>
        <p className="text-xs sm:text-sm text-[#a2aab2] mt-1">
          Take any certified vehicle on a comprehensive highway & city test drive around CJM Auto Garage, Sta. Teresita.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Form */}
        <div className="md:col-span-7">
          <GlassCard className="p-6 sm:p-8 space-y-6">
            <h3 className="text-base font-bold font-heading text-white pb-3 border-b border-white/10">
              Booking Details
            </h3>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Select Car if not specified in URL */}
              {!carId && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
                    Select Vehicle
                  </label>
                  <select
                    value={selectedCarId}
                    onChange={(e) => setSelectedCarId(e.target.value)}
                    required
                    className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="" disabled className="bg-[#14171c]">Choose from available stock...</option>
                    {inventory?.items.map((c) => (
                      <option key={c.id} value={c.id} className="bg-[#14171c]">
                        {c.model_year} {c.brand} {c.model} (#{c.stock_no})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <Input
                label="Full Name"
                required
                placeholder="Juan dela Cruz"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Email Address"
                  type="email"
                  required
                  placeholder="juan@gmail.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  required
                  placeholder="0917 123 4567"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Preferred Date"
                  type="date"
                  required
                  value={formData.preferredDate}
                  onChange={(e) => setFormData({ ...formData, preferredDate: e.target.value })}
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
                    Time Slot
                  </label>
                  <select
                    value={formData.preferredTime}
                    onChange={(e) => setFormData({ ...formData, preferredTime: e.target.value })}
                    className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="9:00 AM" className="bg-[#14171c]">9:00 AM - Morning</option>
                    <option value="10:30 AM" className="bg-[#14171c]">10:30 AM - Morning</option>
                    <option value="1:30 PM" className="bg-[#14171c]">1:30 PM - Afternoon</option>
                    <option value="3:00 PM" className="bg-[#14171c]">3:00 PM - Afternoon</option>
                    <option value="4:30 PM" className="bg-[#14171c]">4:30 PM - Late Afternoon</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
                  Driver's License & Viewing Requests (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Bring valid driver's license for highway test drive..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-4"
                isLoading={loading}
                icon={<SteeringWheel size={18} weight="bold" />}
              >
                Confirm Test Drive Appointment
              </Button>
            </form>
          </GlassCard>
        </div>

        {/* Right Info */}
        <aside className="md:col-span-5 space-y-4">
          {targetCar && (
            <GlassCard variant="elevated" className="p-6 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#a8afb7]">
                Selected Vehicle
              </h4>
              <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-black/40">
                <img
                  src={targetCar.primary_image || (targetCar.images && targetCar.images[0]?.url) || '/assets/car-innova.png'}
                  alt={targetCar.model}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="text-xs text-[#7b828a] uppercase font-bold">{targetCar.brand} · {targetCar.model_year}</div>
                <div className="text-lg font-bold text-white">{targetCar.model} {targetCar.variant || ''}</div>
              </div>
            </GlassCard>
          )}

          <GlassCard className="p-6 space-y-3 text-xs text-[#b6bdc4]">
            <h4 className="font-bold text-white flex items-center gap-2">
              <MapPin size={16} className="text-sky-300" /> Location & Checklist
            </h4>
            <p className="text-[11px] text-[#a2aab2]">
              Showroom: CJM Auto Garage, Calayaan, Sta. Teresita, Batangas.
            </p>
            <ul className="space-y-1.5 text-[11px] text-[#b6bdc4]">
              <li>✓ Please present valid Philippine Driver's License.</li>
              <li>✓ Accompanied by certified test technician.</li>
              <li>✓ Route includes scenic provincial highway & incline test.</li>
            </ul>
          </GlassCard>
        </aside>
      </div>
    </div>
  );
};

