import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FileSpreadsheet, FileText, ChevronDown, Download } from 'lucide-react';
import { formatMoney } from '../constants/finance';
import {
  buildMonthlyReportData,
  exportMonthlyExcel,
  exportMonthlyPdf,
  formatPeriodLabel,
} from '../services/reportExport';
import { ModalShell, SpringButton } from './MotionPrimitives';

function ExportReportBody({ availableMonths, activeMonth, state, settings, onExported, onClose }) {
  const [selectedMonth, setSelectedMonth] = useState(activeMonth || availableMonths[0] || 'All');

  const preview = useMemo(
    () => buildMonthlyReportData({ monthKey: selectedMonth, state, settings }),
    [selectedMonth, state, settings]
  );

  const handleExcel = () => {
    exportMonthlyExcel({ monthKey: selectedMonth, state, settings });
    if (onExported) {
      onExported(`Excel report downloaded for ${preview.periodLabel}.`);
    }
    onClose();
  };

  const handlePdf = () => {
    exportMonthlyPdf({ monthKey: selectedMonth, state, settings });
    if (onExported) {
      onExported(`PDF report downloaded for ${preview.periodLabel}.`);
    }
    onClose();
  };

  return (
    <div className="space-y-5">
      {/* Month Picker */}
      <div>
        <label className="block text-xs font-semibold text-gray-800 dark:text-neutral-200 uppercase tracking-wider mb-2">
          Select Report Period
        </label>
        <div className="relative">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Select month for export"
            className="w-full appearance-none text-sm font-medium bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl pl-3.5 pr-10 py-2.5 text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white cursor-pointer"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m === 'All' ? 'All Months (Complete History)' : `${formatPeriodLabel(m)} (${m})`}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-gray-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Period Summary Preview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-gray-50 dark:bg-[#111111] border border-gray-200/80 dark:border-neutral-800">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-neutral-500">
            Entries
          </div>
          <div className="text-sm font-semibold font-mono-num text-gray-900 dark:text-neutral-100 mt-0.5">
            {preview.transactions.length}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-neutral-500">
            Income
          </div>
          <div className="text-sm font-semibold font-mono-num text-emerald-600 dark:text-emerald-400 mt-0.5">
            {formatMoney(preview.totalIncome, preview.currency)}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-neutral-500">
            Outflow
          </div>
          <div className="text-sm font-semibold font-mono-num text-gray-900 dark:text-neutral-100 mt-0.5">
            {formatMoney(preview.totalOutflow, preview.currency)}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-neutral-500">
            Net Cashflow
          </div>
          <div
            className={`text-sm font-semibold font-mono-num mt-0.5 ${
              preview.netCashflow >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {preview.netCashflow >= 0 ? '+' : ''}
            {formatMoney(preview.netCashflow, preview.currency)}
          </div>
        </div>
      </div>

      {/* Format Choices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <motion.button
          type="button"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleExcel}
          className="text-left p-4 rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] hover:border-emerald-500 dark:hover:border-emerald-500 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <Download className="w-4 h-4 text-gray-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
              Export as Excel (.xlsx)
            </div>
            <p className="text-[11px] text-gray-500 dark:text-neutral-400 mt-1 leading-relaxed">
              4 structured sheets: Summary, Transactions, Monthly Needs, and Budgeting.
            </p>
          </div>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={handlePdf}
          className="text-left p-4 rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] hover:border-gray-900 dark:hover:border-white transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-neutral-900 text-gray-900 dark:text-neutral-100 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <Download className="w-4 h-4 text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-gray-900 dark:text-neutral-100">
              Export as PDF (.pdf)
            </div>
            <p className="text-[11px] text-gray-500 dark:text-neutral-400 mt-1 leading-relaxed">
              Clean printable statement with executive summary, budgets, and ledger.
            </p>
          </div>
        </motion.button>
      </div>

      <div className="flex justify-end pt-1">
        <SpringButton variant="secondary" className="px-4 py-2 text-xs" onClick={onClose}>
          Close
        </SpringButton>
      </div>
    </div>
  );
}

export function ExportReportModal({
  open,
  onClose,
  availableMonths,
  activeMonth,
  state,
  settings,
  onExported,
}) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Export Monthly Report"
      subtitle="Download your financial summary and transaction ledger in Excel or PDF"
      maxWidth="max-w-xl"
    >
      <ExportReportBody
        key={`${open}-${activeMonth}`}
        availableMonths={availableMonths}
        activeMonth={activeMonth}
        state={state}
        settings={settings}
        onExported={onExported}
        onClose={onClose}
      />
    </ModalShell>
  );
}
