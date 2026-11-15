import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { formatPeso } from '../services/api';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Calculator, CurrencyCircleDollar, Percent, Clock, Car } from '@phosphor-icons/react';

export const LoanCalculatorPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialPrice = Number(searchParams.get('price')) || 650000;

  const [price, setPrice] = useState<number>(initialPrice);
  const [downPaymentPercent, setDownPaymentPercent] = useState<number>(20);
  const [termMonths, setTermMonths] = useState<number>(36);
  const [annualInterestRate, setAnnualInterestRate] = useState<number>(8.0);

  const downPaymentAmount = Math.round(price * (downPaymentPercent / 100));
  const loanPrincipal = price - downPaymentAmount;

  // Simple bank auto loan amortization formula:
  // Total Interest = Principal * (annualRate/100) * (termMonths/12)
  // Total Loan Amount = Principal + Total Interest
  // Monthly Payment = Total Loan Amount / termMonths
  const totalInterest = Math.round(loanPrincipal * (annualInterestRate / 100) * (termMonths / 12));
  const totalLoanPayable = loanPrincipal + totalInterest;
  const monthlyAmortization = Math.round(totalLoanPayable / termMonths);
  const totalCost = downPaymentAmount + totalLoanPayable;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="mb-8">
        <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1 flex items-center gap-2">
          <Calculator size={16} /> Auto Financing Estimator
        </div>
        <h1 className="text-3xl sm:text-4xl font-black font-heading text-white">
          Vehicle Loan & Amortization Calculator
        </h1>
        <p className="text-xs sm:text-sm text-[#a2aab2] mt-1">
          Estimate your monthly amortization, down payment requirements, and total financing costs with our partner banks.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Inputs */}
        <div className="md:col-span-7 space-y-6">
          <GlassCard className="p-6 sm:p-8 space-y-6">
            <h3 className="text-base font-bold font-heading text-white pb-3 border-b border-white/10">
              Financing Parameters
            </h3>

            {/* Vehicle Price */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label className="font-semibold uppercase tracking-wider text-[#b6bdc4]">
                  Vehicle Price (₱)
                </label>
                <span className="font-bold text-white text-base">{formatPeso(price)}</span>
              </div>
              <input
                type="range"
                min="200000"
                max="3000000"
                step="25000"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full accent-sky-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#7b828a]">
                <span>₱200,000</span>
                <span>₱1,500,000</span>
                <span>₱3,000,000</span>
              </div>
            </div>

            {/* Down Payment Percentage */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label className="font-semibold uppercase tracking-wider text-[#b6bdc4]">
                  Down Payment
                </label>
                <span className="font-bold text-white text-sm">
                  {downPaymentPercent}% ({formatPeso(downPaymentAmount)})
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[20, 30, 40, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDownPaymentPercent(pct)}
                    className={`p-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      downPaymentPercent === pct
                        ? 'bg-white text-black border-white'
                        : 'bg-white/[0.04] border-white/10 text-[#b6bdc4] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Term in Months */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label className="font-semibold uppercase tracking-wider text-[#b6bdc4]">
                  Loan Term (Months)
                </label>
                <span className="font-bold text-white text-sm">{termMonths} Months ({termMonths / 12} Years)</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[12, 24, 36, 48, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTermMonths(m)}
                    className={`p-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      termMonths === m
                        ? 'bg-white text-black border-white'
                        : 'bg-white/[0.04] border-white/10 text-[#b6bdc4] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {m} mo
                  </button>
                ))}
              </div>
            </div>

            {/* Interest Rate */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label className="font-semibold uppercase tracking-wider text-[#b6bdc4]">
                  Annual Interest Rate (%)
                </label>
                <span className="font-bold text-white text-sm">{annualInterestRate.toFixed(1)}% p.a.</span>
              </div>
              <input
                type="range"
                min="5"
                max="15"
                step="0.5"
                value={annualInterestRate}
                onChange={(e) => setAnnualInterestRate(Number(e.target.value))}
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>
          </GlassCard>
        </div>

        {/* Right Breakdown Card */}
        <aside className="md:col-span-5 space-y-4">
          <GlassCard variant="elevated" className="p-6 sm:p-8 space-y-6">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#a8afb7] block">
              Estimated Monthly Payment
            </span>

            <div className="text-4xl font-black font-heading text-white">
              {formatPeso(monthlyAmortization)}
              <span className="text-sm font-normal text-[#a2aab2]"> / month</span>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/10 text-xs">
              <div className="flex justify-between text-[#a8afb7]">
                <span>Vehicle Cash Price:</span>
                <span className="text-white font-medium">{formatPeso(price)}</span>
              </div>
              <div className="flex justify-between text-[#a8afb7]">
                <span>Down Payment ({downPaymentPercent}%):</span>
                <span className="text-white font-medium">{formatPeso(downPaymentAmount)}</span>
              </div>
              <div className="flex justify-between text-[#a8afb7]">
                <span>Principal Loan Amount:</span>
                <span className="text-white font-medium">{formatPeso(loanPrincipal)}</span>
              </div>
              <div className="flex justify-between text-[#a8afb7]">
                <span>Total Interest ({annualInterestRate}% p.a.):</span>
                <span className="text-white font-medium">{formatPeso(totalInterest)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-white/5 font-bold text-white text-sm">
                <span>Total Amortization & Down:</span>
                <span>{formatPeso(totalCost)}</span>
              </div>
            </div>

            <div className="pt-2">
              <Link to={`/cars?maxPrice=${price}`} className="block">
                <Button variant="primary" size="lg" className="w-full" icon={<Car size={18} weight="bold" />}>
                  Find Cars Around {formatPeso(price)}
                </Button>
              </Link>
            </div>
          </GlassCard>
        </aside>
      </div>
    </div>
  );
};

