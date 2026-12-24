import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarRange,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  BarChart2,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import {
  EXPENSE_TYPES,
  MONTH_LABELS,
  PAYMENT_METHODS,
  formatCompactMoney,
  formatMoney,
} from '../constants/finance';
import { SPRING_SNAPPY } from '../constants/motion';
import { AnimatedMoney, InteractiveCard } from './MotionPrimitives';

const INITIAL_YEAR = String(new Date().getFullYear());

export function YearlyRecapPanel({ transactions, currency, isDark, onJumpToMonth }) {
  const availableYears = useMemo(() => {
    const years = new Set([INITIAL_YEAR]);
    transactions.forEach((tx) => {
      if (tx.date && tx.date.length >= 4) {
        years.add(tx.date.slice(0, 4));
      }
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const [selectedYear, setSelectedYear] = useState(INITIAL_YEAR);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState(null);

  const yearTransactions = useMemo(() => {
    return transactions.filter((tx) => String(tx.date || '').startsWith(selectedYear));
  }, [transactions, selectedYear]);

  const monthlySeries = useMemo(() => {
    const buckets = MONTH_LABELS.map((label, index) => {
      const monthKey = `${selectedYear}-${String(index + 1).padStart(2, '0')}`;
      return {
        label,
        monthKey,
        income: 0,
        outflow: 0,
        budgeting: 0,
        count: 0,
      };
    });

    yearTransactions.forEach((tx) => {
      const monthIdx = parseInt(String(tx.date || '').slice(5, 7), 10) - 1;
      if (monthIdx < 0 || monthIdx > 11) return;
      const amt = Number(tx.amount) || 0;
      buckets[monthIdx].count += 1;
      if (tx.kind === 'income') {
        buckets[monthIdx].income += amt;
      } else if (tx.kind !== 'internal_transfer') {
        buckets[monthIdx].outflow += amt;
        if (tx.kind === 'budget' || tx.category === 'Budgeting') {
          buckets[monthIdx].budgeting += amt;
        }
      }
    });

    return buckets.map((b) => ({
      ...b,
      net: b.income - b.outflow,
    }));
  }, [yearTransactions, selectedYear]);

  const annualTotals = useMemo(() => {
    let income = 0;
    let outflow = 0;
    let activeMonthsCount = 0;

    monthlySeries.forEach((m) => {
      income += m.income;
      outflow += m.outflow;
      if (m.count > 0) activeMonthsCount += 1;
    });

    const net = income - outflow;
    const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;
    const avgMonthlyOutflow = activeMonthsCount > 0 ? outflow / activeMonthsCount : 0;

    return { income, outflow, net, savingsRate, avgMonthlyOutflow, activeMonthsCount };
  }, [monthlySeries]);

  const maxMonthlyVal = Math.max(
    1,
    ...monthlySeries.map((m) => Math.max(m.income, m.outflow))
  );

  const expenseTypeRecap = useMemo(() => {
    const map = {};
    EXPENSE_TYPES.forEach((t) => {
      map[t.id] = 0;
    });
    yearTransactions.forEach((tx) => {
      if (tx.kind === 'expense' && map[tx.expenseType] !== undefined) {
        map[tx.expenseType] += Number(tx.amount) || 0;
      }
    });
    const total = Object.values(map).reduce((a, b) => a + b, 0);
    return EXPENSE_TYPES.map((t) => ({
      ...t,
      total: map[t.id],
      pct: total > 0 ? Math.round((map[t.id] / total) * 100) : 0,
    }));
  }, [yearTransactions]);

  const paymentMethodRecap = useMemo(() => {
    const inflow = {};
    const outflow = {};
    PAYMENT_METHODS.forEach((pm) => {
      inflow[pm.id] = 0;
      outflow[pm.id] = 0;
    });
    yearTransactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      if (tx.kind === 'income' && inflow[tx.paymentMethod] !== undefined) {
        inflow[tx.paymentMethod] += amt;
      } else if (tx.kind !== 'internal_transfer' && outflow[tx.paymentMethod] !== undefined) {
        outflow[tx.paymentMethod] += amt;
      }
    });
    return PAYMENT_METHODS.map((pm) => ({
      ...pm,
      inflow: inflow[pm.id],
      outflow: outflow[pm.id],
    }));
  }, [yearTransactions]);

  return (
    <section className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 tracking-tight uppercase flex items-center gap-2">
            <CalendarRange className="w-4 h-4" />
            1-Year Financial Recap
          </h2>
          <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">
            Full 12-month cashflow summary, annual spending mix, and month-by-month performance.
          </p>
        </div>

        <div className="relative shrink-0">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="Select recap year"
            className="appearance-none whitespace-nowrap text-xs font-semibold bg-white dark:bg-[#0A0A0A] border border-gray-200 dark:border-neutral-800 rounded-xl pl-3.5 pr-9 py-2 text-gray-800 dark:text-neutral-100 hover:border-gray-300 dark:hover:border-neutral-700 focus:outline-none focus:border-gray-900 dark:focus:border-white cursor-pointer"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Annual KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <InteractiveCard className="p-5">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-neutral-400">
            <span>Annual Income</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 mt-2">
            <AnimatedMoney value={annualTotals.income} currency={currency} />
          </div>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1">
            Total inflows in {selectedYear}
          </p>
        </InteractiveCard>

        <InteractiveCard className="p-5" delay={0.04}>
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-neutral-400">
            <span>Annual Outflow</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-semibold text-gray-900 dark:text-neutral-100 mt-2">
            <AnimatedMoney value={annualTotals.outflow} currency={currency} />
          </div>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1">
            Expenses, bills & allocations
          </p>
        </InteractiveCard>

        <InteractiveCard className="p-5" delay={0.08}>
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-neutral-400">
            <span>Net Annual Balance</span>
            <PiggyBank className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
          </div>
          <div
            className={`text-2xl font-semibold mt-2 ${
              annualTotals.net >= 0
                ? 'text-gray-900 dark:text-neutral-100'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            <AnimatedMoney value={annualTotals.net} currency={currency} />
          </div>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1 font-mono-num">
            Net retention: {annualTotals.savingsRate}%
          </p>
        </InteractiveCard>

        <InteractiveCard className="p-5" delay={0.12}>
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-neutral-400">
            <span>Avg. Monthly Outflow</span>
            <BarChart2 className="w-4 h-4 text-gray-400 dark:text-neutral-500" />
          </div>
          <div className="text-2xl font-semibold text-gray-900 dark:text-neutral-100 mt-2">
            <AnimatedMoney value={annualTotals.avgMonthlyOutflow} currency={currency} />
          </div>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1">
            Across {annualTotals.activeMonthsCount} active {annualTotals.activeMonthsCount === 1 ? 'month' : 'months'}
          </p>
        </InteractiveCard>
      </div>

      {/* 12-Month Bar Chart */}
      <InteractiveCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
              12-Month Cashflow Overview ({selectedYear})
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-neutral-400">
              Hover any month to inspect income, outflow, and net balance
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-gray-600 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-gray-900 dark:bg-neutral-100" />
              Outflow
            </span>
          </div>
        </div>

        <div className="h-56 flex items-end justify-between gap-1.5 sm:gap-3 pt-8 overflow-x-auto pb-1">
          {monthlySeries.map((m, idx) => {
            const incH = Math.max(4, Math.round((m.income / maxMonthlyVal) * 155));
            const outH = Math.max(4, Math.round((m.outflow / maxMonthlyVal) * 155));
            const isHovered = hoveredMonthIdx === idx;

            return (
              <div
                key={m.monthKey}
                onMouseEnter={() => setHoveredMonthIdx(idx)}
                onMouseLeave={() => setHoveredMonthIdx(null)}
                onClick={() => onJumpToMonth(m.monthKey)}
                className="flex-1 min-w-[34px] flex flex-col items-center gap-2 relative cursor-pointer group"
              >
                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.95 }}
                      transition={{ duration: 0.14 }}
                      className="absolute -top-14 z-20 bg-gray-900 dark:bg-white text-white dark:text-black px-2.5 py-1.5 rounded-lg text-[10px] font-mono-num whitespace-nowrap shadow-xl pointer-events-none"
                    >
                      <div className="font-semibold mb-0.5">{m.label} {selectedYear}</div>
                      <div>In: {formatCompactMoney(m.income, currency)}</div>
                      <div>Out: {formatCompactMoney(m.outflow, currency)}</div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="w-full flex items-end justify-center gap-1 h-[160px]">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: m.income > 0 ? incH : 3 }}
                    transition={{ duration: 0.48, delay: idx * 0.03, ease: [0.22, 1, 0.36, 1] }}
                    className={`w-2.5 sm:w-3.5 rounded-t-md transition-opacity ${
                      m.income > 0
                        ? 'bg-emerald-500'
                        : 'bg-gray-100 dark:bg-neutral-900'
                    } ${hoveredMonthIdx !== null && !isHovered ? 'opacity-40' : 'opacity-100'}`}
                  />
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: m.outflow > 0 ? outH : 3 }}
                    transition={{ duration: 0.48, delay: idx * 0.03 + 0.04, ease: [0.22, 1, 0.36, 1] }}
                    className={`w-2.5 sm:w-3.5 rounded-t-md transition-opacity ${
                      m.outflow > 0
                        ? 'bg-gray-900 dark:bg-neutral-100'
                        : 'bg-gray-100 dark:bg-neutral-900'
                    } ${hoveredMonthIdx !== null && !isHovered ? 'opacity-40' : 'opacity-100'}`}
                  />
                </div>
                <span className="text-[10px] font-medium text-gray-500 dark:text-neutral-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                  {m.label}
                </span>
              </div>
            );
          })}
        </div>
      </InteractiveCard>

      {/* Annual Expense Type & Payment Methods Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InteractiveCard className="p-6">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
            Annual Expense Types ({selectedYear})
          </h3>
          <p className="text-[11px] text-gray-500 dark:text-neutral-400 mb-4">
            Cumulative spending across Daily Needs, Hangout, Transport & Transfer
          </p>
          <div className="space-y-3.5">
            {expenseTypeRecap.map((item, idx) => (
              <div key={item.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-gray-800 dark:text-neutral-200 flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: isDark ? item.darkColor : item.color }}
                    />
                    {item.label}
                  </span>
                  <span className="font-mono-num text-gray-900 dark:text-neutral-100 font-semibold">
                    {formatMoney(item.total, currency)}{' '}
                    <span className="text-gray-400 dark:text-neutral-500 font-normal">
                      ({item.pct}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-neutral-900 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.pct}%` }}
                    transition={{ duration: 0.55, delay: idx * 0.06 }}
                    style={{ backgroundColor: isDark ? item.darkColor : item.color }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </InteractiveCard>

        <InteractiveCard className="p-6" delay={0.05}>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
            Annual Payment Channels ({selectedYear})
          </h3>
          <p className="text-[11px] text-gray-500 dark:text-neutral-400 mb-4">
            Total inflows and outflows by Cash, E-Wallet, and Bank Account
          </p>
          <div className="space-y-3">
            {paymentMethodRecap.map((pm) => (
              <div
                key={pm.id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 dark:bg-[#111111] border border-gray-100 dark:border-neutral-800"
              >
                <div>
                  <div className="text-xs font-semibold text-gray-900 dark:text-neutral-100">
                    {pm.label}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-neutral-400">
                    {pm.subtitle}
                  </div>
                </div>
                <div className="text-right font-mono-num text-xs space-y-0.5">
                  <div className="text-emerald-600 dark:text-emerald-400">
                    + {formatMoney(pm.inflow, currency)}
                  </div>
                  <div className="text-gray-800 dark:text-neutral-200">
                    − {formatMoney(pm.outflow, currency)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </InteractiveCard>
      </div>

      {/* 12-Month Breakdown Table */}
      <InteractiveCard className="p-5 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
              Monthly Ledger Recap
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-neutral-400">
              Click any month row to inspect that month&apos;s detailed transactions
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-neutral-800 text-[11px] uppercase tracking-wider text-gray-400 dark:text-neutral-500">
                <th className="py-2.5 px-3 font-medium">Month</th>
                <th className="py-2.5 px-3 font-medium text-right">Income</th>
                <th className="py-2.5 px-3 font-medium text-right">Outflow</th>
                <th className="py-2.5 px-3 font-medium text-right">Net Cashflow</th>
                <th className="py-2.5 px-3 font-medium text-right">Entries</th>
                <th className="py-2.5 px-3 font-medium text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-neutral-900 text-xs">
              {monthlySeries.map((m) => (
                <motion.tr
                  key={m.monthKey}
                  whileHover={{ x: 2 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => onJumpToMonth(m.monthKey)}
                  className="hover:bg-gray-50 dark:hover:bg-[#111111] transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-3 font-medium text-gray-900 dark:text-neutral-100">
                    {m.label} {selectedYear}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-emerald-600 dark:text-emerald-400">
                    {formatMoney(m.income, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-gray-800 dark:text-neutral-200">
                    {formatMoney(m.outflow, currency)}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono-num font-semibold ${
                      m.net > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : m.net < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-gray-400 dark:text-neutral-600'
                    }`}
                  >
                    {m.net > 0 ? '+' : ''}
                    {formatMoney(m.net, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-gray-500 dark:text-neutral-400">
                    {m.count}
                  </td>
                  <td className="py-3 px-3 text-right text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white">
                    <ArrowRight className="w-3.5 h-3.5 inline" />
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </InteractiveCard>
    </section>
  );
}
