import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { User, Lock, SignIn as SignInIcon, ShieldCheck } from '@phosphor-icons/react';

export const SignInPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const from = (location.state as any)?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const user = await login({ email, password });
      if (user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: 'buyer' | 'admin') => {
    if (role === 'buyer') {
      setEmail('buyer@kabuyo.ph');
      setPassword('Buyer123!');
    } else {
      setEmail('admin@kabuyo.ph');
      setPassword('Admin123!');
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
          <h1 className="text-2xl font-bold font-heading text-white">Sign In to Your Account</h1>
          <p className="text-xs text-[#a2aab2]">
            Access your 48-hour holds, test drive bookings, and vehicle inquiries.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            required
            autoComplete="email"
            placeholder="buyer@kabuyo.ph"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<User size={16} />}
          />

          <Input
            label="Password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock size={16} />}
          />

          <Button
            type="submit"
            variant="primary"
            className="w-full mt-2"
            size="lg"
            isLoading={loading}
            icon={<SignInIcon size={18} weight="bold" />}
          >
            Sign In
          </Button>
        </form>

        {/* Demo Credentials Quick-Fill helper */}
        <div className="pt-4 border-t border-white/10 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7b828a] text-center">
            Demo Credentials
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="subtle"
              size="sm"
              onClick={() => fillDemo('buyer')}
            >
              Buyer Demo
            </Button>
            <Button
              type="button"
              variant="subtle"
              size="sm"
              onClick={() => fillDemo('admin')}
            >
              Admin Demo
            </Button>
          </div>
        </div>

        <div className="text-center pt-2 text-xs text-[#a8afb7]">
          Don't have an account yet?{' '}
          <Link to="/signup" className="text-white font-semibold hover:underline">
            Register as Buyer
          </Link>
        </div>
      </GlassCard>
    </div>
  );
};

