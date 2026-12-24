import { useState } from 'react';
import { motion } from 'framer-motion';
import { EXPENSE_TYPES, PAYMENT_METHODS } from '../constants/finance';
import { SPRING_SNAPPY } from '../constants/motion';
import { ModalShell, SpringButton } from './MotionPrimitives';

const KINDS = [
  { id: 'expense', label: 'Expense' },
  { id: 'income', label: 'Income' },
  { id: 'internal_transfer', label: 'Move Funds' },
];

function TransactionForm({ initialMode, editingTx, isDark, onClose, onSave }) {
  const [kind, setKind] = useState(
    editingTx ? (editingTx.kind === 'budget' ? 'expense' : editingTx.kind || 'expense') : initialMode || 'expense'
  );
  const [title, setTitle] = useState(editingTx?.title || '');
  const [amount, setAmount] = useState(editingTx ? String(editingTx.amount || '') : '');
  const [date, setDate] = useState(() => editingTx?.date || new Date().toISOString().slice(0, 10));
  const [expenseType, setExpenseType] = useState(editingTx?.expenseType || 'Daily Needs');
  const [paymentMethod, setPaymentMethod] = useState(editingTx?.paymentMethod || 'E-Wallet');
  const [toPaymentMethod, setToPaymentMethod] = useState(editingTx?.toPaymentMethod || 'Cash');
  const [note, setNote] = useState(editingTx?.note || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) return;
    if (kind === 'internal_transfer' && paymentMethod === toPaymentMethod) return;

    const finalTitle =
      title.trim() ||
      (kind === 'income'
        ? 'Income Deposit'
        : kind === 'internal_transfer'
          ? `Transfer ${paymentMethod} → ${toPaymentMethod}`
          : expenseType);

    onSave({
      id: editingTx?.id,
      kind,
      title: finalTitle,
      amount: numericAmount,
      date,
      category:
        kind === 'income'
          ? 'Income'
          : kind === 'internal_transfer'
            ? 'Transfer'
            : editingTx?.category || 'Expense',
      expenseType:
        kind === 'expense'
          ? expenseType
          : kind === 'internal_transfer'
            ? 'Transfer'
            : '',
      paymentMethod,
      toPaymentMethod: kind === 'internal_transfer' ? toPaymentMethod : '',
      note: note.trim(),
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-3 gap-1 p-1 bg-gray-100 dark:bg-[#141414] rounded-xl">
        {KINDS.map((k) => {
          const active = kind === k.id;
          return (
            <button
              key={k.id}
              type="button"
              onClick={() => setKind(k.id)}
              className={`relative py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                active
                  ? 'text-gray-900 dark:text-white'
                  : 'text-gray-500 hover:text-gray-800 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="txKindPill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 bg-white dark:bg-[#0A0A0A] border border-transparent dark:border-neutral-800 rounded-lg shadow-xs"
                />
              )}
              <span className="relative z-10">{k.label}</span>
            </button>
          );
        })}
      </div>

      {kind === 'expense' && (
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
            Expense Type
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {EXPENSE_TYPES.map((t) => {
              const active = expenseType === t.id;
              const dotColor = active
                ? isDark
                  ? '#000000'
                  : '#FFFFFF'
                : isDark
                  ? t.darkColor
                  : t.color;
              return (
                <motion.button
                  key={t.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setExpenseType(t.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    active
                      ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-black dark:border-white shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-[#111111] dark:text-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dotColor }} />
                  {t.label}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
          Title / Description
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            kind === 'income'
              ? 'e.g., Freelance Project, Salary'
              : kind === 'internal_transfer'
                ? 'e.g., Top up E-Wallet from Bank'
                : 'e.g., Lunch, Coffee, Ride-hailing'
          }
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
            Date
          </label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white transition-colors"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
          {kind === 'internal_transfer' ? 'From Payment Method' : 'Payment Method'}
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

      {kind === 'internal_transfer' && (
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
            To Payment Method
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map((pm) => {
              const disabled = pm.id === paymentMethod;
              return (
                <motion.button
                  key={pm.id}
                  type="button"
                  disabled={disabled}
                  whileTap={disabled ? undefined : { scale: 0.96 }}
                  onClick={() => setToPaymentMethod(pm.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    toPaymentMethod === pm.id && !disabled
                      ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-[#111111] dark:text-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700'
                  }`}
                >
                  {pm.label}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
          Note (Optional)
        </label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add context or receipt details..."
          className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white transition-colors"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <SpringButton variant="secondary" className="px-4 py-2 text-xs" onClick={onClose}>
          Cancel
        </SpringButton>
        <SpringButton type="submit" variant="primary" className="px-5 py-2 text-xs">
          {editingTx ? 'Save Changes' : 'Record Transaction'}
        </SpringButton>
      </div>
    </form>
  );
}

export function TransactionModal({
  open,
  initialMode = 'expense',
  editingTx = null,
  isDark = false,
  onClose,
  onSave,
}) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingTx ? 'Edit Transaction' : 'New Transaction'}
      subtitle="Automatically updates your wallet balances and monthly reports"
    >
      <TransactionForm
        key={editingTx?.id || initialMode}
        initialMode={initialMode}
        editingTx={editingTx}
        isDark={isDark}
        onClose={onClose}
        onSave={onSave}
      />
    </ModalShell>
  );
}
