import { useState, useEffect, useCallback } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell,
} from 'recharts';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { getSummary, getTransactions } from '../../services/transactionService';
import { getBudgets } from '../../services/budgetService';
import { formatCurrency, formatDate, MONTHS } from '../../utils/formatCurrency';
import { exportMonthlyReportPDF } from '../../utils/exportPDF';
import { exportMonthlyReportExcel } from '../../utils/exportExcel';

const COLORS = ['#4F46E5','#06B6D4','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6'];

const TABS = ['Overview', 'Categories', 'Monthly Report'];

const Reports = () => {
  const { user } = useAuth();
  const currency = user?.currency || 'USD';
  const now = new Date();

  const [activeTab, setActiveTab] = useState('Overview');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [overviewYear, setOverviewYear] = useState(now.getFullYear());

  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryRes, txRes, budgetsRes] = await Promise.all([
        getSummary(month, year),
        getTransactions({ page: 1, limit: 500, sortBy: 'date', sortOrder: 'asc' }),
        getBudgets(month, year),
      ]);
      setSummary(summaryRes.data);
      setTransactions(txRes.data.transactions);
      setBudgets(budgetsRes.data);
    } catch {
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Group transactions by week
  const groupByWeek = (txs, m, y) => {
    const weeks = { 'Week 1 (1-7)': [], 'Week 2 (8-14)': [], 'Week 3 (15-21)': [], 'Week 4 (22+)': [] };
    txs.forEach((tx) => {
      const d = new Date(tx.date).getDate();
      if (d <= 7) weeks['Week 1 (1-7)'].push(tx);
      else if (d <= 14) weeks['Week 2 (8-14)'].push(tx);
      else if (d <= 21) weeks['Week 3 (15-21)'].push(tx);
      else weeks['Week 4 (22+)'].push(tx);
    });
    return weeks;
  };

  const weeklyGroups = groupByWeek(transactions);

  const handleDownloadPDF = () => {
    exportMonthlyReportPDF({ summary, transactions, budgets }, month, year, user?.name, currency);
  };
  const handleDownloadExcel = () => {
    exportMonthlyReportExcel({ summary, transactions, budgets }, month, year);
  };

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg text-xs">
          <p className="font-semibold text-gray-700 dark:text-gray-200 mb-1">{label}</p>
          {payload.map((p) => (
            <p key={p.name} style={{ color: p.stroke || p.fill }}>
              {p.name}: {formatCurrency(p.value, currency)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Analytics & Reports</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Financial insights and trends</p>
        </div>
        <div className="flex gap-2">
          {activeTab !== 'Overview' && (
            <>
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))}
                className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <select value={year} onChange={(e) => setYear(Number(e.target.value))}
                className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </>
          )}
          {activeTab === 'Overview' && (
            <select value={overviewYear} onChange={(e) => setOverviewYear(Number(e.target.value))}
              className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
              activeTab === tab
                ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-8 text-center border border-gray-100 dark:border-gray-700">
          <div className="inline-block w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-3 text-gray-500 dark:text-gray-400 text-sm">Loading data...</p>
        </div>
      ) : (
        <>
          {/* Overview Tab */}
          {activeTab === 'Overview' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Income vs Expenses — Last 12 Months</h3>
                {summary?.monthlyTrend?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={320}>
                    <LineChart data={summary.monthlyTrend} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
                        tickFormatter={(v) => `${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                      <Line type="monotone" dataKey="expense" name="Expense" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-48 text-gray-400 dark:text-gray-500 text-sm">No trend data available</div>
                )}
              </div>
              {/* Summary stats */}
              {summary && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Total Income', value: formatCurrency(summary.totalIncome, currency), color: 'text-green-600' },
                    { label: 'Total Expenses', value: formatCurrency(summary.totalExpense, currency), color: 'text-red-600' },
                    { label: 'Savings Rate', value: `${summary.savingsRate}%`, color: 'text-indigo-600' },
                  ].map((s) => (
                    <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 text-center">
                      <p className="text-sm text-gray-500 dark:text-gray-400">{s.label}</p>
                      <p className={`text-2xl font-bold ${s.color} mt-1`}>{s.value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Categories Tab */}
          {activeTab === 'Categories' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Top Spending Categories</h3>
                  {summary?.categoryBreakdown?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={summary.categoryBreakdown.slice(0, 8)} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
                          tickFormatter={(v) => `${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
                        <YAxis type="category" dataKey="category" tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} width={80} />
                        <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                        <Bar dataKey="amount" fill="#4F46E5" radius={[0, 4, 4, 0]} maxBarSize={30} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-48 text-gray-400 dark:text-gray-500 text-sm">No expense data</div>
                  )}
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Expense Distribution</h3>
                  {summary?.categoryBreakdown?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={summary.categoryBreakdown}
                          dataKey="amount"
                          nameKey="category"
                          cx="50%"
                          cy="45%"
                          outerRadius={90}
                          innerRadius={50}
                          paddingAngle={3}
                          label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}
                          labelLine={false}
                        >
                          {summary.categoryBreakdown.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-48 text-gray-400 dark:text-gray-500 text-sm">No data</div>
                  )}
                </div>
              </div>

              {/* Category + Budget Table */}
              {summary?.categoryBreakdown?.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-700/50">
                        <tr>
                          {['Category','Budget Limit','Amount Spent','Remaining','% Used'].map((h) => (
                            <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
                        {summary.categoryBreakdown.map((item) => {
                          const budget = budgets.find((b) => b.category === item.category);
                          const pct = budget ? ((item.amount / budget.limit) * 100).toFixed(0) : 'N/A';
                          const remaining = budget ? budget.limit - item.amount : null;
                          return (
                            <tr key={item.category} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                              <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-200">{item.category}</td>
                              <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{budget ? formatCurrency(budget.limit, currency) : '—'}</td>
                              <td className="px-4 py-3 font-semibold text-red-600 dark:text-red-400">{formatCurrency(item.amount, currency)}</td>
                              <td className={`px-4 py-3 font-medium ${remaining !== null ? (remaining < 0 ? 'text-red-500' : 'text-green-600') : 'text-gray-400 dark:text-gray-500'}`}>
                                {remaining !== null ? formatCurrency(remaining, currency) : '—'}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                  pct === 'N/A' ? 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400' :
                                  Number(pct) >= 100 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                                  Number(pct) >= 80 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                  'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                }`}>
                                  {pct}{pct !== 'N/A' ? '%' : ''}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Monthly Report Tab */}
          {activeTab === 'Monthly Report' && (
            <div className="space-y-5">
              {/* Summary cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Income', value: formatCurrency(summary?.totalIncome || 0, currency), color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
                  { label: 'Total Expenses', value: formatCurrency(summary?.totalExpense || 0, currency), color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20' },
                  { label: 'Net Savings', value: formatCurrency(Math.max(0, (summary?.balance || 0)), currency), color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
                  { label: 'Savings Rate', value: `${summary?.savingsRate || 0}%`, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' },
                ].map((s) => (
                  <div key={s.label} className={`${s.bg} rounded-xl p-4 text-center`}>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{s.label}</p>
                    <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                  </div>
                ))}
              </div>

              {/* Download buttons */}
              <div className="flex gap-3">
                <button onClick={handleDownloadPDF} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Download PDF
                </button>
                <button onClick={handleDownloadExcel} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Download Excel
                </button>
              </div>

              {/* Transactions grouped by week */}
              {transactions.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                  <p className="text-gray-400 dark:text-gray-500">No transactions for this month</p>
                </div>
              ) : (
                Object.entries(weeklyGroups).map(([week, txs]) => {
                  if (txs.length === 0) return null;
                  const subtotal = txs.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
                  return (
                    <div key={week} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{week}</span>
                        <span className={`text-sm font-bold ${subtotal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {subtotal >= 0 ? '+' : ''}{formatCurrency(subtotal, currency)}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
                            {txs.map((tx) => (
                              <tr key={tx._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                <td className="px-4 py-2.5 text-gray-500 dark:text-gray-400 whitespace-nowrap">{formatDate(tx.date)}</td>
                                <td className="px-4 py-2.5 font-medium text-gray-700 dark:text-gray-200">{tx.category}</td>
                                <td className="px-4 py-2.5 text-gray-500 dark:text-gray-400 max-w-xs truncate">{tx.description || '—'}</td>
                                <td className={`px-4 py-2.5 text-right font-semibold whitespace-nowrap ${tx.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                  {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Reports;
