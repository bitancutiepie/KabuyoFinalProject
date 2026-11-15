import React, { useState } from 'react';
import { api } from '../services/api';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import {
  MapPin,
  Phone,
  Envelope,
  Clock,
  PaperPlaneTilt,
  CheckCircle,
  Building,
} from '@phosphor-icons/react';

export const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });

  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await api.inquiries.create({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        subject: formData.subject,
        message: formData.message,
        type: 'general',
      });
      setSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to dispatch inquiry');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="mb-8">
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1 flex items-center gap-2">
          <Building size={16} /> Showroom & Headquarters
        </div>
        <h1 className="text-3xl sm:text-4xl font-black font-heading text-white">
          Contact KaBuyo CJM Garage
        </h1>
        <p className="text-xs sm:text-sm text-[#a2aab2] mt-1">
          Visit our flagship Batangas showroom, inspect certified vehicles in person, or send our concierge a message.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Contact Details & Map */}
        <div className="lg:col-span-6 space-y-6">
          <GlassCard className="p-6 space-y-4">
            <h3 className="text-base font-bold font-heading text-white pb-3 border-b border-white/10">
              Showroom Location
            </h3>

            {/* Google Maps Embed compliant with AGENTS.md rules */}
            <div className="w-full aspect-video rounded-xl overflow-hidden border border-white/15 bg-black/60 relative">
              <iframe
                title="CJM Auto Garage Showroom Location"
                src="https://maps.google.com/maps?q=Calayaan,+Sta.+Teresita,+Batangas&t=&z=14&ie=UTF8&iwloc=&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                allowFullScreen
              />
            </div>

            <div className="pt-2 space-y-3 text-xs text-[#b6bdc4]">
              <div className="flex items-start gap-2.5">
                <MapPin size={18} className="text-sky-300 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block">CJM Auto Garage Flagship</strong>
                  <span>Calayaan, Sta. Teresita, Batangas, Philippines</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone size={18} className="text-sky-300 shrink-0" />
                <span>+63 917 123 4567 / +63 (043) 740 1234</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Envelope size={18} className="text-sky-300 shrink-0" />
                <span>concierge@kabuyo.ph / inquiries@kabuyo.ph</span>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock size={18} className="text-sky-300 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block">Operating Hours</strong>
                  <span>Monday to Saturday: 8:00 AM – 6:00 PM</span> <br />
                  <span>Sunday: 9:00 AM – 4:00 PM (By Appointment)</span>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Right Contact Form */}
        <div className="lg:col-span-6">
          <GlassCard variant="elevated" className="p-6 sm:p-8 space-y-6">
            <h3 className="text-base font-bold font-heading text-white pb-3 border-b border-white/10">
              Send an Inquiry
            </h3>

            {sent ? (
              <div className="text-center py-10 space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                  <CheckCircle size={32} weight="fill" />
                </div>
                <h4 className="text-xl font-bold font-heading text-white">Message Dispatched</h4>
                <p className="text-xs text-[#a2aab2] max-w-sm mx-auto">
                  Thank you for contacting KaBuyo. Our sales manager at CJM Auto Garage will reach out to you within 2 business hours.
                </p>
                <Button
                  variant="primary"
                  onClick={() => {
                    setSent(false);
                    setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
                  }}
                >
                  Send Another Message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200">
                    {error}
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
                    placeholder="0917 123 4567"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <Input
                  label="Subject"
                  placeholder="e.g. Financing inquiry, consignment consultation"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                />

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
                    Message / Inquiry Details
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe how we can assist you..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-[#7b828a] focus:outline-none focus:border-white/40"
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full mt-2"
                  isLoading={loading}
                  icon={<PaperPlaneTilt size={18} weight="bold" />}
                >
                  Dispatch Inquiry
                </Button>
              </form>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

