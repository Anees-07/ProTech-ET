import { Link } from 'react-router-dom';
import { formatCurrency, formatDate } from '../../utils/formatCurrency';

const TypeBadge = ({ type }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
    type === 'income'
      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
  }`}>
    {type === 'income' ? '↑ Income' : '↓ Expense'}
  </span>
);

const RecentTransactions = ({ transactions, currency }) => {
  if (!transactions || transactions.length === 0) {
    return (
      <div className="text-center py-10">
        <svg className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <p className="text-gray-400 dark:text-gray-500 text-sm">No transactions yet</p>
        <Link to="/transactions" className="text-indigo-600 dark:text-indigo-400 text-sm font-medium mt-2 inline-block hover:underline">
          Add your first transaction →
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-700">
              <th className="text-left pb-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
              <th className="text-left pb-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Category</th>
              <th className="text-left pb-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">Description</th>
              <th className="text-left pb-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Type</th>
              <th className="text-right pb-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
            {transactions.map((tx) => (
              <tr key={tx._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                <td className="py-3 text-gray-500 dark:text-gray-400 whitespace-nowrap">{formatDate(tx.date)}</td>
                <td className="py-3 font-medium text-gray-700 dark:text-gray-200">{tx.category}</td>
                <td className="py-3 text-gray-500 dark:text-gray-400 hidden sm:table-cell max-w-xs truncate">{tx.description || '—'}</td>
                <td className="py-3"><TypeBadge type={tx.type} /></td>
                <td className={`py-3 text-right font-semibold ${tx.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 text-center">
        <Link
          to="/transactions"
          className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 font-medium"
        >
          View all transactions →
        </Link>
      </div>
    </div>
  );
};

export default RecentTransactions;
