import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getSummary, getTransactions } from '../../services/transactionService';
import { formatCurrency, MONTHS } from '../../utils/formatCurrency';
import SummaryCard from '../../components/common/SummaryCard';
import MonthlyBarChart from '../../components/charts/MonthlyBarChart';
import CategoryPieChart from '../../components/charts/CategoryPieChart';
import RecentTransactions from '../../components/dashboard/RecentTransactions';

const SkeletonCard = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 animate-pulse">
    <div className="flex justify-between mb-3">
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
      <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
    </div>
    <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded w-32 mb-2"></div>
    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
  </div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [summary, setSummary] = useState(null);
  const [recentTx, setRecentTx] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = user?.currency || 'USD';

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryRes, txRes] = await Promise.all([
        getSummary(selectedMonth, selectedYear),
        getTransactions({ page: 1, limit: 5, sortBy: 'date', sortOrder: 'desc' }),
      ]);
      setSummary(summaryRes.data);
      setRecentTx(txRes.data.transactions);
    } catch (err) {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Here's your financial overview</p>
        </div>
        {/* Month/Year selector */}
        <div className="flex items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading ? (
          <>
            <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
          </>
        ) : (
          <>
            <SummaryCard
              title="Total Balance"
              value={formatCurrency(summary?.balance || 0, currency)}
              colorClass="text-blue-600"
              bgClass="bg-blue-50 dark:bg-blue-900/20"
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
            />
            <SummaryCard
              title="Total Income"
              value={formatCurrency(summary?.totalIncome || 0, currency)}
              colorClass="text-green-600"
              bgClass="bg-green-50 dark:bg-green-900/20"
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" /></svg>}
            />
            <SummaryCard
              title="Total Expenses"
              value={formatCurrency(summary?.totalExpense || 0, currency)}
              colorClass="text-red-600"
              bgClass="bg-red-50 dark:bg-red-900/20"
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" /></svg>}
            />
            <SummaryCard
              title="Net Savings"
              value={formatCurrency(Math.max(0, summary?.balance || 0), currency)}
              colorClass="text-purple-600"
              bgClass="bg-purple-50 dark:bg-purple-900/20"
              trendLabel="savings rate"
              trend={summary?.savingsRate || 0}
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
            />
          </>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Income vs Expenses (Last 6 Months)</h3>
          {loading ? (
            <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse"></div>
          ) : (
            <MonthlyBarChart data={summary?.monthlyTrend?.slice(-6) || []} currency={currency} />
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Expenses by Category</h3>
          {loading ? (
            <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse"></div>
          ) : (
            <CategoryPieChart data={summary?.categoryBreakdown || []} currency={currency} />
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-800 dark:text-white">Recent Transactions</h3>
        </div>
        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-10 bg-gray-100 dark:bg-gray-700 rounded animate-pulse"></div>
            ))}
          </div>
        ) : (
          <RecentTransactions transactions={recentTx} currency={currency} />
        )}
      </div>
    </div>
  );
};

export default Dashboard;
