import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  Download,
  ArrowUpDown,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Filter,
  FileSpreadsheet,
} from 'lucide-react';
import { EXPENSE_TYPES, PAYMENT_METHODS, formatMoney } from '../constants/finance';
import { SPRING_SNAPPY } from '../constants/motion';
import { InteractiveCard, SpringButton } from './MotionPrimitives';

const TYPE_PILLS = ['All', 'Daily Needs', 'Hangout', 'Transport', 'Transfer', 'Monthly Needs', 'Budgeting', 'Income'];

export function HistoryTable({
  transactions,
  currency,
  selectedMethodFilter,
  onSelectMethodFilter,
  onEdit,
  onDelete,
  onOpenExport,
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('date_desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (selectedMethodFilter && selectedMethodFilter !== 'All') {
          const matchesPrimary = tx.paymentMethod === selectedMethodFilter;
          const matchesDest = tx.toPaymentMethod === selectedMethodFilter;
          if (!matchesPrimary && !matchesDest) return false;
        }
        if (typeFilter !== 'All') {
          if (typeFilter === 'Income') {
            if (tx.kind !== 'income') return false;
          } else if (typeFilter === 'Budgeting') {
            if (tx.kind !== 'budget' && tx.category !== 'Budgeting') return false;
          } else if (typeFilter === 'Monthly Needs') {
            if (tx.category !== 'Monthly Needs' && tx.expenseType !== 'Monthly Needs') return false;
          } else if (tx.expenseType !== typeFilter) {
            return false;
          }
        }
        if (q) {
          const haystack = `${tx.title} ${tx.expenseType} ${tx.category} ${tx.paymentMethod} ${tx.note || ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_desc') return String(b.date).localeCompare(String(a.date));
        if (sortBy === 'date_asc') return String(a.date).localeCompare(String(b.date));
        if (sortBy === 'amount_desc') return (Number(b.amount) || 0) - (Number(a.amount) || 0);
        return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      });
  }, [transactions, selectedMethodFilter, typeFilter, search, sortBy]);

  const handleExportCsv = () => {
    const headers = ['Date', 'Title', 'Kind', 'Category', 'Type', 'Payment Method', 'To Method', 'Amount', 'Note'];
    const rows = filtered.map((t) => [
      t.date,
      `"${String(t.title || '').replace(/"/g, '""')}"`,
      t.kind,
      t.category,
      t.expenseType || '',
      t.paymentMethod,
      t.toPaymentMethod || '',
      t.amount,
      `"${String(t.note || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monolith-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getBadgeStyle = (tx) => {
    if (tx.kind === 'income') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-900';
    }
    if (tx.kind === 'internal_transfer') {
      return 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-900';
    }
    const found = EXPENSE_TYPES.find((e) => e.id === tx.expenseType);
    if (found) {
      return 'bg-gray-100 text-gray-800 border-gray-200/70 dark:bg-[#141414] dark:text-neutral-200 dark:border-neutral-800';
    }
    return 'bg-gray-100 text-gray-700 border-gray-200/70 dark:bg-[#141414] dark:text-neutral-300 dark:border-neutral-800';
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 tracking-tight uppercase">
            Transaction History
          </h2>
          <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">
            Searchable ledger across Cash, E-Wallet, and Bank Account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SpringButton
            variant="secondary"
            className="px-3 py-1.5 text-xs"
            onClick={() =>
              setSortBy((prev) =>
                prev === 'date_desc'
                  ? 'amount_desc'
                  : prev === 'amount_desc'
                    ? 'date_asc'
                    : 'date_desc'
              )
            }
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            {sortBy === 'date_desc' ? 'Newest' : sortBy === 'amount_desc' ? 'Highest' : 'Oldest'}
          </SpringButton>
          {onOpenExport && (
            <SpringButton variant="secondary" className="px-3 py-1.5 text-xs" onClick={onOpenExport}>
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel / PDF
            </SpringButton>
          )}
          <SpringButton variant="secondary" className="px-3 py-1.5 text-xs" onClick={handleExportCsv}>
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </SpringButton>
        </div>
      </div>

      <InteractiveCard className="p-4 sm:p-5 space-y-4">
        {/* Search & Payment Filter Row */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category, payment method or note..."
              className="w-full pl-10 pr-4 py-2 text-xs bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white transition-colors"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-gray-400 dark:text-neutral-500 mr-1 inline-flex items-center gap-1">
              <Filter className="w-3 h-3" /> Method:
            </span>
            {['All', ...PAYMENT_METHODS.map((m) => m.id)].map((method) => (
              <motion.button
                key={method}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onSelectMethodFilter(method)}
                className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                  selectedMethodFilter === method
                    ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-black dark:border-white'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 dark:bg-[#111111] dark:text-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-700'
                }`}
              >
                {method}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Expense Type Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {TYPE_PILLS.map((pill) => {
            const active = typeFilter === pill;
            return (
              <motion.button
                key={pill}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setTypeFilter(pill)}
                className={`relative px-3 py-1.5 text-[11px] font-medium rounded-full whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'text-white dark:text-black'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="historyTypePill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 bg-gray-900 dark:bg-white rounded-full -z-0"
                  />
                )}
                <span className="relative z-10">{pill}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Rows */}
        <div className="divide-y divide-gray-100 dark:divide-neutral-900">
          <AnimatePresence mode="popLayout">
            {filtered.map((tx) => {
              const isIncome = tx.kind === 'income';
              const isInternal = tx.kind === 'internal_transfer';
              const Icon = isIncome ? ArrowDownLeft : isInternal ? ArrowLeftRight : ArrowUpRight;

              return (
                <motion.div
                  key={tx.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={SPRING_SNAPPY}
                  className="group py-3.5 px-2 -mx-2 rounded-xl hover:bg-gray-50/80 dark:hover:bg-[#111111] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : isInternal
                            ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                            : 'bg-gray-100 text-gray-700 dark:bg-[#161616] dark:text-neutral-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-gray-900 dark:text-neutral-100 truncate">
                          {tx.title}
                        </span>
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${getBadgeStyle(
                            tx
                          )}`}
                        >
                          {isIncome
                            ? 'Income'
                            : isInternal
                              ? `${tx.paymentMethod} → ${tx.toPaymentMethod}`
                              : tx.expenseType || tx.category}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500 dark:text-neutral-400 mt-0.5">
                        <span className="font-mono-num">{tx.date}</span>
                        <span>·</span>
                        <span>{tx.paymentMethod}</span>
                        {tx.note && (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-xs">{tx.note}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span
                      className={`text-sm font-semibold font-mono-num ${
                        isIncome
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isInternal
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-gray-900 dark:text-neutral-100'
                      }`}
                    >
                      {isIncome ? '+' : isInternal ? '' : '−'}
                      {formatMoney(tx.amount, currency)}
                    </span>

                    <div className="flex items-center gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onEdit(tx)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-white dark:text-neutral-500 dark:hover:text-white dark:hover:bg-[#1A1A1A] border border-transparent hover:border-gray-200 dark:hover:border-neutral-700 cursor-pointer"
                        title="Edit transaction"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </motion.button>

                      {confirmDeleteId === tx.id ? (
                        <motion.button
                          initial={{ scale: 0.9 }}
                          animate={{ scale: 1 }}
                          type="button"
                          onClick={() => {
                            onDelete(tx.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 text-[10px] font-semibold bg-rose-600 text-white rounded-lg cursor-pointer"
                        >
                          Confirm
                        </motion.button>
                      ) : (
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => setConfirmDeleteId(tx.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:text-neutral-500 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
                          title="Delete transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </motion.button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {filtered.length === 0 && (
            <div className="py-12 text-center text-xs text-gray-400 dark:text-neutral-500">
              No transactions match your current filters.
            </div>
          )}
        </div>
      </InteractiveCard>
    </section>
  );
}
