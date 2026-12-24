import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  EXPENSE_TYPES,
  PAYMENT_METHODS,
  BUDGET_CATEGORIES,
  formatCompactMoney,
  formatMoney,
} from '../constants/finance';
import { SPRING_SNAPPY } from '../constants/motion';
import { InteractiveCard } from './MotionPrimitives';

export function ChartsSection({ transactions, budgets, wallets, currency, activeMonth, isDark }) {
  const [hoveredType, setHoveredType] = useState(null);
  const [hoveredBucket, setHoveredBucket] = useState(null);

  const monthTransactions = useMemo(() => {
    if (!activeMonth || activeMonth === 'All') return transactions;
    return transactions.filter((t) => String(t.date || '').startsWith(activeMonth));
  }, [transactions, activeMonth]);

  // 1. Expense Type breakdown (Daily Needs, Hangout, Transport, Transfer)
  const expenseTypeData = useMemo(() => {
    const map = {};
    EXPENSE_TYPES.forEach((t) => {
      map[t.id] = 0;
    });
    monthTransactions.forEach((tx) => {
      if (tx.kind === 'expense' && map[tx.expenseType] !== undefined) {
        map[tx.expenseType] += Number(tx.amount) || 0;
      }
    });
    const total = Object.values(map).reduce((a, b) => a + b, 0);
    return EXPENSE_TYPES.map((t) => ({
      ...t,
      activeColor: isDark ? t.darkColor : t.color,
      value: map[t.id],
      pct: total > 0 ? (map[t.id] / total) * 100 : 0,
    }));
  }, [monthTransactions, isDark]);

  const totalExpenseTypes = expenseTypeData.reduce((s, d) => s + d.value, 0);

  // Donut geometry
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const donutSlices = useMemo(() => {
    return expenseTypeData.reduce(
      (acc, item) => {
        const length = totalExpenseTypes > 0 ? (item.value / totalExpenseTypes) * circumference : 0;
        acc.slices.push({
          ...item,
          strokeLength: length,
          strokeOffset: -acc.offset,
        });
        acc.offset += length;
        return acc;
      },
      { slices: [], offset: 0 }
    ).slices;
  }, [expenseTypeData, totalExpenseTypes, circumference]);

  const activeTypeObj = hoveredType
    ? expenseTypeData.find((d) => d.id === hoveredType)
    : null;

  // 2. Period Spending & Income Bars
  const periodBars = useMemo(() => {
    const ranges = [
      { label: 'D 1–5', min: 1, max: 5 },
      { label: 'D 6–10', min: 6, max: 10 },
      { label: 'D 11–15', min: 11, max: 15 },
      { label: 'D 16–20', min: 16, max: 20 },
      { label: 'D 21–25', min: 21, max: 25 },
      { label: 'D 26–31', min: 26, max: 31 },
    ];
    return ranges.map((r) => {
      let outflow = 0;
      let inflow = 0;
      monthTransactions.forEach((tx) => {
        const day = parseInt(String(tx.date || '').slice(8, 10), 10);
        if (day >= r.min && day <= r.max) {
          const amt = Number(tx.amount) || 0;
          if (tx.kind === 'income') inflow += amt;
          else if (tx.kind !== 'internal_transfer') outflow += amt;
        }
      });
      return { ...r, outflow, inflow };
    });
  }, [monthTransactions]);

  const maxPeriodVal = Math.max(
    1,
    ...periodBars.map((b) => Math.max(b.outflow, b.inflow))
  );

  // 3. Payment Method outflow distribution
  const paymentChartData = useMemo(() => {
    const totals = {};
    PAYMENT_METHODS.forEach((pm) => {
      totals[pm.id] = 0;
    });
    monthTransactions.forEach((tx) => {
      if (tx.kind !== 'income' && tx.kind !== 'internal_transfer' && totals[tx.paymentMethod] !== undefined) {
        totals[tx.paymentMethod] += Number(tx.amount) || 0;
      }
    });
    const maxSpend = Math.max(1, ...Object.values(totals));
    const sumSpend = Object.values(totals).reduce((a, b) => a + b, 0);
    return PAYMENT_METHODS.map((pm) => {
      const wallet = wallets.find((w) => w.id === pm.id);
      return {
        ...pm,
        activeAccent: isDark ? pm.darkAccent : pm.accent,
        spent: totals[pm.id],
        balance: wallet ? wallet.balance : 0,
        barPct: Math.round((totals[pm.id] / maxSpend) * 100),
        sharePct: sumSpend > 0 ? Math.round((totals[pm.id] / sumSpend) * 100) : 0,
      };
    });
  }, [monthTransactions, wallets, isDark]);

  // 4. Budget Comparison (Saving, Investment, Book, Entertainment)
  const budgetComparison = useMemo(() => {
    return BUDGET_CATEGORIES.map((meta) => {
      const b = budgets.find((item) => item.category === meta.id) || { allocated: 0, spent: 0 };
      const allocated = Number(b.allocated) || 0;
      const spent = Number(b.spent) || 0;
      return {
        ...meta,
        allocated,
        spent,
        pct: allocated > 0 ? Math.round((spent / allocated) * 100) : 0,
      };
    });
  }, [budgets]);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 tracking-tight uppercase">
          Charts & Analytics
        </h2>
        <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">
          Interactive visual breakdown of expense types, cashflow cadence, payment channels, and budgets.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Chart 1: Expense Type Donut */}
        <InteractiveCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
                Expense Type Distribution
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-neutral-400">
                Daily Needs, Hangout, Transport & Transfer
              </p>
            </div>
            <span className="text-[11px] font-mono-num text-gray-500 dark:text-neutral-400 bg-gray-100 dark:bg-neutral-900 px-2.5 py-1 rounded-full">
              Hover slice
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke={isDark ? '#1A1A1A' : '#F3F4F6'}
                  strokeWidth="18"
                />
                {donutSlices.map((slice) => {
                  const isActive = hoveredType === slice.id;
                  return (
                    <motion.circle
                      key={slice.id}
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke={slice.activeColor}
                      strokeLinecap="butt"
                      strokeDasharray={`${slice.strokeLength} ${circumference}`}
                      initial={{ strokeDashoffset: circumference, strokeWidth: 18 }}
                      animate={{
                        strokeDashoffset: slice.strokeOffset,
                        strokeWidth: isActive ? 23 : 18,
                        opacity: hoveredType && !isActive ? 0.35 : 1,
                      }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      onMouseEnter={() => setHoveredType(slice.id)}
                      onMouseLeave={() => setHoveredType(null)}
                      className="cursor-pointer"
                    />
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTypeObj ? activeTypeObj.id : 'total'}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                  >
                    <div className="text-[10px] font-medium uppercase tracking-wider text-gray-400 dark:text-neutral-500">
                      {activeTypeObj ? activeTypeObj.label : 'Total Core'}
                    </div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-neutral-100 font-mono-num mt-0.5">
                      {formatCompactMoney(
                        activeTypeObj ? activeTypeObj.value : totalExpenseTypes,
                        currency
                      )}
                    </div>
                    {activeTypeObj && (
                      <div className="text-[10px] font-mono-num text-gray-500 dark:text-neutral-400">
                        {activeTypeObj.pct.toFixed(1)}%
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {expenseTypeData.map((item) => {
                const isActive = hoveredType === item.id;
                return (
                  <motion.div
                    key={item.id}
                    onMouseEnter={() => setHoveredType(item.id)}
                    onMouseLeave={() => setHoveredType(null)}
                    whileHover={{ x: 3 }}
                    transition={SPRING_SNAPPY}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-gray-50 dark:bg-[#141414] border-gray-300 dark:border-neutral-700'
                        : 'border-transparent hover:bg-gray-50 dark:hover:bg-[#121212]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.activeColor }}
                      />
                      <span className="text-xs font-medium text-gray-800 dark:text-neutral-200">
                        {item.label}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-semibold font-mono-num text-gray-900 dark:text-neutral-100">
                        {formatMoney(item.value, currency)}
                      </span>
                      <span className="text-[11px] font-mono-num text-gray-400 dark:text-neutral-500 ml-2">
                        {item.pct.toFixed(0)}%
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </InteractiveCard>

        {/* Chart 2: Period Cashflow Bars */}
        <InteractiveCard className="p-6" delay={0.05}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
                Cashflow Cadence
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-neutral-400">
                Inflow vs outflow across 5-day intervals
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-gray-600 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Inflow
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-gray-900 dark:bg-neutral-100" />
                Outflow
              </span>
            </div>
          </div>

          <div className="h-48 flex items-end justify-between gap-2 sm:gap-4 pt-6 relative">
            {periodBars.map((bucket, idx) => {
              const inflowH = Math.max(4, Math.round((bucket.inflow / maxPeriodVal) * 140));
              const outflowH = Math.max(4, Math.round((bucket.outflow / maxPeriodVal) * 140));
              const isHovered = hoveredBucket === bucket.label;

              return (
                <div
                  key={bucket.label}
                  onMouseEnter={() => setHoveredBucket(bucket.label)}
                  onMouseLeave={() => setHoveredBucket(null)}
                  className="flex-1 flex flex-col items-center gap-2 relative cursor-pointer group"
                >
                  <AnimatePresence>
                    {isHovered && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute -top-11 z-10 bg-gray-900 dark:bg-white text-white dark:text-black px-2.5 py-1.5 rounded-lg text-[10px] font-mono-num whitespace-nowrap shadow-lg pointer-events-none"
                      >
                        <div>In: {formatCompactMoney(bucket.inflow, currency)}</div>
                        <div>Out: {formatCompactMoney(bucket.outflow, currency)}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="w-full flex items-end justify-center gap-1.5 h-[145px]">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: bucket.inflow > 0 ? inflowH : 3 }}
                      transition={{ duration: 0.5, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      className={`w-3 sm:w-4 rounded-t-md transition-opacity ${
                        bucket.inflow > 0
                          ? 'bg-emerald-500'
                          : 'bg-gray-100 dark:bg-neutral-900'
                      } ${hoveredBucket && !isHovered ? 'opacity-45' : 'opacity-100'}`}
                    />
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: bucket.outflow > 0 ? outflowH : 3 }}
                      transition={{ duration: 0.5, delay: idx * 0.05 + 0.05, ease: [0.22, 1, 0.36, 1] }}
                      className={`w-3 sm:w-4 rounded-t-md transition-opacity ${
                        bucket.outflow > 0
                          ? 'bg-gray-900 dark:bg-neutral-100'
                          : 'bg-gray-100 dark:bg-neutral-900'
                      } ${hoveredBucket && !isHovered ? 'opacity-45' : 'opacity-100'}`}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-gray-500 dark:text-neutral-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </InteractiveCard>

        {/* Chart 3: Payment Method Spend Breakdown */}
        <InteractiveCard className="p-6" delay={0.08}>
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
              Spending by Payment Method
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-neutral-400">
              Outflow share across Cash, E-Wallet, and Bank Account
            </p>
          </div>
          <div className="space-y-4">
            {paymentChartData.map((pm, idx) => (
              <div key={pm.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pm.activeAccent }} />
                    <span className="font-medium text-gray-800 dark:text-neutral-200">{pm.label}</span>
                  </div>
                  <div className="font-mono-num text-gray-900 dark:text-neutral-100 font-semibold">
                    {formatMoney(pm.spent, currency)}{' '}
                    <span className="text-gray-400 dark:text-neutral-500 font-normal">
                      ({pm.sharePct}%)
                    </span>
                  </div>
                </div>
                <div className="h-2.5 bg-gray-100 dark:bg-neutral-900 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pm.barPct}%` }}
                    transition={{ duration: 0.6, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                    style={{ backgroundColor: pm.activeAccent }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </InteractiveCard>

        {/* Chart 4: Monthly Budgeting Utilization */}
        <InteractiveCard className="p-6" delay={0.1}>
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
              Budgeting Utilization
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-neutral-400">
              Saving, Investment, Book & Entertainment progress
            </p>
          </div>
          <div className="space-y-4">
            {budgetComparison.map((b, idx) => (
              <div key={b.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-gray-800 dark:text-neutral-200">{b.label}</span>
                  <span className="font-mono-num text-gray-600 dark:text-neutral-400">
                    <strong className="text-gray-900 dark:text-neutral-100">
                      {formatCompactMoney(b.spent, currency)}
                    </strong>{' '}
                    / {formatCompactMoney(b.allocated, currency)} ({b.pct}%)
                  </span>
                </div>
                <div className="h-2.5 bg-gray-100 dark:bg-neutral-900 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, b.pct)}%` }}
                    transition={{ duration: 0.65, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                    style={{ backgroundColor: b.color }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </InteractiveCard>
      </div>
    </section>
  );
}
