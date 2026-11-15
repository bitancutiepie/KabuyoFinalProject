import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, formatPeso } from '../services/api';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import {
  HandCoins,
  Car,
  Camera,
  User,
  CheckCircle,
  CurrencyCircleDollar,
  UploadSimple,
  Trash,
  Printer,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
} from '@phosphor-icons/react';

export const SellPage: React.FC = () => {
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    brand: 'Toyota',
    model: '',
    year: '2021',
    mileage: '',
    transmission: 'Automatic',
    fuel: 'Gasoline',
    condition: 'Good',
    accident: 'No',
    owners: '1',
    records: 'Yes',
    issues: '',
    price: '',
    sellerName: user?.full_name || '',
    sellerContact: user?.phone || '',
    sellerEmail: user?.email || '',
    consent: false,
  });

  const [photos, setPhotos] = useState<{ file: File; preview: string; shotType: string }[]>([]);

  // Commission computation: 6.5% standard commission
  const askingPriceNum = Number(formData.price.replace(/,/g, '')) || 0;
  const commissionRate = 0.065;
  const commissionAmount = Math.round(askingPriceNum * commissionRate);
  const netPayout = askingPriceNum - commissionAmount;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newFiles = Array.from(e.target.files);
    const added = newFiles.map((file, idx) => ({
      file,
      preview: URL.createObjectURL(file),
      shotType: idx === 0 ? 'front' : idx === 1 ? 'rear' : idx === 2 ? 'interior' : 'side',
    }));
    setPhotos([...photos, ...added]);
  };

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.consent) {
      setError('Please agree to the consignment terms to proceed.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const data = new FormData();
      data.append('brand', formData.brand);
      data.append('model', formData.model);
      data.append('year', formData.year);
      data.append('mileage', formData.mileage);
      data.append('transmission', formData.transmission);
      data.append('fuel', formData.fuel);
      data.append('condition', formData.condition);
      data.append('accident', formData.accident);
      data.append('owners', formData.owners);
      data.append('records', formData.records);
      data.append('issues', formData.issues);
      data.append('price', String(askingPriceNum));
      data.append('sellerName', formData.sellerName);
      data.append('sellerContact', formData.sellerContact);
      data.append('sellerEmail', formData.sellerEmail);
      data.append('consent', '1');

      photos.forEach((p) => {
        data.append('photos', p.file);
      });

      const res = await api.sell.submit(data);
      setSubmittedRef(res.refNo || res.submission.ref_no);
    } catch (err: any) {
      setError(err.message || 'Failed to submit consignment request');
    } finally {
      setLoading(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <GlassCard variant="elevated" className="p-8 sm:p-12 space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
            <CheckCircle size={40} weight="fill" />
          </div>

          <h2 className="text-3xl font-extrabold font-heading text-white">
            Consignment Dossier Submitted
          </h2>
          <p className="text-xs sm:text-sm text-[#b6bdc4] leading-relaxed">
            Your vehicle has been registered under reference:
          </p>

          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 font-mono text-xl font-bold text-white tracking-widest">
            {submittedRef}
          </div>

          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-xs text-[#a2aab2] space-y-1">
            <div>Target Asking Price: <strong className="text-white">{formatPeso(askingPriceNum)}</strong></div>
            <div>Estimated Net Payout (93.5%): <strong className="text-emerald-300">{formatPeso(netPayout)}</strong></div>
            <div className="pt-1 text-[11px] text-[#7b828a]">KaBuyo Commission: {formatPeso(commissionAmount)} (6.5%)</div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button variant="subtle" icon={<Printer size={16} />} onClick={() => window.print()}>
              Print Submission Copy
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setSubmittedRef(null);
                setStep(1);
                setPhotos([]);
              }}
            >
              Submit Another Car
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Page Header */}
      <div className="mb-8">
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1 flex items-center gap-2">
          <HandCoins size={16} /> Certified Consignment Channel
        </div>
        <h1 className="text-3xl sm:text-4xl font-black font-heading text-white">
          Consign Your Vehicle with KaBuyo
        </h1>
        <p className="text-xs sm:text-sm text-[#a2aab2] mt-1">
          Enjoy maximum net payout with our industry-low 6.5% commission, professional staging, and multi-point diagnostics.
        </p>
      </div>

      {/* Step Indicator Tabs */}
      <div className="grid grid-cols-4 gap-2 mb-8 text-xs font-semibold">
        {[
          { num: 1, label: 'Vehicle', icon: <Car size={16} /> },
          { num: 2, label: 'Pricing', icon: <CurrencyCircleDollar size={16} /> },
          { num: 3, label: 'Photos', icon: <Camera size={16} /> },
          { num: 4, label: 'Contact', icon: <User size={16} /> },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`p-3 rounded-xl border flex items-center justify-center gap-2 transition-all cursor-pointer ${
              step === s.num
                ? 'bg-white text-black border-white shadow-md'
                : step > s.num
                ? 'bg-white/10 text-white border-white/20'
                : 'bg-white/[0.02] text-[#7b828a] border-white/5'
            }`}
          >
            {s.icon}
            <span className="hidden sm:inline">{s.label}</span>
          </button>
        ))}
      </div>

      <GlassCard variant="elevated" className="p-6 sm:p-10 space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* STEP 1: VEHICLE BASICS */}
          {step === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <h3 className="text-base font-bold font-heading text-white pb-2 border-b border-white/10">
                Step 1: Vehicle Specifications
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
                    Brand / Make
                  </label>
                  <select
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="Toyota" className="bg-[#14171c]">Toyota</option>
                    <option value="Mitsubishi" className="bg-[#14171c]">Mitsubishi</option>
                    <option value="Isuzu" className="bg-[#14171c]">Isuzu</option>
                    <option value="Honda" className="bg-[#14171c]">Honda</option>
                    <option value="Nissan" className="bg-[#14171c]">Nissan</option>
                    <option value="Ford" className="bg-[#14171c]">Ford</option>
                    <option value="Other" className="bg-[#14171c]">Other</option>
                  </select>
                </div>

                <Input
                  label="Model"
                  required
                  placeholder="e.g. Innova 2.5 E, Fortuner, Vios"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Model Year"
                  type="number"
                  required
                  min="1990"
                  max="2026"
                  placeholder="2021"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                />

                <Input
                  label="Mileage (km)"
                  required
                  placeholder="e.g. 45000"
                  value={formData.mileage}
                  onChange={(e) => setFormData({ ...formData, mileage: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
                    Transmission
                  </label>
                  <select
                    value={formData.transmission}
                    onChange={(e) => setFormData({ ...formData, transmission: e.target.value })}
                    className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="Automatic" className="bg-[#14171c]">Automatic</option>
                    <option value="Manual" className="bg-[#14171c]">Manual</option>
                    <option value="CVT" className="bg-[#14171c]">CVT</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
                    Fuel Type
                  </label>
                  <select
                    value={formData.fuel}
                    onChange={(e) => setFormData({ ...formData, fuel: e.target.value })}
                    className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="Gasoline" className="bg-[#14171c]">Gasoline</option>
                    <option value="Diesel" className="bg-[#14171c]">Diesel</option>
                    <option value="Hybrid" className="bg-[#14171c]">Hybrid</option>
                    <option value="Electric" className="bg-[#14171c]">Electric</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => setStep(2)}
                  icon={<ArrowRight size={16} />}
                >
                  Continue to Pricing
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: PRICING & COMMISSION */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <h3 className="text-base font-bold font-heading text-white pb-2 border-b border-white/10">
                Step 2: Desired Selling Price & Net Payout
              </h3>

              <Input
                label="Target Asking Price (₱)"
                required
                placeholder="e.g. 750000"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                helperText="Enter the gross selling price you wish to list the car for."
              />

              {/* Commission Calculator Matrix */}
              <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  Real-Time Commission Breakdown (6.5%)
                </h4>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-[#b6bdc4]">
                    <span>Target Selling Price:</span>
                    <span className="font-bold text-white">{formatPeso(askingPriceNum)}</span>
                  </div>
                  <div className="flex justify-between text-[#7b828a]">
                    <span>KaBuyo Commission (6.5%):</span>
                    <span>- {formatPeso(commissionAmount)}</span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-white/10 text-base font-bold text-white">
                    <span className="text-emerald-300">Net Seller Payout (93.5%):</span>
                    <span className="text-emerald-300 font-display">{formatPeso(netPayout)}</span>
                  </div>
                </div>

                <p className="text-[11px] text-[#7b828a] leading-relaxed">
                  * Includes 160-point inspection dossier, professional photo staging, advertising, and buyer escrow paperwork.
                </p>
              </div>

              <div className="flex items-center justify-between pt-4">
                <Button type="button" variant="subtle" onClick={() => setStep(1)} icon={<ArrowLeft size={16} />}>
                  Back
                </Button>
                <Button type="button" variant="primary" onClick={() => setStep(3)} icon={<ArrowRight size={16} />}>
                  Continue to Photos
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: PHOTOS */}
          {step === 3 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <h3 className="text-base font-bold font-heading text-white pb-2 border-b border-white/10">
                Step 3: Vehicle Photos
              </h3>

              <div className="border-2 border-dashed border-white/20 hover:border-white/40 rounded-2xl p-8 text-center transition-colors">
                <UploadSimple size={36} className="text-[#a8afb7] mx-auto mb-3" />
                <h4 className="text-sm font-bold text-white mb-1">Upload Exterior & Interior Photos</h4>
                <p className="text-xs text-[#7b828a] mb-4">
                  Front, rear, sides, cabin, engine bay, and odometer.
                </p>
                <label className="cursor-pointer">
                  <span className="inline-flex items-center px-4 py-2 rounded-xl bg-white text-black font-semibold text-xs hover:bg-[#e4e7ea] transition-all">
                    Choose Files
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {photos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {photos.map((p, idx) => (
                    <div key={idx} className="relative aspect-video rounded-xl overflow-hidden bg-black/40 border border-white/10">
                      <img src={p.preview} alt="Upload preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/70 text-red-300 hover:text-red-100"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-4">
                <Button type="button" variant="subtle" onClick={() => setStep(2)} icon={<ArrowLeft size={16} />}>
                  Back
                </Button>
                <Button type="button" variant="primary" onClick={() => setStep(4)} icon={<ArrowRight size={16} />}>
                  Continue to Seller Info
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4: SELLER INFO & SUBMIT */}
          {step === 4 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <h3 className="text-base font-bold font-heading text-white pb-2 border-b border-white/10">
                Step 4: Seller Contact & Confirmation
              </h3>

              <Input
                label="Full Legal Name"
                required
                placeholder="Juan dela Cruz"
                value={formData.sellerName}
                onChange={(e) => setFormData({ ...formData, sellerName: e.target.value })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Contact Phone Number"
                  type="tel"
                  required
                  placeholder="0917 123 4567"
                  value={formData.sellerContact}
                  onChange={(e) => setFormData({ ...formData, sellerContact: e.target.value })}
                />
                <Input
                  label="Email Address"
                  type="email"
                  required
                  placeholder="juan@gmail.com"
                  value={formData.sellerEmail}
                  onChange={(e) => setFormData({ ...formData, sellerEmail: e.target.value })}
                />
              </div>

              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.consent}
                    onChange={(e) => setFormData({ ...formData, consent: e.target.checked })}
                    className="mt-1 accent-sky-400 w-4 h-4 rounded cursor-pointer"
                  />
                  <span className="text-xs text-[#b6bdc4] leading-relaxed">
                    I confirm that the submitted vehicle information is accurate, the vehicle title is clean of encumbrances or alarms, and I agree to KaBuyo's 6.5% consignment terms.
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-between pt-4">
                <Button type="button" variant="subtle" onClick={() => setStep(3)} icon={<ArrowLeft size={16} />}>
                  Back
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={loading}
                  icon={<HandCoins size={18} weight="bold" />}
                >
                  Submit Vehicle for Consignment
                </Button>
              </div>
            </div>
          )}
        </form>
      </GlassCard>
    </div>
  );
};

