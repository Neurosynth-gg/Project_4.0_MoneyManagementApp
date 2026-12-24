import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Plus,
  LayoutGrid,
  CalendarCheck,
  Target,
  BarChart3,
  History,
  CalendarRange,
  Coffee,
  ShoppingBag,
  Car,
  Send,
  ArrowRight,
  Wallet,
  TrendingDown,
  TrendingUp,
  Layers,
  ChevronDown,
  Sun,
  Moon,
  FileSpreadsheet,
  Settings,
} from 'lucide-react';
import {
  BUDGET_CATEGORIES,
  EXPENSE_TYPES,
  PAYMENT_METHODS,
  formatMoney,
  getMonthKey,
} from './constants/finance';
import {
  INITIAL_BUDGETS,
  INITIAL_MONTHLY_NEEDS,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLETS,
} from './data/seedData';
import {
  loadLocalState,
  loadSettings,
  saveLocalState,
  saveSettings,
} from './services/storage';
import {
  AnimatedMoney,
  InteractiveCard,
  SpringButton,
  ToastStack,
} from './components/MotionPrimitives';
import { SPRING_SNAPPY } from './constants/motion';
import { PaymentMethodsPanel } from './components/PaymentMethodsPanel';
import { MonthlyNeedsPanel } from './components/MonthlyNeedsPanel';
import { MonthlyBudgetingPanel } from './components/MonthlyBudgetingPanel';
import { ChartsSection } from './components/ChartsSection';
import { YearlyRecapPanel } from './components/YearlyRecapPanel';
import { HistoryTable } from './components/HistoryTable';
import { TransactionModal } from './components/TransactionModal';
import { SettingsModal } from './components/SettingsModal';
import { ExportReportModal } from './components/ExportReportModal';

const INITIAL_MONTH = new Date().toISOString().slice(0, 7);

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'needs', label: 'Monthly Needs', icon: CalendarCheck },
  { id: 'budgeting', label: 'Budgeting', icon: Target },
  { id: 'charts', label: 'Charts', icon: BarChart3 },
  { id: 'recap', label: 'Yearly Recap', icon: CalendarRange },
  { id: 'history', label: 'History', icon: History },
];

const EXPENSE_TYPE_ICONS = {
  'Daily Needs': ShoppingBag,
  Hangout: Coffee,
  Transport: Car,
  Transfer: Send,
};

function getInitials(name) {
  const parts = String(name || 'M')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function createInitialState() {
  const saved = loadLocalState();
  if (saved && Array.isArray(saved.transactions) && Array.isArray(saved.wallets)) {
    return {
      transactions: saved.transactions,
      monthlyNeeds: saved.monthlyNeeds || INITIAL_MONTHLY_NEEDS,
      budgets: saved.budgets || INITIAL_BUDGETS,
      wallets: saved.wallets,
    };
  }
  return {
    transactions: INITIAL_TRANSACTIONS,
    monthlyNeeds: INITIAL_MONTHLY_NEEDS,
    budgets: INITIAL_BUDGETS,
    wallets: INITIAL_WALLETS,
  };
}

function applyTransactionDelta(wallets, tx, direction = 1) {
  const amt = (Number(tx.amount) || 0) * direction;
  return wallets.map((w) => {
    if (tx.kind === 'income') {
      return w.id === tx.paymentMethod
        ? { ...w, balance: Number((w.balance + amt).toFixed(2)), updatedAt: new Date().toISOString() }
        : w;
    }
    if (tx.kind === 'internal_transfer') {
      if (w.id === tx.paymentMethod) {
        return { ...w, balance: Number((w.balance - amt).toFixed(2)), updatedAt: new Date().toISOString() };
      }
      if (w.id === tx.toPaymentMethod) {
        return { ...w, balance: Number((w.balance + amt).toFixed(2)), updatedAt: new Date().toISOString() };
      }
      return w;
    }
    return w.id === tx.paymentMethod
      ? { ...w, balance: Number((w.balance - amt).toFixed(2)), updatedAt: new Date().toISOString() }
      : w;
  });
}

function applyBudgetDelta(budgets, tx, direction = 1) {
  if (tx.kind !== 'budget' && tx.category !== 'Budgeting') return budgets;
  const amt = (Number(tx.amount) || 0) * direction;
  return budgets.map((b) =>
    b.category === tx.expenseType
      ? { ...b, spent: Math.max(0, Number((Number(b.spent || 0) + amt).toFixed(2))) }
      : b
  );
}

export default function App() {
  const [state, setState] = useState(createInitialState);
  const [settings, setSettings] = useState(loadSettings);
  const [activeTab, setActiveTab] = useState('overview');
  const [activeMonth, setActiveMonth] = useState(INITIAL_MONTH);
  const [selectedMethodFilter, setSelectedMethodFilter] = useState('All');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalMode, setTxModalMode] = useState('expense');
  const [editingTx, setEditingTx] = useState(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const isDark = settings.theme === 'dark';

  // Apply .dark class to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const pushToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const commitState = useCallback(
    (updater, toastMsg) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        saveLocalState(next);
        return next;
      });
      if (toastMsg) pushToast(toastMsg);
    },
    [pushToast]
  );

  // Derived metrics
  const availableMonths = useMemo(() => {
    const set = new Set([INITIAL_MONTH]);
    state.transactions.forEach((t) => {
      if (t.date) set.add(getMonthKey(t.date));
    });
    return ['All', ...Array.from(set).sort((a, b) => b.localeCompare(a))];
  }, [state.transactions]);

  const monthTransactions = useMemo(() => {
    if (activeMonth === 'All') return state.transactions;
    return state.transactions.filter((t) => String(t.date || '').startsWith(activeMonth));
  }, [state.transactions, activeMonth]);

  const kpis = useMemo(() => {
    const totalBalance = state.wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);
    let income = 0;
    let expenses = 0;
    monthTransactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      if (tx.kind === 'income') income += amt;
      else if (tx.kind !== 'internal_transfer') expenses += amt;
    });
    const budgetTotal = state.budgets.reduce((sum, b) => sum + (Number(b.allocated) || 0), 0);
    const budgetSpent = state.budgets.reduce((sum, b) => sum + (Number(b.spent) || 0), 0);
    return { totalBalance, income, expenses, budgetTotal, budgetSpent };
  }, [state.wallets, state.budgets, monthTransactions]);

  const expenseTypeTotals = useMemo(() => {
    const totals = {};
    const counts = {};
    EXPENSE_TYPES.forEach((t) => {
      totals[t.id] = 0;
      counts[t.id] = 0;
    });
    monthTransactions.forEach((tx) => {
      if (tx.kind === 'expense' && totals[tx.expenseType] !== undefined) {
        totals[tx.expenseType] += Number(tx.amount) || 0;
        counts[tx.expenseType] += 1;
      }
    });
    return { totals, counts };
  }, [monthTransactions]);

  // Handlers
  const handleSaveTransaction = (txPayload) => {
    if (txPayload.id) {
      commitState((prev) => {
        const oldTx = prev.transactions.find((t) => t.id === txPayload.id);
        let wallets = prev.wallets;
        let budgets = prev.budgets;
        if (oldTx) {
          wallets = applyTransactionDelta(wallets, oldTx, -1);
          budgets = applyBudgetDelta(budgets, oldTx, -1);
        }
        const updatedTx = { ...oldTx, ...txPayload };
        wallets = applyTransactionDelta(wallets, updatedTx, 1);
        budgets = applyBudgetDelta(budgets, updatedTx, 1);

        return {
          ...prev,
          transactions: prev.transactions.map((t) => (t.id === updatedTx.id ? updatedTx : t)),
          wallets,
          budgets,
        };
      }, 'Transaction updated.');
    } else {
      const newTx = {
        ...txPayload,
        id: `tx-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      commitState(
        (prev) => ({
          ...prev,
          transactions: [newTx, ...prev.transactions],
          wallets: applyTransactionDelta(prev.wallets, newTx, 1),
          budgets: applyBudgetDelta(prev.budgets, newTx, 1),
        }),
        'Transaction recorded.'
      );
    }
    setEditingTx(null);
  };

  const handleDeleteTransaction = (txId) => {
    commitState((prev) => {
      const target = prev.transactions.find((t) => t.id === txId);
      if (!target) return prev;
      return {
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== txId),
        wallets: applyTransactionDelta(prev.wallets, target, -1),
        budgets: applyBudgetDelta(prev.budgets, target, -1),
      };
    }, 'Transaction deleted.');
  };

  const handleToggleMonthlyNeed = (needId) => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    commitState((prev) => {
      const target = prev.monthlyNeeds.find((n) => n.id === needId);
      if (!target) return prev;
      const nextPaid = !target.isPaid;

      let transactions = prev.transactions;
      let wallets = prev.wallets;

      if (nextPaid) {
        const autoTx = {
          id: `tx-need-${needId}-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          title: target.title,
          category: 'Monthly Needs',
          expenseType: 'Monthly Needs',
          paymentMethod: target.paymentMethod,
          toPaymentMethod: '',
          amount: Number(target.amount) || 0,
          kind: 'expense',
          note: target.note || 'Monthly Need payment',
          createdAt: new Date().toISOString(),
        };
        transactions = [autoTx, ...transactions];
        wallets = applyTransactionDelta(wallets, autoTx, 1);
      }

      return {
        ...prev,
        monthlyNeeds: prev.monthlyNeeds.map((n) =>
          n.id === needId
            ? { ...n, isPaid: nextPaid, lastPaidMonth: nextPaid ? currentMonth : '' }
            : n
        ),
        transactions,
        wallets,
      };
    }, 'Monthly need status updated.');
  };

  const handleAddMonthlyNeed = (need) => {
    const newNeed = {
      id: `need-${Date.now()}`,
      ...need,
      isPaid: false,
      lastPaidMonth: '',
    };
    commitState(
      (prev) => ({ ...prev, monthlyNeeds: [...prev.monthlyNeeds, newNeed] }),
      'Monthly need added.'
    );
  };

  const handleDeleteMonthlyNeed = (needId) => {
    commitState(
      (prev) => ({
        ...prev,
        monthlyNeeds: prev.monthlyNeeds.filter((n) => n.id !== needId),
      }),
      'Monthly need removed.'
    );
  };

  const handleUpdateBudgetTarget = (budgetId, allocated, note) => {
    commitState(
      (prev) => ({
        ...prev,
        budgets: prev.budgets.map((b) =>
          b.id === budgetId ? { ...b, allocated, note } : b
        ),
      }),
      'Monthly budget target updated.'
    );
  };

  const handleLogBudgetSpend = ({ category, amount, title, paymentMethod, date }) => {
    const tx = {
      id: `tx-budget-${Date.now()}`,
      date,
      title,
      category: 'Budgeting',
      expenseType: category,
      paymentMethod,
      toPaymentMethod: '',
      amount,
      kind: 'budget',
      note: `${category} budget entry`,
      createdAt: new Date().toISOString(),
    };
    commitState(
      (prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
        wallets: applyTransactionDelta(prev.wallets, tx, 1),
        budgets: applyBudgetDelta(prev.budgets, tx, 1),
      }),
      `${category} entry logged.`
    );
  };

  const handleResetDemo = () => {
    const fresh = {
      transactions: INITIAL_TRANSACTIONS,
      monthlyNeeds: INITIAL_MONTHLY_NEEDS,
      budgets: INITIAL_BUDGETS,
      wallets: INITIAL_WALLETS,
    };
    commitState(fresh, 'Indonesian Rupiah sample data restored.');
    setSettingsModalOpen(false);
  };

  const handleClearAllToZero = () => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const zeroState = {
      transactions: [],
      monthlyNeeds: [],
      budgets: BUDGET_CATEGORIES.map((meta) => ({
        id: `budget-${meta.id.toLowerCase()}`,
        category: meta.id,
        allocated: 0,
        spent: 0,
        month: currentMonth,
        color: meta.color,
        note: meta.description,
      })),
      wallets: PAYMENT_METHODS.map((pm) => ({
        id: pm.id,
        name: pm.label,
        balance: 0,
        updatedAt: new Date().toISOString(),
      })),
    };
    commitState(zeroState, 'All balances, transactions, and budgets reset to 0.');
    setSettingsModalOpen(false);
  };

  const toggleTheme = () => {
    setSettings((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const currency = settings.currency || 'IDR';
  const displayName = settings.displayName || 'Personal Account';
  const profileTitle = settings.profileTitle || 'Minimalist Personal Finance';

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#000000] text-[#111827] dark:text-neutral-100 flex flex-col transition-colors duration-200">
      {/* Top Minimalist Header */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#000000]/85 backdrop-blur-md border-b border-gray-200/80 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Profile / Brand Trigger */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            transition={SPRING_SNAPPY}
            onClick={() => setSettingsModalOpen(true)}
            title="Edit profile name & photo"
            className="flex items-center gap-3 shrink-0 text-left rounded-xl pr-2 py-1 hover:bg-gray-100/70 dark:hover:bg-neutral-900/70 transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden bg-gray-900 dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-xs tracking-tight border border-gray-200 dark:border-neutral-700 shrink-0">
              {settings.profilePhoto ? (
                <img
                  src={settings.profilePhoto}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{getInitials(displayName)}</span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold tracking-tight text-gray-900 dark:text-neutral-100 leading-none truncate max-w-[140px] sm:max-w-[170px]">
                {displayName}
              </h1>
              <p className="text-[11px] text-gray-500 dark:text-neutral-400 mt-0.5 hidden xl:block truncate max-w-[170px]">
                {profileTitle}
              </p>
            </div>
          </motion.button>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1 p-1 bg-gray-100/80 dark:bg-[#0D0D0D] border border-transparent dark:border-neutral-800 rounded-xl">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-2.5 xl:px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'text-gray-900 dark:text-black'
                      : 'text-gray-500 hover:text-gray-800 dark:text-neutral-400 dark:hover:text-neutral-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="navTabPill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 bg-white dark:bg-white rounded-lg shadow-xs"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Month Filter */}
            <div className="relative hidden sm:block shrink-0">
              <select
                value={activeMonth}
                onChange={(e) => setActiveMonth(e.target.value)}
                className="appearance-none whitespace-nowrap text-xs font-medium bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-neutral-800 rounded-xl pl-3 pr-8 py-2 text-gray-700 dark:text-neutral-200 hover:border-gray-300 dark:hover:border-neutral-700 focus:outline-none focus:border-gray-900 dark:focus:border-white cursor-pointer"
                aria-label="Filter month"
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {m === 'All' ? 'All Months' : m}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            {/* Dark Mode (#000000) Toggle */}
            <motion.button
              type="button"
              onClick={toggleTheme}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              transition={SPRING_SNAPPY}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to #000000 dark mode'}
              title={isDark ? 'Light Mode' : 'Dark Mode (#000000)'}
              className="p-2 rounded-xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-neutral-800 text-gray-700 dark:text-neutral-200 hover:border-gray-300 dark:hover:border-neutral-700 cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={isDark ? 'sun' : 'moon'}
                  initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.18 }}
                >
                  {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                </motion.div>
              </AnimatePresence>
            </motion.button>

            {/* Export Monthly Report (Excel / PDF) */}
            <SpringButton
              variant="secondary"
              className="px-3 py-2 text-xs"
              title="Export monthly report to Excel or PDF"
              onClick={() => setExportModalOpen(true)}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden xl:inline">Export Report</span>
            </SpringButton>

            {/* Profile & Preferences */}
            <SpringButton
              variant="secondary"
              className="p-2 text-xs"
              title="Profile & Preferences"
              aria-label="Profile & Preferences"
              onClick={() => setSettingsModalOpen(true)}
            >
              <Settings className="w-4 h-4 text-gray-600 dark:text-neutral-300" />
            </SpringButton>

            {/* Primary Add Button */}
            <SpringButton
              variant="primary"
              className="px-3.5 py-2 text-xs"
              onClick={() => {
                setEditingTx(null);
                setTxModalMode('expense');
                setTxModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Entry</span>
            </SpringButton>
          </div>
        </div>

        {/* Mobile/Tablet Nav Strip */}
        <div className="lg:hidden border-t border-gray-100 dark:border-neutral-900 px-3 py-2 flex items-center gap-1 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gray-900 text-white dark:bg-white dark:text-black'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-neutral-400 dark:hover:bg-neutral-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="space-y-8"
            >
              {/* Top KPI Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <InteractiveCard className="p-5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-neutral-400">
                    <span>Net Balance</span>
                    <Wallet className="w-4 h-4 text-gray-400 dark:text-neutral-500" />
                  </div>
                  <div className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-neutral-100 mt-2">
                    <AnimatedMoney value={kpis.totalBalance} currency={currency} />
                  </div>
                  <p className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1">
                    Across 3 payment methods
                  </p>
                </InteractiveCard>

                <InteractiveCard className="p-5" delay={0.04}>
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-neutral-400">
                    <span>Monthly Income</span>
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="text-xl sm:text-2xl font-semibold text-emerald-700 dark:text-emerald-400 mt-2">
                    <AnimatedMoney value={kpis.income} currency={currency} />
                  </div>
                  <p className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1">
                    {activeMonth === 'All' ? 'All recorded inflows' : `Period ${activeMonth}`}
                  </p>
                </InteractiveCard>

                <InteractiveCard className="p-5" delay={0.08}>
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-neutral-400">
                    <span>Total Outflow</span>
                    <TrendingDown className="w-4 h-4 text-rose-500" />
                  </div>
                  <div className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-neutral-100 mt-2">
                    <AnimatedMoney value={kpis.expenses} currency={currency} />
                  </div>
                  <p className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1">
                    Expenses, needs & allocations
                  </p>
                </InteractiveCard>

                <InteractiveCard className="p-5" delay={0.12}>
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-neutral-400">
                    <span>Monthly Budget Used</span>
                    <Layers className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                  </div>
                  <div className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-neutral-100 mt-2">
                    <AnimatedMoney value={kpis.budgetSpent} currency={currency} />
                  </div>
                  <p className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1 font-mono-num">
                    of {formatMoney(kpis.budgetTotal, currency)} target
                  </p>
                </InteractiveCard>
              </div>

              {/* Expense Types Strip */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 tracking-tight uppercase">
                      Expense Types
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">
                      Daily Needs, Hangout, Transport & Transfer breakdown
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <SpringButton
                      variant="ghost"
                      className="px-2.5 py-1 text-xs"
                      onClick={() => setActiveTab('recap')}
                    >
                      1-Year Recap <ArrowRight className="w-3.5 h-3.5" />
                    </SpringButton>
                    <SpringButton
                      variant="ghost"
                      className="px-2.5 py-1 text-xs"
                      onClick={() => setActiveTab('charts')}
                    >
                      View Charts <ArrowRight className="w-3.5 h-3.5" />
                    </SpringButton>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {EXPENSE_TYPES.map((type, idx) => {
                    const Icon = EXPENSE_TYPE_ICONS[type.id] || ShoppingBag;
                    const spent = expenseTypeTotals.totals[type.id] || 0;
                    const count = expenseTypeTotals.counts[type.id] || 0;
                    return (
                      <InteractiveCard
                        key={type.id}
                        delay={idx * 0.04}
                        onClick={() => {
                          setEditingTx(null);
                          setTxModalMode('expense');
                          setTxModalOpen(true);
                        }}
                        className="p-4 cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <div
                            style={{
                              backgroundColor: isDark ? '#141414' : type.softBg,
                              color: isDark ? type.darkColor : type.color,
                            }}
                            className="w-9 h-9 rounded-xl flex items-center justify-center border border-transparent dark:border-neutral-800"
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-[11px] font-mono-num text-gray-400 dark:text-neutral-500">
                            {count} {count === 1 ? 'entry' : 'entries'}
                          </span>
                        </div>
                        <div className="mt-3.5">
                          <div className="text-xs font-medium text-gray-500 dark:text-neutral-400">
                            {type.label}
                          </div>
                          <div className="text-lg font-semibold text-gray-900 dark:text-neutral-100 mt-0.5">
                            <AnimatedMoney value={spent} currency={currency} />
                          </div>
                        </div>
                      </InteractiveCard>
                    );
                  })}
                </div>
              </section>

              {/* Payment Methods */}
              <PaymentMethodsPanel
                wallets={state.wallets}
                transactions={monthTransactions}
                currency={currency}
                selectedMethod={selectedMethodFilter}
                onSelectMethod={setSelectedMethodFilter}
                onQuickAction={(mode) => {
                  setEditingTx(null);
                  setTxModalMode(mode);
                  setTxModalOpen(true);
                }}
              />

              {/* Charts Preview */}
              <ChartsSection
                transactions={state.transactions}
                budgets={state.budgets}
                wallets={state.wallets}
                currency={currency}
                activeMonth={activeMonth}
                isDark={isDark}
              />

              {/* Recent History */}
              <HistoryTable
                transactions={monthTransactions}
                currency={currency}
                selectedMethodFilter={selectedMethodFilter}
                onSelectMethodFilter={setSelectedMethodFilter}
                onEdit={(tx) => {
                  setEditingTx(tx);
                  setTxModalOpen(true);
                }}
                onDelete={handleDeleteTransaction}
                onOpenExport={() => setExportModalOpen(true)}
              />
            </motion.div>
          )}

          {activeTab === 'needs' && (
            <motion.div
              key="needs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <MonthlyNeedsPanel
                monthlyNeeds={state.monthlyNeeds}
                currency={currency}
                onTogglePaid={handleToggleMonthlyNeed}
                onAddNeed={handleAddMonthlyNeed}
                onDeleteNeed={handleDeleteMonthlyNeed}
              />
            </motion.div>
          )}

          {activeTab === 'budgeting' && (
            <motion.div
              key="budgeting"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <MonthlyBudgetingPanel
                budgets={state.budgets}
                currency={currency}
                isDark={isDark}
                onUpdateTarget={handleUpdateBudgetTarget}
                onLogBudgetSpend={handleLogBudgetSpend}
              />
            </motion.div>
          )}

          {activeTab === 'charts' && (
            <motion.div
              key="charts"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <ChartsSection
                transactions={state.transactions}
                budgets={state.budgets}
                wallets={state.wallets}
                currency={currency}
                activeMonth={activeMonth}
                isDark={isDark}
              />
            </motion.div>
          )}

          {activeTab === 'recap' && (
            <motion.div
              key="recap"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <YearlyRecapPanel
                transactions={state.transactions}
                currency={currency}
                isDark={isDark}
                onJumpToMonth={(monthKey) => {
                  setActiveMonth(monthKey);
                  setActiveTab('history');
                }}
              />
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <HistoryTable
                transactions={monthTransactions}
                currency={currency}
                selectedMethodFilter={selectedMethodFilter}
                onSelectMethodFilter={setSelectedMethodFilter}
                onEdit={(tx) => {
                  setEditingTx(tx);
                  setTxModalOpen(true);
                }}
                onDelete={handleDeleteTransaction}
                onOpenExport={() => setExportModalOpen(true)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modals & Toasts */}
      <TransactionModal
        open={txModalOpen}
        initialMode={txModalMode}
        editingTx={editingTx}
        isDark={isDark}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      <SettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        settings={settings}
        onUpdateSettings={(next) => setSettings(next)}
        onResetDemo={handleResetDemo}
        onClearAllToZero={handleClearAllToZero}
        onSaved={(msg) => pushToast(msg)}
      />

      <ExportReportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        availableMonths={availableMonths}
        activeMonth={activeMonth}
        state={state}
        settings={settings}
        onExported={(msg) => pushToast(msg)}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
