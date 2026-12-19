const BudgetProgressBar = ({ spent, limit, threshold = 80 }) => {
  const percentage = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
  const isOver = spent > limit;

  const getColor = () => {
    if (isOver || percentage >= 100) return 'bg-red-500';
    if (percentage >= threshold) return 'bg-yellow-400';
    if (percentage >= 60) return 'bg-yellow-400';
    return 'bg-green-500';
  };

  const getTrackColor = () => {
    if (isOver || percentage >= 100) return 'bg-red-100 dark:bg-red-900/20';
    if (percentage >= threshold) return 'bg-yellow-100 dark:bg-yellow-900/20';
    return 'bg-gray-100 dark:bg-gray-700';
  };

  return (
    <div>
      <div className={`w-full h-2 rounded-full ${getTrackColor()}`}>
        <div
          className={`h-2 rounded-full progress-bar-animated ${getColor()}`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-xs text-gray-500 dark:text-gray-400">{percentage.toFixed(0)}% used</span>
        {isOver && <span className="text-xs font-medium text-red-500">Over budget!</span>}
        {!isOver && percentage >= threshold && (
          <span className="text-xs font-medium text-yellow-500">⚠ Near limit</span>
        )}
      </div>
    </div>
  );
};

export default BudgetProgressBar;
