import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, formatPeso, formatKm } from '../services/api';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { useCompare } from '../context/CompareContext';
import {
  ShieldCheck,
  Clock,
  Gauge,
  GearSix,
  GasPump,
  Car as CarIcon,
  CheckCircle,
  ArrowsLeftRight,
  BookmarkSimple,
  SteeringWheel,
  ChatCircleText,
  Calculator,
  CalendarBlank,
  Star,
  MapPin,
  FileText,
} from '@phosphor-icons/react';

export const CarDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isInCompare, toggleCompare } = useCompare();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: 'Hello, I am interested in this vehicle. Is it still available for viewing?',
  });
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryLoading, setInquiryLoading] = useState(false);

  // Fetch Car details
  const { data: car, isLoading, error } = useQuery({
    queryKey: ['car-details', id],
    queryFn: () => api.cars.get(id!),
    enabled: Boolean(id),
  });

  // Fetch Reviews
  const { data: reviewsData } = useQuery({
    queryKey: ['car-reviews', id],
    queryFn: () => api.cars.reviews(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="inline-block w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-xs text-[#a8afb7]">Loading vehicle specifications...</p>
      </div>
    );
  }

  if (error || !car) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <GlassCard className="p-10 space-y-4">
          <h2 className="text-2xl font-bold font-heading text-white">Vehicle Not Found</h2>
          <p className="text-xs text-[#a2aab2]">
            The vehicle listing you requested might have been sold or removed.
          </p>
          <Link to="/cars">
            <Button variant="primary">Browse All Inventory</Button>
          </Link>
        </GlassCard>
      </div>
    );
  }

  const numericPrice = Number(car.price || 0);
  const depositAmount = Math.round(numericPrice * 0.02);
  const estimatedMonthly = Math.round((numericPrice * 0.8 * 1.24) / 36);

  const displayYear = car.year || car.model_year;
  const displayStock = car.stockNo || car.stock_no;
  const displayMileage = car.mileageKm ?? car.mileage_km;

  const rawImages =
    car.images && car.images.length > 0
      ? car.images.map((img) => img.url)
      : [car.primaryImage || car.primary_image || '/assets/car-innova.png'];
  const images = rawImages.map((url) => (url.startsWith('http') || url.startsWith('/') ? url : `/${url}`));
  const currentImage = images[activeImageIndex] || images[0];

  const comparing = isInCompare(car.id);
  const isAvailable = car.status === 'available';

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryLoading(true);
    try {
      await api.inquiries.create({
        carId: car.id,
        name: inquiryForm.name,
        email: inquiryForm.email,
        phone: inquiryForm.phone,
        message: inquiryForm.message,
        type: 'general',
      });
      setInquirySent(true);
    } catch (err: any) {
      alert(err.message || 'Failed to send inquiry');
    } finally {
      setInquiryLoading(false);
    }
  };

  const checklistItems = [
    { title: 'Chassis & Frame', desc: 'No structural weld defects or collision repairs' },
    { title: 'Powertrain & OBD-II', desc: 'Zero engine fault codes, full compression verified' },
    { title: 'Transmission & Drivetrain', desc: 'Smooth shift engagement and fluid analysis passed' },
    { title: 'Electrical & Diagnostics', desc: 'All sensors, alternator, starter & lighting verified' },
    { title: 'Suspension & Steering', desc: 'Bushings, tie-rods, ball joints & shocks inspected' },
    { title: 'Airbags & Safety', desc: 'SRS modules active, ABS sensors responsive' },
    { title: 'Air Conditioning', desc: 'Cabin compressor and climate control cooling to spec' },
    { title: 'LTO Papers & Title', desc: 'Original OR/CR verified clean of encumbrance/alarms' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* ── TOP HEADLINE STRIP ────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-6 mb-8 border-b border-white/10 gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs uppercase font-bold tracking-wider text-sky-300">
              {car.brand} · Stock #{displayStock}
            </span>
            {isAvailable ? (
              <Badge variant="available">Available in Showroom</Badge>
            ) : car.status === 'reserved' ? (
              <Badge variant="reserved">Active Hold</Badge>
            ) : (
              <Badge variant="sold">Sold</Badge>
            )}
            {car.assurance === '160-point' && (
              <Badge variant="verified" icon={<ShieldCheck weight="fill" size={13} />}>
                160-Point Certified
              </Badge>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-heading text-white">
            {displayYear} {car.brand} {car.model} {car.variant || ''}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant={comparing ? 'primary' : 'glass'}
            icon={<ArrowsLeftRight size={16} weight={comparing ? 'bold' : 'regular'} />}
            onClick={() => toggleCompare(car.id)}
          >
            {comparing ? 'In Comparison' : 'Compare'}
          </Button>

          <Button
            variant="glass"
            icon={<ChatCircleText size={16} />}
            onClick={() => setInquiryModalOpen(true)}
          >
            Inquire
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ── LEFT COLUMN: GALLERY & SPECS ───────────────────────────── */}
        <div className="lg:col-span-8 space-y-8">
          {/* Main Stage Image */}
          <GlassCard className="overflow-hidden p-2">
            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-black/60">
              <img
                src={currentImage}
                alt={`${car.brand} ${car.model}`}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 right-3 px-3 py-1 rounded-lg bg-black/70 backdrop-blur-md text-[11px] font-semibold text-white">
                Photo {activeImageIndex + 1} of {images.length}
              </div>
            </div>

            {/* Thumbnail Carousel */}
            {images.length > 1 && (
              <div className="flex items-center gap-2 pt-3 px-1 overflow-x-auto">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                      activeImageIndex === idx ? 'border-sky-400 scale-105' : 'border-white/10 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="Thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </GlassCard>

          {/* Quick Specifications Matrix */}
          <GlassCard className="p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
              <Gauge size={18} className="text-sky-300" />
              Technical Specifications
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[11px] uppercase tracking-wider text-[#7b828a] font-semibold block">Mileage</span>
                <span className="text-sm font-bold text-white mt-1 block">{formatKm(displayMileage)}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[11px] uppercase tracking-wider text-[#7b828a] font-semibold block">Transmission</span>
                <span className="text-sm font-bold text-white mt-1 capitalize block">{car.transmission}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[11px] uppercase tracking-wider text-[#7b828a] font-semibold block">Fuel Type</span>
                <span className="text-sm font-bold text-white mt-1 capitalize block">{car.fuel}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[11px] uppercase tracking-wider text-[#7b828a] font-semibold block">Body Style</span>
                <span className="text-sm font-bold text-white mt-1 capitalize block">{car.body_type}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[11px] uppercase tracking-wider text-[#7b828a] font-semibold block">Model Year</span>
                <span className="text-sm font-bold text-white mt-1 block">{displayYear}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[11px] uppercase tracking-wider text-[#7b828a] font-semibold block">Condition</span>
                <span className="text-sm font-bold text-white mt-1 capitalize block">{car.condition_type}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[11px] uppercase tracking-wider text-[#7b828a] font-semibold block">Exterior Color</span>
                <span className="text-sm font-bold text-white mt-1 block">{car.color || 'Standard'}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[11px] uppercase tracking-wider text-[#7b828a] font-semibold block">Location</span>
                <span className="text-sm font-bold text-white mt-1 block">{car.city_hub || 'Sta. Teresita'}</span>
              </div>
            </div>
          </GlassCard>

          {/* 160-Point Diagnostic Inspection */}
          <GlassCard className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <ShieldCheck size={18} className="text-sky-300" />
                160-Point Certified Inspection
              </h3>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                <CheckCircle size={14} weight="fill" /> Passed All Checks
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {checklistItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-white/[0.02] border border-white/5"
                >
                  <CheckCircle size={16} weight="fill" className="text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-white">{item.title}</h4>
                    <p className="text-[11px] text-[#a2aab2] mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Description */}
          {car.description && (
            <GlassCard className="p-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-3 flex items-center gap-2">
                <FileText size={18} className="text-sky-300" />
                Vehicle Overview
              </h3>
              <div className="text-xs sm:text-sm text-[#b3bac1] leading-relaxed whitespace-pre-line">
                {car.description}
              </div>
            </GlassCard>
          )}

          {/* Reviews Section */}
          <GlassCard className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Star size={18} weight="fill" className="text-amber-300" />
                Verified Buyer Reviews
              </h3>
              {reviewsData && (
                <span className="text-xs text-[#a8afb7]">
                  {(reviewsData.items || []).length} review{(reviewsData.items || []).length !== 1 ? 's' : ''}
                </span>
              )}
            </div>

            {reviewsData && (reviewsData.items || []).length > 0 ? (
              <div className="space-y-4">
                {(reviewsData.items || []).map((rev: any) => (
                  <div key={rev.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{rev.authorName || rev.user_name || 'Verified Buyer'}</span>
                      <div className="flex items-center text-amber-300 text-xs">
                        {[...Array(rev.rating || 5)].map((_, i) => (
                          <Star key={i} weight="fill" size={12} />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-[#a2aab2] leading-relaxed">{rev.body || rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#7b828a]">
                No public reviews submitted yet for this vehicle stock.
              </p>
            )}
          </GlassCard>
        </div>

        {/* ── RIGHT COLUMN: STICKY PRICING & ACTION CARD ─────────────── */}
        <aside className="lg:col-span-4 sticky top-24 space-y-6">
          <GlassCard variant="elevated" className="p-6 space-y-6">
            {/* Price Box */}
            <div className="pb-4 border-b border-white/10">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#a8afb7]">
                Cash Price Guarantee
              </span>
              <div className="text-3xl sm:text-4xl font-black font-heading text-white mt-1">
                {formatPeso(car.price)}
              </div>
              <div className="text-xs text-sky-300 font-medium mt-1 flex items-center gap-1.5">
                <ShieldCheck size={14} weight="fill" />
                All transfer & registration fees included
              </div>
            </div>

            {/* 48-Hour Hold CTA */}
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-400/20 text-xs text-[#b6bdc4] space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Clock size={16} weight="fill" className="text-sky-300" />
                  <span>48-Hour Exclusive Hold</span>
                </div>
                <p className="text-[11px] text-[#a2aab2]">
                  Place a 2% deposit (<span className="text-white font-bold">{formatPeso(depositAmount)}</span>) to lock this car while your financing or papers clear.
                </p>
              </div>

              {isAvailable ? (
                <Link to={`/reserve?carId=${car.id}`} className="block">
                  <Button
                    size="lg"
                    variant="primary"
                    className="w-full"
                    icon={<BookmarkSimple size={18} weight="bold" />}
                  >
                    Hold This Car ({formatPeso(depositAmount)})
                  </Button>
                </Link>
              ) : (
                <Button size="lg" variant="subtle" disabled className="w-full">
                  Currently Under Hold
                </Button>
              )}

              <Link to={`/test-drive?carId=${car.id}`} className="block">
                <Button
                  size="md"
                  variant="glass"
                  className="w-full"
                  icon={<SteeringWheel size={16} />}
                >
                  Schedule Test Drive
                </Button>
              </Link>
            </div>

            {/* Financing Estimate Preview */}
            <div className="pt-4 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#a8afb7] flex items-center gap-1.5">
                  <Calculator size={14} /> Est. Monthly (36 mo)
                </span>
                <span className="font-bold text-white">{formatPeso(estimatedMonthly)}/mo</span>
              </div>
              <p className="text-[11px] text-[#7b828a]">
                Based on 20% down payment with 8% p.a. bank financing.
              </p>
              <Link to={`/loan-calculator?price=${car.price}`} className="text-xs text-sky-300 hover:text-white font-medium inline-block">
                Customize in Financing Calculator →
              </Link>
            </div>
          </GlassCard>
        </aside>
      </div>

      {/* ── INQUIRY MODAL ────────────────────────────────────────────── */}
      <Modal
        isOpen={inquiryModalOpen}
        onClose={() => {
          setInquiryModalOpen(false);
          setInquirySent(false);
        }}
        title={`Inquire About ${car.brand} ${car.model}`}
      >
        {inquirySent ? (
          <div className="text-center py-6 space-y-4">
            <CheckCircle size={48} weight="fill" className="text-emerald-400 mx-auto" />
            <h4 className="text-lg font-bold text-white">Inquiry Dispatched</h4>
            <p className="text-xs text-[#a2aab2]">
              Our sales representative at CJM Auto Garage will reach out to you within 2 business hours.
            </p>
            <Button variant="primary" onClick={() => setInquiryModalOpen(false)}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleInquirySubmit} className="space-y-4">
            <Input
              label="Your Full Name"
              required
              value={inquiryForm.name}
              onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
              placeholder="e.g. Juan dela Cruz"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Email Address"
                type="email"
                required
                value={inquiryForm.email}
                onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })}
                placeholder="juan@gmail.com"
              />
              <Input
                label="Phone Number"
                required
                value={inquiryForm.phone}
                onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                placeholder="0917 123 4567"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
                Message / Question
              </label>
              <textarea
                rows={3}
                required
                value={inquiryForm.message}
                onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-[#7b828a] focus:outline-none focus:border-white/40"
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={inquiryLoading}
            >
              Send Inquiry
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
};
