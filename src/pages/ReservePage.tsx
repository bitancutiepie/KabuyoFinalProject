import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import {
  BookmarkSimple,
  Clock,
  ShieldCheck,
  CheckCircle,
  Phone,
  ChatCircle,
  Envelope,
  Warning,
} from '@phosphor-icons/react';

export const ReservePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const carId = searchParams.get('carId');

  const { data: car, isLoading: carLoading } = useQuery({
    queryKey: ['reserve-car', carId],
    queryFn: () => (carId ? api.cars.get(carId) : Promise.reject('No carId')),
    enabled: Boolean(carId),
  });

  const [formData, setFormData] = useState({
    buyerName: '',
    buyerEmail: '',
    buyerPhone: '',
    contactMethod: 'phone' as 'phone' | 'whatsapp' | 'email',
    notes: '',
  });

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        buyerName: user.full_name || prev.buyerName,
        buyerEmail: user.email || prev.buyerEmail,
        buyerPhone: user.phone || prev.buyerPhone,
      }));
    }
  }, [user]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!carId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <GlassCard className="p-8 space-y-4">
          <Warning size={40} className="text-amber-400 mx-auto" />
          <h2 className="text-xl font-bold font-heading text-white">No Vehicle Selected</h2>
          <p className="text-xs text-[#a2aab2]">
            Please select a vehicle from our inventory to place a 48-hour reservation hold.
          </p>
          <Link to="/cars">
            <Button variant="primary">Browse Cars</Button>
          </Link>
        </GlassCard>
      </div>
    );
  }

  if (carLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="inline-block w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-xs text-[#a8afb7]">Loading vehicle hold details...</p>
      </div>
    );
  }

  if (!car || car.status !== 'available') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <GlassCard className="p-8 space-y-4">
          <Warning size={40} className="text-amber-400 mx-auto" />
          <h2 className="text-xl font-bold font-heading text-white">Vehicle Not Available For Hold</h2>
          <p className="text-xs text-[#a2aab2]">
            This vehicle is currently under hold by another buyer or has been sold.
          </p>
          <Link to="/cars">
            <Button variant="primary">Browse Other Vehicles</Button>
          </Link>
        </GlassCard>
      </div>
    );
  }

  const numericPrice = Number(car.price || 0);
  const depositAmount = Math.round(numericPrice * 0.02);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.reservations.create({
        carId: car.id,
        buyerName: formData.buyerName,
        buyerEmail: formData.buyerEmail,
        buyerPhone: formData.buyerPhone,
        contactMethod: formData.contactMethod,
        notes: formData.notes,
      });

      navigate(`/reservation-confirmation?ref=${res.reservation.ref_no}`);
    } catch (err: any) {
      setError(err.message || 'Failed to place reservation hold. The car might have just been held.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="mb-8">
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1 flex items-center gap-2">
          <Clock size={16} /> Official 48-Hour Hold Checkout
        </div>
        <h1 className="text-3xl font-black font-heading text-white">Reserve Your Vehicle</h1>
        <p className="text-xs text-[#a2aab2] mt-1">
          Lock this certified vehicle with a refundable 2% deposit. The car is removed from open inventory for 48 hours.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Form */}
        <div className="md:col-span-7">
          <GlassCard className="p-6 sm:p-8 space-y-6">
            <h3 className="text-base font-bold font-heading text-white pb-3 border-b border-white/10">
              Buyer Contact Details
            </h3>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Full Legal Name"
                required
                placeholder="Juan dela Cruz"
                value={formData.buyerName}
                onChange={(e) => setFormData({ ...formData, buyerName: e.target.value })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Email Address"
                  type="email"
                  required
                  placeholder="juan@gmail.com"
                  value={formData.buyerEmail}
                  onChange={(e) => setFormData({ ...formData, buyerEmail: e.target.value })}
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  required
                  placeholder="0917 123 4567"
                  value={formData.buyerPhone}
                  onChange={(e) => setFormData({ ...formData, buyerPhone: e.target.value })}
                />
              </div>

              {/* Preferred Contact Method */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4] mb-2 block">
                  Preferred Contact Channel
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'phone', label: 'Call', icon: <Phone size={14} /> },
                    { id: 'whatsapp', label: 'WhatsApp', icon: <ChatCircle size={14} /> },
                    { id: 'email', label: 'Email', icon: <Envelope size={14} /> },
                  ].map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, contactMethod: ch.id as any })}
                      className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        formData.contactMethod === ch.id
                          ? 'bg-white text-black border-white'
                          : 'bg-white/[0.04] border-white/10 text-[#b6bdc4] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {ch.icon}
                      <span>{ch.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
                  Special Instructions or Financing Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g., Planning to inspect Saturday morning; applying for bank loan..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-[#7b828a] focus:outline-none focus:border-white/40"
                />
              </div>

              {/* Terms agreement notice */}
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 text-xs text-[#a2aab2] space-y-2">
                <div className="flex items-center gap-2 font-bold text-white">
                  <ShieldCheck size={16} className="text-sky-300" />
                  <span>Escrow & Hold Policy</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Your deposit secures an unconditional 48-hour hold. Our showroom manager will confirm your reservation receipt immediately. If the vehicle fails inspection, deposits are fully refundable per KaBuyo terms.
                </p>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-4"
                isLoading={loading}
                icon={<BookmarkSimple size={18} weight="bold" />}
              >
                Confirm Hold for {formatPeso(depositAmount)}
              </Button>
            </form>
          </GlassCard>
        </div>

        {/* Right Summary Card */}
        <aside className="md:col-span-5 space-y-4">
          <GlassCard variant="elevated" className="p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#a8afb7]">
              Vehicle Summary
            </h3>

            <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-black/40">
              <img
                src={car.primary_image || (car.images && car.images[0]?.url) || '/assets/car-innova.png'}
                alt={car.model}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-2 left-2">
                <Badge variant="available">Stock #{car.stock_no}</Badge>
              </div>
            </div>

            <div>
              <div className="text-xs text-[#7b828a] uppercase font-bold">{car.brand} · {car.model_year}</div>
              <h4 className="text-lg font-bold font-heading text-white">{car.model} {car.variant || ''}</h4>
            </div>

            <div className="pt-3 border-t border-white/10 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#a8afb7]">Total Vehicle Price</span>
                <span className="font-bold text-white">{formatPeso(car.price)}</span>
              </div>
              <div className="flex items-center justify-between text-sky-300 font-bold">
                <span>Required 2% Deposit</span>
                <span>{formatPeso(depositAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-[#7b828a] pt-1">
                <span>Hold Period</span>
                <span>48 Hours from submission</span>
              </div>
            </div>
          </GlassCard>
        </aside>
      </div>
    </div>
  );
};

