export const EXPENSE_TYPES = [
  {
    id: 'Daily Needs',
    label: 'Daily Needs',
    description: 'Meals, coffee, groceries & daily essentials',
    color: '#111827',
    darkColor: '#F5F5F5',
    softBg: '#F3F4F6',
    dot: 'bg-gray-900 dark:bg-neutral-100',
  },
  {
    id: 'Hangout',
    label: 'Hangout',
    description: 'Dining out, cafes, social gatherings',
    color: '#4F46E5',
    darkColor: '#818CF8',
    softBg: '#EEF2FF',
    dot: 'bg-indigo-600 dark:bg-indigo-400',
  },
  {
    id: 'Transport',
    label: 'Transport',
    description: 'Commute, fuel, ride-hailing, parking',
    color: '#0D9488',
    darkColor: '#2DD4BF',
    softBg: '#F0FDFA',
    dot: 'bg-teal-600 dark:bg-teal-400',
  },
  {
    id: 'Transfer',
    label: 'Transfer',
    description: 'Peer transfers, family support & internal moves',
    color: '#D97706',
    darkColor: '#FBBF24',
    softBg: '#FFFBEB',
    dot: 'bg-amber-600 dark:bg-amber-400',
  },
];

export const PAYMENT_METHODS = [
  {
    id: 'Cash',
    label: 'Cash',
    subtitle: 'Physical wallet',
    accent: '#111827',
    darkAccent: '#F5F5F5',
  },
  {
    id: 'E-Wallet',
    label: 'E-Wallet',
    subtitle: 'Digital & QR payments',
    accent: '#2563EB',
    darkAccent: '#60A5FA',
  },
  {
    id: 'Bank Account',
    label: 'Bank Account',
    subtitle: 'Checking & debit card',
    accent: '#059669',
    darkAccent: '#34D399',
  },
];

export const BUDGET_CATEGORIES = [
  {
    id: 'Saving',
    label: 'Saving',
    description: 'Emergency fund & liquid reserves',
    color: '#059669',
    track: '#ECFDF5',
  },
  {
    id: 'Investment',
    label: 'Investment',
    description: 'Index funds, stocks & long-term assets',
    color: '#2563EB',
    track: '#EFF6FF',
  },
  {
    id: 'Book',
    label: 'Book',
    description: 'Books, courses & personal learning',
    color: '#D97706',
    track: '#FFFBEB',
  },
  {
    id: 'Entertainment',
    label: 'Entertainment',
    description: 'Streaming, games, cinema & hobbies',
    color: '#7C3AED',
    track: '#F5F3FF',
  },
];

export const CURRENCIES = [
  { code: 'IDR', symbol: 'Rp', locale: 'id-ID', label: 'IDR (Rp)' },
  { code: 'USD', symbol: '$', locale: 'en-US', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', locale: 'en-IE', label: 'EUR (€)' },
  { code: 'SGD', symbol: 'S$', locale: 'en-SG', label: 'SGD (S$)' },
  { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
];

export const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatMoney(amount, currencyCode = 'IDR') {
  const value = Number(amount) || 0;
  const currency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  try {
    return new Intl.NumberFormat(currency.locale, {
      style: 'currency',
      currency: currency.code,
      maximumFractionDigits: currency.code === 'IDR' ? 0 : 2,
      minimumFractionDigits: currency.code === 'IDR' ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency.symbol} ${Math.round(value)}`;
  }
}

export function formatCompactMoney(amount, currencyCode = 'IDR') {
  const value = Number(amount) || 0;
  if (currencyCode === 'IDR') {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 1_000_000_000) {
      return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
    }
    if (abs >= 1_000_000) {
      return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    }
    if (abs >= 1_000) {
      return `${sign}Rp ${Math.round(abs / 1_000)}K`;
    }
    return `${sign}Rp ${Math.round(abs)}`;
  }

  const currency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  try {
    return new Intl.NumberFormat(currency.locale, {
      style: 'currency',
      currency: currency.code,
      notation: Math.abs(value) >= 10000 ? 'compact' : 'standard',
      maximumFractionDigits: 1,
    }).format(value);
  } catch {
    return `${currency.symbol}${value}`;
  }
}

export function getMonthKey(dateStr) {
  if (!dateStr) return new Date().toISOString().slice(0, 7);
  return String(dateStr).slice(0, 7);
}
