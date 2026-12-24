import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Check, Plus, Trash2, Receipt } from 'lucide-react';
import { PAYMENT_METHODS, formatMoney } from '../constants/finance';
import { SPRING_SNAPPY } from '../constants/motion';
import { AnimatedMoney, InteractiveCard, ModalShell, SpringButton } from './MotionPrimitives';

export function MonthlyNeedsPanel({
  monthlyNeeds,
  currency,
  onTogglePaid,
  onAddNeed,
  onDeleteNeed,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('1');
  const [paymentMethod, setPaymentMethod] = useState('Bank Account');
  const [note, setNote] = useState('');

  const totalNeeds = monthlyNeeds.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
  const paidNeeds = monthlyNeeds
    .filter((item) => item.isPaid)
    .reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
  const remainingNeeds = Math.max(0, totalNeeds - paidNeeds);
  const completionPct = totalNeeds > 0 ? Math.min(100, Math.round((paidNeeds / totalNeeds) * 100)) : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!title.trim() || isNaN(numericAmount) || numericAmount <= 0) return;

    onAddNeed({
      title: title.trim(),
      amount: numericAmount,
      dueDay: Math.min(31, Math.max(1, parseInt(dueDay, 10) || 1)),
      paymentMethod,
      note: note.trim(),
    });
    setTitle('');
    setAmount('');
    setDueDay('1');
    setPaymentMethod('Bank Account');
    setNote('');
    setModalOpen(false);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 tracking-tight uppercase">
            Monthly Needs
          </h2>
          <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">
            Fixed recurring bills and essential obligations. Marking paid logs an expense automatically.
          </p>
        </div>
        <SpringButton
          variant="primary"
          className="px-3.5 py-2 text-xs"
          onClick={() => setModalOpen(true)}
        >
          <Plus className="w-3.5 h-3.5" />
          Add Monthly Need
        </SpringButton>
      </div>

      {/* Summary Banner */}
      <InteractiveCard className="p-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-gray-400 dark:text-neutral-500">
              Total Monthly Obligations
            </span>
            <div className="text-xl font-semibold text-gray-900 dark:text-neutral-100 mt-0.5">
              <AnimatedMoney value={totalNeeds} currency={currency} />
            </div>
          </div>
          <div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-gray-400 dark:text-neutral-500">
              Paid This Month
            </span>
            <div className="text-xl font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
              <AnimatedMoney value={paidNeeds} currency={currency} />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-gray-500 dark:text-neutral-400 font-medium">
                Remaining:{' '}
                <span className="font-mono-num text-gray-900 dark:text-neutral-100 font-semibold">
                  {formatMoney(remainingNeeds, currency)}
                </span>
              </span>
              <span className="font-mono-num font-semibold text-gray-900 dark:text-neutral-100">
                {completionPct}%
              </span>
            </div>
            <div className="h-2 bg-gray-100 dark:bg-neutral-900 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${completionPct}%` }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="h-full bg-gray-900 dark:bg-white rounded-full"
              />
            </div>
          </div>
        </div>
      </InteractiveCard>

      {/* Checklist Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <AnimatePresence mode="popLayout">
          {monthlyNeeds.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={SPRING_SNAPPY}
              whileHover={{ y: -2 }}
              className={`group flex items-center justify-between gap-3 p-4 rounded-2xl border transition-colors ${
                item.isPaid
                  ? 'bg-gray-50/70 dark:bg-[#050505] border-gray-200/70 dark:border-neutral-900'
                  : 'bg-white dark:bg-[#0A0A0A] border-gray-200/80 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-neutral-700'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={() => onTogglePaid(item.id)}
                  className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    item.isPaid
                      ? 'bg-gray-900 dark:bg-white border-gray-900 dark:border-white text-white dark:text-black'
                      : 'bg-white dark:bg-[#111111] border-gray-300 dark:border-neutral-700 hover:border-gray-500 dark:hover:border-neutral-500 text-transparent'
                  }`}
                  title={item.isPaid ? 'Mark as unpaid' : 'Mark as paid & record expense'}
                >
                  <motion.div
                    initial={false}
                    animate={{ scale: item.isPaid ? 1 : 0 }}
                    transition={SPRING_SNAPPY}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </motion.div>
                </motion.button>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-medium truncate ${
                        item.isPaid
                          ? 'line-through text-gray-400 dark:text-neutral-600'
                          : 'text-gray-900 dark:text-neutral-100'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 dark:bg-neutral-900 text-gray-600 dark:text-neutral-400 shrink-0">
                      <Calendar className="w-2.5 h-2.5" />
                      Day {item.dueDay}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-neutral-400 mt-0.5">
                    <span>{item.paymentMethod}</span>
                    {item.note && (
                      <>
                        <span>·</span>
                        <span className="truncate">{item.note}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div
                    className={`text-sm font-semibold font-mono-num ${
                      item.isPaid
                        ? 'text-gray-400 dark:text-neutral-600'
                        : 'text-gray-900 dark:text-neutral-100'
                    }`}
                  >
                    {formatMoney(item.amount, currency)}
                  </div>
                  <span
                    className={`text-[10px] font-medium ${
                      item.isPaid
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {item.isPaid ? 'Paid' : 'Pending'}
                  </span>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => onDeleteNeed(item.id)}
                  className="p-1.5 rounded-lg text-gray-300 dark:text-neutral-600 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                  aria-label="Delete monthly need"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </motion.button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {monthlyNeeds.length === 0 && (
        <div className="text-center py-10 bg-white dark:bg-[#0A0A0A] border border-dashed border-gray-200 dark:border-neutral-800 rounded-2xl">
          <Receipt className="w-6 h-6 text-gray-300 dark:text-neutral-700 mx-auto mb-2" />
          <p className="text-xs text-gray-500 dark:text-neutral-400">
            No monthly obligations added yet.
          </p>
        </div>
      )}

      <ModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Monthly Need"
        subtitle="Create a recurring monthly bill or fixed obligation"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
              Bill Name
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Apartment Rent, Fiber Internet"
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white transition-colors"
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
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
                Due Day (1–31)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                required
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white transition-colors"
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
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                    paymentMethod === pm.id
                      ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-[#111111] dark:text-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700'
                  }`}
                >
                  {pm.label}
                </motion.button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Auto-debit or account note"
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white transition-colors"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SpringButton variant="secondary" className="px-4 py-2 text-xs" onClick={() => setModalOpen(false)}>
              Cancel
            </SpringButton>
            <SpringButton type="submit" variant="primary" className="px-4 py-2 text-xs">
              Save Monthly Need
            </SpringButton>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
