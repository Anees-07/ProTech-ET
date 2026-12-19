const SummaryCard = ({ title, value, icon, colorClass, bgClass, trend, trendLabel }) => {
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 card-hover`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</span>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${bgClass}`}>
          <span className={colorClass}>{icon}</span>
        </div>
      </div>
      <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{value}</div>
      {trend !== undefined && (
        <div className="flex items-center gap-1">
          <span className={`text-xs font-medium ${trend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
          <span className="text-xs text-gray-400">{trendLabel || 'vs last month'}</span>
        </div>
      )}
    </div>
  );
};

export default SummaryCard;
