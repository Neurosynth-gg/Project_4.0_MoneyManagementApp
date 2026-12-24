import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BUDGET_CATEGORIES,
  EXPENSE_TYPES,
  PAYMENT_METHODS,
  formatMoney,
} from '../constants/finance';

export function formatPeriodLabel(monthKey) {
  if (!monthKey || monthKey === 'All') return 'All Months';
  const [year, month] = monthKey.split('-');
  const d = new Date(Number(year), Number(month) - 1, 1);
  if (isNaN(d.getTime())) return monthKey;
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function buildMonthlyReportData({ monthKey, state, settings }) {
  const currency = settings.currency || 'IDR';
  const periodLabel = formatPeriodLabel(monthKey);
  const transactions = (
    monthKey === 'All'
      ? state.transactions
      : state.transactions.filter((t) => String(t.date || '').startsWith(monthKey))
  )
    .slice()
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const netBalance = state.wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);

  let totalIncome = 0;
  let totalOutflow = 0;
  transactions.forEach((tx) => {
    const amt = Number(tx.amount) || 0;
    if (tx.kind === 'income') totalIncome += amt;
    else if (tx.kind !== 'internal_transfer') totalOutflow += amt;
  });
  const netCashflow = totalIncome - totalOutflow;

  // Expense Types
  const expenseMap = {};
  const expenseCounts = {};
  EXPENSE_TYPES.forEach((t) => {
    expenseMap[t.id] = 0;
    expenseCounts[t.id] = 0;
  });
  transactions.forEach((tx) => {
    if (tx.kind === 'expense' && expenseMap[tx.expenseType] !== undefined) {
      expenseMap[tx.expenseType] += Number(tx.amount) || 0;
      expenseCounts[tx.expenseType] += 1;
    }
  });
  const totalCoreExpense = Object.values(expenseMap).reduce((a, b) => a + b, 0);
  const expenseTypes = EXPENSE_TYPES.map((t) => ({
    label: t.label,
    entries: expenseCounts[t.id],
    amount: expenseMap[t.id],
    sharePct: totalCoreExpense > 0 ? Math.round((expenseMap[t.id] / totalCoreExpense) * 100) : 0,
  }));

  // Payment Methods
  const paymentMethods = PAYMENT_METHODS.map((pm) => {
    const wallet = state.wallets.find((w) => w.id === pm.id) || { balance: 0 };
    let inflow = 0;
    let outflow = 0;
    transactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      if (tx.kind === 'income' && tx.paymentMethod === pm.id) inflow += amt;
      else if (tx.kind === 'internal_transfer') {
        if (tx.paymentMethod === pm.id) outflow += amt;
        if (tx.toPaymentMethod === pm.id) inflow += amt;
      } else if (tx.paymentMethod === pm.id) {
        outflow += amt;
      }
    });
    return {
      label: pm.label,
      balance: Number(wallet.balance) || 0,
      inflow,
      outflow,
    };
  });

  // Budgets
  const budgets = BUDGET_CATEGORIES.map((meta) => {
    const b = state.budgets.find((item) => item.category === meta.id) || {
      allocated: 0,
      spent: 0,
      note: meta.description,
    };
    const allocated = Number(b.allocated) || 0;
    const spent = Number(b.spent) || 0;
    return {
      category: meta.label,
      allocated,
      spent,
      remaining: allocated - spent,
      pct: allocated > 0 ? Math.round((spent / allocated) * 100) : 0,
      note: b.note || '',
    };
  });

  // Monthly Needs
  const monthlyNeeds = (state.monthlyNeeds || []).map((n) => ({
    title: n.title,
    dueDay: n.dueDay,
    paymentMethod: n.paymentMethod,
    amount: Number(n.amount) || 0,
    status: n.isPaid ? 'Paid' : 'Pending',
    note: n.note || '',
  }));

  return {
    ownerName: settings.displayName || 'Personal Account',
    currency,
    monthKey,
    periodLabel,
    generatedAt: new Date().toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
    netBalance,
    totalIncome,
    totalOutflow,
    netCashflow,
    transactions,
    expenseTypes,
    paymentMethods,
    budgets,
    monthlyNeeds,
  };
}

function toFileSlug(name) {
  const cleaned = String(name || 'account')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'account';
}

export function exportMonthlyExcel({ monthKey, state, settings }) {
  const report = buildMonthlyReportData({ monthKey, state, settings });
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const summaryRows = [
    [`${report.ownerName.toUpperCase()} — MONTHLY FINANCIAL REPORT`],
    ['Account Owner', report.ownerName],
    ['Report Period', report.periodLabel],
    ['Currency', report.currency],
    ['Generated At', report.generatedAt],
    [],
    ['KEY METRICS', 'Amount'],
    ['Current Net Balance', report.netBalance],
    ['Period Income', report.totalIncome],
    ['Period Outflow', report.totalOutflow],
    ['Net Cashflow', report.netCashflow],
    [],
    ['EXPENSE TYPES BREAKDOWN', 'Entries', 'Amount', 'Share (%)'],
    ...report.expenseTypes.map((e) => [e.label, e.entries, e.amount, `${e.sharePct}%`]),
    [],
    ['PAYMENT METHODS', 'Current Balance', 'Period Inflow', 'Period Outflow'],
    ...report.paymentMethods.map((p) => [p.label, p.balance, p.inflow, p.outflow]),
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 28 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

  // Sheet 2: Transactions
  const txRows = [
    ['Date', 'Title', 'Kind', 'Category', 'Expense Type', 'Payment Method', 'To Method', 'Amount', 'Note'],
    ...report.transactions.map((t) => [
      t.date || '',
      t.title || '',
      t.kind || '',
      t.category || '',
      t.expenseType || '',
      t.paymentMethod || '',
      t.toPaymentMethod || '',
      Number(t.amount) || 0,
      t.note || '',
    ]),
  ];
  const txSheet = XLSX.utils.aoa_to_sheet(txRows);
  txSheet['!cols'] = [
    { wch: 12 },
    { wch: 28 },
    { wch: 16 },
    { wch: 15 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, txSheet, 'Transactions');

  // Sheet 3: Monthly Needs
  const needsRows = [
    ['Bill / Obligation', 'Due Day', 'Payment Method', 'Amount', 'Status', 'Note'],
    ...report.monthlyNeeds.map((n) => [
      n.title,
      `Day ${n.dueDay}`,
      n.paymentMethod,
      n.amount,
      n.status,
      n.note,
    ]),
  ];
  const needsSheet = XLSX.utils.aoa_to_sheet(needsRows);
  needsSheet['!cols'] = [
    { wch: 28 },
    { wch: 10 },
    { wch: 16 },
    { wch: 16 },
    { wch: 12 },
    { wch: 28 },
  ];
  XLSX.utils.book_append_sheet(wb, needsSheet, 'Monthly Needs');

  // Sheet 4: Budgeting
  const budgetRows = [
    ['Category', 'Monthly Target', 'Spent / Allocated', 'Remaining', 'Utilization (%)', 'Note'],
    ...report.budgets.map((b) => [
      b.category,
      b.allocated,
      b.spent,
      b.remaining,
      `${b.pct}%`,
      b.note,
    ]),
  ];
  const budgetSheet = XLSX.utils.aoa_to_sheet(budgetRows);
  budgetSheet['!cols'] = [
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 15 },
    { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, budgetSheet, 'Monthly Budgeting');

  const ownerSlug = toFileSlug(report.ownerName);
  const fileSlug = monthKey === 'All' ? 'all-months' : monthKey;
  XLSX.writeFile(wb, `${ownerSlug}-financial-report-${fileSlug}.xlsx`);
}

export function exportMonthlyPdf({ monthKey, state, settings }) {
  const report = buildMonthlyReportData({ monthKey, state, settings });
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;

  // Minimalist Header Banner
  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`${report.ownerName.toUpperCase()} — FINANCIAL REPORT`, margin, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(209, 213, 219);
  doc.text(`Account: ${report.ownerName}   |   Period: ${report.periodLabel}`, margin, 58);
  doc.text(`Generated: ${report.generatedAt}`, margin, 72);

  // Summary KPIs
  let cursorY = 110;
  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Executive Summary', margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 8,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 7, textColor: [17, 24, 39], lineColor: [229, 231, 235] },
    headStyles: { fillColor: [243, 244, 246], textColor: [17, 24, 39], fontStyle: 'bold' },
    head: [['Net Balance', 'Period Income', 'Period Outflow', 'Net Cashflow']],
    body: [
      [
        formatMoney(report.netBalance, report.currency),
        formatMoney(report.totalIncome, report.currency),
        formatMoney(report.totalOutflow, report.currency),
        `${report.netCashflow >= 0 ? '+' : ''}${formatMoney(report.netCashflow, report.currency)}`,
      ],
    ],
  });

  // Expense Types & Payment Methods
  cursorY = doc.lastAutoTable.finalY + 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Expense Types & Payment Methods', margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 8,
    margin: { left: margin, right: margin },
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 6, textColor: [31, 41, 55] },
    headStyles: { fillColor: [17, 24, 39], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Expense Type', 'Entries', 'Total Spent', 'Share']],
    body: report.expenseTypes.map((e) => [
      e.label,
      String(e.entries),
      formatMoney(e.amount, report.currency),
      `${e.sharePct}%`,
    ]),
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 12,
    margin: { left: margin, right: margin },
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 6, textColor: [31, 41, 55] },
    headStyles: { fillColor: [17, 24, 39], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Payment Method', 'Current Balance', 'Period Inflow', 'Period Outflow']],
    body: report.paymentMethods.map((p) => [
      p.label,
      formatMoney(p.balance, report.currency),
      formatMoney(p.inflow, report.currency),
      formatMoney(p.outflow, report.currency),
    ]),
  });

  // Monthly Budgeting
  cursorY = doc.lastAutoTable.finalY + 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Monthly Budgeting', margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 8,
    margin: { left: margin, right: margin },
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 6, textColor: [31, 41, 55] },
    headStyles: { fillColor: [17, 24, 39], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Category', 'Target', 'Spent / Allocated', 'Remaining', 'Used']],
    body: report.budgets.map((b) => [
      b.category,
      formatMoney(b.allocated, report.currency),
      formatMoney(b.spent, report.currency),
      formatMoney(b.remaining, report.currency),
      `${b.pct}%`,
    ]),
  });

  // Monthly Needs
  cursorY = doc.lastAutoTable.finalY + 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Monthly Needs', margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 8,
    margin: { left: margin, right: margin },
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 6, textColor: [31, 41, 55] },
    headStyles: { fillColor: [17, 24, 39], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Obligation', 'Due Day', 'Payment Method', 'Amount', 'Status']],
    body:
      report.monthlyNeeds.length > 0
        ? report.monthlyNeeds.map((n) => [
            n.title,
            `Day ${n.dueDay}`,
            n.paymentMethod,
            formatMoney(n.amount, report.currency),
            n.status,
          ])
        : [['No monthly needs recorded', '-', '-', '-', '-']],
  });

  // Transactions Ledger
  cursorY = doc.lastAutoTable.finalY + 20;
  if (cursorY > 700) {
    doc.addPage();
    cursorY = 48;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Transaction Ledger (${report.transactions.length} entries)`, margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 8,
    margin: { left: margin, right: margin },
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 5.5, textColor: [31, 41, 55] },
    headStyles: { fillColor: [17, 24, 39], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Date', 'Title', 'Type', 'Method', 'Amount']],
    body:
      report.transactions.length > 0
        ? report.transactions.map((t) => {
            const sign = t.kind === 'income' ? '+' : t.kind === 'internal_transfer' ? '' : '-';
            const typeText =
              t.kind === 'income'
                ? 'Income'
                : t.kind === 'internal_transfer'
                  ? `${t.paymentMethod} -> ${t.toPaymentMethod}`
                  : t.expenseType || t.category;
            return [
              t.date || '',
              t.title || '',
              typeText,
              t.paymentMethod || '',
              `${sign}${formatMoney(t.amount, report.currency)}`,
            ];
          })
        : [['-', 'No transactions for this period', '-', '-', '-']],
  });

  // Page numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text(
      `${report.ownerName}  •  Financial Report  •  Page ${i} of ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 22,
      { align: 'center' }
    );
  }

  const ownerSlug = toFileSlug(report.ownerName);
  const fileSlug = monthKey === 'All' ? 'all-months' : monthKey;
  doc.save(`${ownerSlug}-financial-report-${fileSlug}.pdf`);
}
