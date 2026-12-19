import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { getBudgets, createBudget, updateBudget, deleteBudget, getBudgetAlerts } from '../../services/budgetService';
import { formatCurrency, MONTHS } from '../../utils/formatCurrency';
import BudgetProgressBar from '../../components/budgets/BudgetProgressBar';
import BudgetModal from '../../components/budgets/BudgetModal';

const CATEGORY_ICONS = {
  Food: '🍔', Shopping: '🛍️', Travel: '✈️', Rent: '🏠',
  Health: '💊', Education: '📚', Entertainment: '🎬', Other: '📦',
};

const Budgets = () => {
  const { user } = useAuth();
  const currency = user?.currency || 'USD';
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [budgets, setBudgets] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [budgetsRes, alertsRes] = await Promise.all([
        getBudgets(month, year),
        getBudgetAlerts(month, year),
      ]);
      setBudgets(budgetsRes.data);
      setAlerts(alertsRes.data);
    } catch {
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (data) => {
    setMutating(true);
    try {
      if (selectedBudget) {
        await updateBudget(selectedBudget._id, { limit: data.limit, alertThreshold: data.alertThreshold });
        toast.success('Budget updated');
      } else {
        await createBudget(data);
        toast.success('Budget created');
      }
      setShowModal(false);
      setSelectedBudget(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save budget');
    } finally {
      setMutating(false);
    }
  };

  const handleDelete = async (id) => {
    setMutating(true);
    try {
      await deleteBudget(id);
      toast.success('Budget deleted');
      setDeleteId(null);
      fetchData();
    } catch {
      toast.error('Failed to delete budget');
    } finally {
      setMutating(false);
    }
  };

  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const years = Array.from({ length: 3 }, (_, i) => now.getFullYear() - 1 + i);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Budget Management</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Track your spending limits by category</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}
            className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500">
            {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}
            className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={() => { setSelectedBudget(null); setShowModal(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-lg hover:from-indigo-700 hover:to-cyan-700 transition-all">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Budget
          </button>
        </div>
      </div>

      {/* Alert Banner */}
      {alerts.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-yellow-500 mt-0.5">⚠️</span>
            <div>
              <p className="text-sm font-semibold text-yellow-700 dark:text-yellow-400">Budget Alerts</p>
              <p className="text-sm text-yellow-600 dark:text-yellow-300 mt-1">
                The following categories have exceeded their alert threshold:{' '}
                <strong>{alerts.map((a) => `${a.category} (${a.percentage}%)`).join(', ')}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Overall Budget Card */}
      {budgets.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Overall Monthly Summary</h3>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Budgeted</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{formatCurrency(totalLimit, currency)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Spent</p>
              <p className={`text-xl font-bold ${totalSpent > totalLimit ? 'text-red-600' : 'text-gray-900 dark:text-white'}`}>
                {formatCurrency(totalSpent, currency)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500 dark:text-gray-400">Remaining</p>
              <p className={`text-xl font-bold ${totalLimit - totalSpent < 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatCurrency(Math.max(0, totalLimit - totalSpent), currency)}
              </p>
            </div>
          </div>
          <BudgetProgressBar spent={totalSpent} limit={totalLimit} threshold={80} />
        </div>
      )}

      {/* Category Budget Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 animate-pulse">
              <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-24 mb-3"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32 mb-4"></div>
              <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
            </div>
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
          <div className="text-5xl mb-4">💰</div>
          <p className="text-gray-500 dark:text-gray-400 font-medium">No budgets set for this period</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Click "Add Budget" to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map((budget) => {
            const percentage = budget.limit > 0 ? (budget.spent / budget.limit) * 100 : 0;
            const isAlert = percentage >= budget.alertThreshold;
            const isOver = budget.spent > budget.limit;

            return (
              <div key={budget._id} className={`bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border ${isOver ? 'border-red-200 dark:border-red-800' : isAlert ? 'border-yellow-200 dark:border-yellow-700' : 'border-gray-100 dark:border-gray-700'} card-hover`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{CATEGORY_ICONS[budget.category] || '📦'}</span>
                    <span className="font-semibold text-gray-800 dark:text-white">{budget.category}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {(isAlert || isOver) && <span title="Budget alert" className="text-sm">⚠️</span>}
                    <button onClick={() => { setSelectedBudget(budget); setShowModal(true); }}
                      className="text-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button onClick={() => setDeleteId(budget._id)} className="text-red-400 hover:text-red-600">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="flex justify-between text-sm mb-3">
                  <span className="text-gray-500 dark:text-gray-400">
                    Spent: <span className="font-medium text-gray-700 dark:text-gray-200">{formatCurrency(budget.spent, currency)}</span>
                  </span>
                  <span className="text-gray-500 dark:text-gray-400">
                    Limit: <span className="font-medium text-gray-700 dark:text-gray-200">{formatCurrency(budget.limit, currency)}</span>
                  </span>
                </div>
                <BudgetProgressBar spent={budget.spent} limit={budget.limit} threshold={budget.alertThreshold} />
              </div>
            );
          })}
        </div>
      )}

      {/* Delete confirmation inline */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white dark:bg-gray-800 rounded-xl p-6 shadow-2xl max-w-sm w-full text-center border border-gray-100 dark:border-gray-700">
            <p className="text-gray-900 dark:text-white font-semibold mb-2">Delete this budget?</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteId)} disabled={mutating} className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-60">
                {mutating ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <BudgetModal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setSelectedBudget(null); }}
        onSubmit={handleSubmit}
        budget={selectedBudget}
        loading={mutating}
        currentMonth={month}
        currentYear={year}
      />
    </div>
  );
};

export default Budgets;
