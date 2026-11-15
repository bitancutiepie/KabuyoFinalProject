import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { User, Lock, Phone, UserPlus, ShieldCheck } from '@phosphor-icons/react';

export const SignUpPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);

    try {
      await register({
        full_name: fullName,
        email,
        password,
        phone: phone || undefined,
      });
      navigate('/cars');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16 sm:py-24">
      <GlassCard variant="elevated" className="p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 mb-2">
            <img src="/assets/logo.png" alt="KaBuyo" className="w-8 h-8 object-contain" />
            <span className="text-2xl font-black font-display text-white">KaBuyo</span>
          </Link>
          <h1 className="text-2xl font-bold font-heading text-white">Create Buyer Account</h1>
          <p className="text-xs text-[#a2aab2]">
            Join KaBuyo to lock verified vehicles, save comparisons, and book VIP test drives.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            type="text"
            required
            placeholder="Juan dela Cruz"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            leftIcon={<User size={16} />}
          />

          <Input
            label="Email Address"
            type="email"
            required
            placeholder="juan@example.ph"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<User size={16} />}
          />

          <Input
            label="Phone Number"
            type="tel"
            placeholder="0917 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            leftIcon={<Phone size={16} />}
          />

          <Input
            label="Password"
            type="password"
            required
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock size={16} />}
          />

          <Input
            label="Confirm Password"
            type="password"
            required
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            leftIcon={<Lock size={16} />}
          />

          <Button
            type="submit"
            variant="primary"
            className="w-full mt-2"
            size="lg"
            isLoading={loading}
            icon={<UserPlus size={18} weight="bold" />}
          >
            Create Account
          </Button>
        </form>

        <div className="text-center pt-2 text-xs text-[#a8afb7]">
          Already have an account?{' '}
          <Link to="/signin" className="text-white font-semibold hover:underline">
            Sign In
          </Link>
        </div>
      </GlassCard>
    </div>
  );
};

