import React from 'react';
import { Link } from 'react-router-dom';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { House, MagnifyingGlass } from '@phosphor-icons/react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center">
      <GlassCard variant="elevated" className="p-10 space-y-6">
        <div className="font-display font-black text-7xl text-white tracking-tight">404</div>
        <h1 className="text-2xl font-bold font-heading text-white">Route Not Found</h1>
        <p className="text-xs sm:text-sm text-[#a2aab2] leading-relaxed">
          The page or vehicle you are searching for does not exist or has been relocated in the showroom.
        </p>

        <div className="flex items-center justify-center gap-3 pt-2">
          <Link to="/">
            <Button variant="primary" icon={<House size={16} weight="bold" />}>
              Return Home
            </Button>
          </Link>
          <Link to="/cars">
            <Button variant="glass" icon={<MagnifyingGlass size={16} />}>
              Browse Inventory
            </Button>
          </Link>
        </div>
      </GlassCard>
    </div>
  );
};

