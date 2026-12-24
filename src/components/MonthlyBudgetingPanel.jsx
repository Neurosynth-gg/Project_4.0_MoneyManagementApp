import { useState } from 'react';
import { motion } from 'framer-motion';
import { PiggyBank, TrendingUp, BookOpen, Film, Plus, SlidersHorizontal } from 'lucide-react';
import { BUDGET_CATEGORIES, PAYMENT_METHODS, formatMoney } from '../constants/finance';
import { AnimatedMoney, InteractiveCard, ModalShell, SpringButton } from './MotionPrimitives';

const BUDGET_ICONS = {
  Saving: PiggyBank,
  Investment: TrendingUp,
  Book: BookOpen,
  Entertainment: Film,
};

export function MonthlyBudgetingPanel({
  budgets,
  currency,
  isDark,
  onUpdateTarget,
  onLogBudgetSpend,
}) {
  const [editingBudget, setEditingBudget] = useState(null);
  const [targetAmount, setTargetAmount] = useState('');
  const [targetNote, setTargetNote] = useState('');

  const [spendBudget, setSpendBudget] = useState(null);
  const [spendAmount, setSpendAmount] = useState('');
  const [spendTitle, setSpendTitle] = useState('');
  const [spendMethod, setSpendMethod] = useState('Bank Account');
  const [spendDate, setSpendDate] = useState(() => new Date().toISOString().slice(0, 10));

  const totalAllocated = budgets.reduce((sum, b) => sum + (Number(b.allocated) || 0), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + (Number(b.spent) || 0), 0);
  const overallPct = totalAllocated > 0 ? Math.min(100, Math.round((totalSpent / totalAllocated) * 100)) : 0;

  const openEditModal = (budget) => {
    setEditingBudget(budget);
    setTargetAmount(String(budget.allocated || 0));
    setTargetNote(budget.note || '');
  };

  const handleSaveTarget = (e) => {
    e.preventDefault();
    const val = parseFloat(targetAmount);
    if (!editingBudget || isNaN(val) || val < 0) return;
    onUpdateTarget(editingBudget.id, val, targetNote.trim());
    setEditingBudget(null);
  };

  const openSpendModal = (budget) => {
    setSpendBudget(budget);
    setSpendAmount('');
    setSpendTitle(`${budget.category} Allocation`);
    setSpendMethod(budget.category === 'Saving' || budget.category === 'Investment' ? 'Bank Account' : 'E-Wallet');
    setSpendDate(new Date().toISOString().slice(0, 10));
  };

  const handleSaveSpend = (e) => {
    e.preventDefault();
    const val = parseFloat(spendAmount);
    if (!spendBudget || isNaN(val) || val <= 0) return;
    onLogBudgetSpend({
      budgetId: spendBudget.id,
      category: spendBudget.category,
      amount: val,
      title: spendTitle.trim() || `${spendBudget.category} Allocation`,
      paymentMethod: spendMethod,
      date: spendDate,
    });
    setSpendBudget(null);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 tracking-tight uppercase">
            Monthly Budgeting
          </h2>
          <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">
            Goal-based monthly buckets for Saving, Investment, Book, and Entertainment.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs bg-white dark:bg-[#0A0A0A] border border-gray-200/80 dark:border-neutral-800 rounded-xl px-3.5 py-2">
          <span className="text-gray-500 dark:text-neutral-400">Total Target:</span>
          <AnimatedMoney
            value={totalAllocated}
            currency={currency}
            className="font-semibold text-gray-900 dark:text-neutral-100"
          />
          <span className="text-gray-300 dark:text-neutral-700">|</span>
          <span className="text-gray-500 dark:text-neutral-400">Used:</span>
          <AnimatedMoney
            value={totalSpent}
            currency={currency}
            className="font-semibold text-gray-900 dark:text-neutral-100"
          />
          <span className="px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-neutral-900 text-gray-800 dark:text-neutral-200 font-mono-num font-semibold text-[11px]">
            {overallPct}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {BUDGET_CATEGORIES.map((meta, idx) => {
          const budget = budgets.find((b) => b.category === meta.id) || {
            id: `budget-${meta.id.toLowerCase()}`,
            category: meta.id,
            allocated: 0,
            spent: 0,
            note: meta.description,
          };
          const Icon = BUDGET_ICONS[meta.id] || PiggyBank;
          const allocated = Number(budget.allocated) || 0;
          const spent = Number(budget.spent) || 0;
          const remaining = allocated - spent;
          const pct = allocated > 0 ? Math.round((spent / allocated) * 100) : 0;
          const barPct = Math.min(100, Math.max(0, pct));
          const isOver = spent > allocated && allocated > 0;

          return (
            <InteractiveCard key={meta.id} delay={idx * 0.05} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <motion.div
                      whileHover={{ scale: 1.08, rotate: -4 }}
                      style={{
                        backgroundColor: isDark ? '#141414' : meta.track,
                        color: meta.color,
                      }}
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-transparent dark:border-neutral-800"
                    >
                      <Icon className="w-4 h-4" />
                    </motion.div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
                        {meta.label}
                      </h3>
                      <p className="text-[11px] text-gray-500 dark:text-neutral-400">
                        {budget.note || meta.description}
                      </p>
                    </div>
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => openEditModal(budget)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 dark:text-neutral-500 dark:hover:text-white dark:hover:bg-neutral-900 cursor-pointer"
                    title="Edit monthly target"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </motion.button>
                </div>

                <div className="mt-5 flex items-baseline justify-between flex-wrap gap-2">
                  <div>
                    <span className="text-2xl font-semibold text-gray-900 dark:text-neutral-100">
                      <AnimatedMoney value={spent} currency={currency} />
                    </span>
                    <span className="text-xs text-gray-400 dark:text-neutral-500 ml-1.5 font-mono-num">
                      / {formatMoney(allocated, currency)}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-mono-num font-semibold px-2 py-0.5 rounded-full ${
                      isOver
                        ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                        : pct >= 85
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                          : 'bg-gray-100 text-gray-700 dark:bg-neutral-900 dark:text-neutral-300'
                    }`}
                  >
                    {pct}%
                  </span>
                </div>

                {/* Progress Track */}
                <div className="mt-3 h-2 w-full bg-gray-100 dark:bg-neutral-900 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${barPct}%` }}
                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    style={{ backgroundColor: isOver ? '#E11D48' : meta.color }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-gray-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                <span
                  className={`text-xs ${
                    isOver
                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                      : 'text-gray-500 dark:text-neutral-400'
                  }`}
                >
                  {isOver
                    ? `Over by ${formatMoney(Math.abs(remaining), currency)}`
                    : `${formatMoney(Math.max(0, remaining), currency)} remaining`}
                </span>
                <SpringButton
                  variant="secondary"
                  className="px-3 py-1.5 text-xs"
                  onClick={() => openSpendModal(budget)}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Log {meta.label}
                </SpringButton>
              </div>
            </InteractiveCard>
          );
        })}
      </div>

      {/* Edit Monthly Target Modal */}
      <ModalShell
        open={!!editingBudget}
        onClose={() => setEditingBudget(null)}
        title={`Edit ${editingBudget?.category || ''} Target`}
        subtitle="Adjust your monthly budget allocation limit"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveTarget} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
              Monthly Target
            </label>
            <input
              type="number"
              step="any"
              min="0"
              required
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
              Note
            </label>
            <input
              type="text"
              value={targetNote}
              onChange={(e) => setTargetNote(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SpringButton variant="secondary" className="px-4 py-2 text-xs" onClick={() => setEditingBudget(null)}>
              Cancel
            </SpringButton>
            <SpringButton type="submit" variant="primary" className="px-4 py-2 text-xs">
              Update Target
            </SpringButton>
          </div>
        </form>
      </ModalShell>

      {/* Log Budget Allocation / Spend Modal */}
      <ModalShell
        open={!!spendBudget}
        onClose={() => setSpendBudget(null)}
        title={`Log ${spendBudget?.category || ''} Entry`}
        subtitle="Records to transaction history and updates wallet balance"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveSpend} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
              Description
            </label>
            <input
              type="text"
              required
              value={spendTitle}
              onChange={(e) => setSpendTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
                Amount
              </label>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={spendAmount}
                onChange={(e) => setSpendAmount(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={spendDate}
                onChange={(e) => setSpendDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((pm) => (
                <motion.button
                  key={pm.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setSpendMethod(pm.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                    spendMethod === pm.id
                      ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-[#111111] dark:text-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700'
                  }`}
                >
                  {pm.label}
                </motion.button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SpringButton variant="secondary" className="px-4 py-2 text-xs" onClick={() => setSpendBudget(null)}>
              Cancel
            </SpringButton>
            <SpringButton type="submit" variant="primary" className="px-4 py-2 text-xs">
              Save Entry
            </SpringButton>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
