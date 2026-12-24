import { motion } from 'framer-motion';
import { Banknote, Landmark, Smartphone, ArrowUpRight, ArrowDownLeft, ArrowLeftRight } from 'lucide-react';
import { PAYMENT_METHODS, formatMoney } from '../constants/finance';
import { AnimatedMoney, InteractiveCard, SpringButton } from './MotionPrimitives';

const METHOD_ICONS = {
  Cash: Banknote,
  'E-Wallet': Smartphone,
  'Bank Account': Landmark,
};

export function PaymentMethodsPanel({
  wallets,
  transactions,
  currency,
  selectedMethod,
  onSelectMethod,
  onQuickAction,
}) {
  const getStats = (methodId) => {
    let inflow = 0;
    let outflow = 0;
    transactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      if (tx.kind === 'income' && tx.paymentMethod === methodId) {
        inflow += amt;
      } else if (tx.kind === 'internal_transfer') {
        if (tx.paymentMethod === methodId) outflow += amt;
        if (tx.toPaymentMethod === methodId) inflow += amt;
      } else if (tx.paymentMethod === methodId) {
        outflow += amt;
      }
    });
    return { inflow, outflow };
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 tracking-tight uppercase">
            Payment Methods
          </h2>
          <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">
            Live balances across Cash, E-Wallet, and Bank Account. Click a card to filter activity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SpringButton
            variant="secondary"
            className="px-3 py-1.5 text-xs"
            onClick={() => onQuickAction('income')}
          >
            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Add Income
          </SpringButton>
          <SpringButton
            variant="secondary"
            className="px-3 py-1.5 text-xs"
            onClick={() => onQuickAction('internal_transfer')}
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Move Funds
          </SpringButton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PAYMENT_METHODS.map((method, idx) => {
          const wallet = wallets.find((w) => w.id === method.id) || { id: method.id, balance: 0 };
          const Icon = METHOD_ICONS[method.id] || Banknote;
          const stats = getStats(method.id);
          const isSelected = selectedMethod === method.id;

          return (
            <InteractiveCard
              key={method.id}
              delay={idx * 0.05}
              onClick={() => onSelectMethod(isSelected ? 'All' : method.id)}
              className={`p-5 cursor-pointer relative overflow-hidden ${
                isSelected ? 'ring-2 ring-gray-900 dark:ring-white border-gray-900 dark:border-white' : ''
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <motion.div
                    whileHover={{ rotate: -6, scale: 1.06 }}
                    className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-[#141414] border border-gray-200/70 dark:border-neutral-800 flex items-center justify-center text-gray-800 dark:text-neutral-200"
                  >
                    <Icon className="w-4 h-4" />
                  </motion.div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
                        {method.label}
                      </h3>
                      {isSelected && (
                        <motion.span
                          initial={{ scale: 0.7, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-gray-900 dark:bg-white text-white dark:text-black"
                        >
                          Filtered
                        </motion.span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-neutral-400">
                      {method.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <span className="text-[11px] font-medium text-gray-400 dark:text-neutral-500 uppercase tracking-wider">
                  Current Balance
                </span>
                <div className="text-2xl font-semibold text-gray-900 dark:text-neutral-100 tracking-tight mt-0.5">
                  <AnimatedMoney value={wallet.balance} currency={currency} />
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-gray-100 dark:border-neutral-800 flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                  <ArrowDownLeft className="w-3 h-3" />
                  In: <span className="font-mono-num">{formatMoney(stats.inflow, currency)}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-gray-600 dark:text-neutral-400 font-medium">
                  <ArrowUpRight className="w-3 h-3 text-rose-500" />
                  Out: <span className="font-mono-num">{formatMoney(stats.outflow, currency)}</span>
                </span>
              </div>
            </InteractiveCard>
          );
        })}
      </div>
    </section>
  );
}
