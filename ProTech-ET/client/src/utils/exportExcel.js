import * as XLSX from 'xlsx';
import { formatDate, getMonthName, formatCurrency } from './formatCurrency';

const autoWidth = (ws, data) => {
  const colWidths = data[0]?.map((_, ci) =>
    Math.max(...data.map((row) => String(row[ci] ?? '').length), 10)
  ) || [];
  ws['!cols'] = colWidths.map((w) => ({ wch: Math.min(w + 2, 40) }));
};

export const exportTransactionsExcel = (transactions, filters = {}) => {
  const headers = ['Date', 'Type', 'Category', 'Description', 'Amount', 'Tags'];
  const rows = transactions.map((tx) => [
    formatDate(tx.date),
    tx.type === 'income' ? 'Income' : 'Expense',
    tx.category,
    tx.description || '',
    tx.amount,
    (tx.tags || []).join(', '),
  ]);

  const data = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(data);
  autoWidth(ws, data);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Transactions');

  const filename = `ProTechET_Transactions_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, filename);
};

export const exportMonthlyReportExcel = (reportData, month, year) => {
  const { summary, transactions, budgets } = reportData;
  const monthName = getMonthName(month);
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const summaryData = [
    ['ProTech ET — Monthly Report'],
    [`${monthName} ${year}`],
    [],
    ['Metric', 'Value'],
    ['Total Income', summary?.totalIncome || 0],
    ['Total Expenses', summary?.totalExpense || 0],
    ['Net Balance', summary?.balance || 0],
    ['Savings Rate (%)', summary?.savingsRate || 0],
  ];
  const wsSum = XLSX.utils.aoa_to_sheet(summaryData);
  wsSum['!cols'] = [{ wch: 25 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, wsSum, 'Summary');

  // Sheet 2: Transactions
  const txHeaders = ['Date', 'Type', 'Category', 'Description', 'Amount', 'Tags'];
  const txRows = (transactions || []).map((tx) => [
    formatDate(tx.date),
    tx.type === 'income' ? 'Income' : 'Expense',
    tx.category,
    tx.description || '',
    tx.amount,
    (tx.tags || []).join(', '),
  ]);
  const txData = [txHeaders, ...txRows];
  const wsTx = XLSX.utils.aoa_to_sheet(txData);
  autoWidth(wsTx, txData);
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transactions');

  // Sheet 3: Categories
  const catHeaders = ['Category', 'Budget Limit', 'Amount Spent', 'Remaining', '% Used'];
  const catRows = (summary?.categoryBreakdown || []).map((item) => {
    const budget = budgets?.find((b) => b.category === item.category);
    const pct = budget ? ((item.amount / budget.limit) * 100).toFixed(1) : 'N/A';
    const remaining = budget ? budget.limit - item.amount : 'N/A';
    return [item.category, budget?.limit || 'No budget', item.amount, remaining, pct];
  });
  const catData = [catHeaders, ...catRows];
  const wsCat = XLSX.utils.aoa_to_sheet(catData);
  autoWidth(wsCat, catData);
  XLSX.utils.book_append_sheet(wb, wsCat, 'Categories');

  XLSX.writeFile(wb, `ProTechET_Report_${monthName}_${year}.xlsx`);
};
