const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');

// Helper: recalculate budget spent after transaction changes
const recalculateBudgetSpent = async (userId, category, month, year) => {
  try {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const result = await Transaction.aggregate([
      {
        $match: {
          user: userId,
          type: 'expense',
          category,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const total = result.length > 0 ? result[0].total : 0;

    await Budget.findOneAndUpdate(
      { user: userId, category, month, year },
      { spent: total },
      { new: true }
    );
  } catch (err) {
    console.error('Error recalculating budget:', err.message);
  }
};

// @desc    Get transactions with pagination, filters, search, sort
// @route   GET /api/transactions
// @access  Private
const getTransactions = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      type,
      category,
      startDate,
      endDate,
      search,
      sortBy = 'date',
      sortOrder = 'desc',
    } = req.query;

    const query = { user: req.user._id };

    if (type && type !== 'all') query.type = type;
    if (category && category !== 'all') query.category = category;
    if (search) {
      query.$or = [
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate + 'T23:59:59');
    }

    const sortObj = {};
    sortObj[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Transaction.countDocuments(query);

    const transactions = await Transaction.find(query)
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      transactions,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get transaction summary (totals, category breakdown, monthly trend)
// @route   GET /api/transactions/summary
// @access  Private
const getTransactionSummary = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const currentDate = new Date();
    const targetMonth = parseInt(month) || currentDate.getMonth() + 1;
    const targetYear = parseInt(year) || currentDate.getFullYear();

    const startDate = new Date(targetYear, targetMonth - 1, 1);
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);

    // Total income and expense for the selected month
    const monthSummary = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
        },
      },
    ]);

    let totalIncome = 0;
    let totalExpense = 0;
    monthSummary.forEach((item) => {
      if (item._id === 'income') totalIncome = item.total;
      if (item._id === 'expense') totalExpense = item.total;
    });

    const balance = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? ((balance / totalIncome) * 100).toFixed(1) : 0;

    // Category breakdown for expenses
    const categoryBreakdown = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'expense',
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: '$category',
          amount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { amount: -1 } },
      { $project: { category: '$_id', amount: 1, count: 1, _id: 0 } },
    ]);

    // Monthly trend for last 12 months
    const trendStart = new Date(targetYear - 1, targetMonth - 1, 1);
    const trendEnd = new Date(targetYear, targetMonth, 0, 23, 59, 59);

    const monthlyTrend = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: trendStart, $lte: trendEnd },
        },
      },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            year: { $year: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Reshape trend data
    const trendMap = {};
    monthlyTrend.forEach((item) => {
      const key = `${item._id.year}-${item._id.month}`;
      if (!trendMap[key]) trendMap[key] = { month: item._id.month, year: item._id.year, income: 0, expense: 0 };
      if (item._id.type === 'income') trendMap[key].income = item.total;
      if (item._id.type === 'expense') trendMap[key].expense = item.total;
    });

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const trendData = Object.values(trendMap).map((t) => ({
      ...t,
      name: monthNames[t.month - 1],
    }));

    res.json({
      totalIncome,
      totalExpense,
      balance,
      savingsRate: parseFloat(savingsRate),
      categoryBreakdown,
      monthlyTrend: trendData,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create transaction
// @route   POST /api/transactions
// @access  Private
const createTransaction = async (req, res, next) => {
  try {
    const { type, amount, category, description, date, tags } = req.body;

    if (!type || !amount || !category || !date) {
      return res.status(400).json({ message: 'Type, amount, category, and date are required' });
    }
    if (amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0' });
    }

    const transaction = await Transaction.create({
      user: req.user._id,
      type,
      amount: parseFloat(amount),
      category,
      description: description || '',
      date: new Date(date),
      tags: tags || [],
    });

    // Update budget if it's an expense
    if (type === 'expense') {
      const txDate = new Date(date);
      await recalculateBudgetSpent(
        req.user._id,
        category,
        txDate.getMonth() + 1,
        txDate.getFullYear()
      );
    }

    res.status(201).json(transaction);
  } catch (error) {
    next(error);
  }
};

// @desc    Update transaction
// @route   PUT /api/transactions/:id
// @access  Private
const updateTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Remember old values for budget recalc
    const oldCategory = transaction.category;
    const oldDate = new Date(transaction.date);
    const oldType = transaction.type;

    const { type, amount, category, description, date, tags } = req.body;

    transaction.type = type || transaction.type;
    transaction.amount = amount ? parseFloat(amount) : transaction.amount;
    transaction.category = category || transaction.category;
    transaction.description = description !== undefined ? description : transaction.description;
    transaction.date = date ? new Date(date) : transaction.date;
    transaction.tags = tags !== undefined ? tags : transaction.tags;

    const updated = await transaction.save();

    // Recalculate budget for old and new category/month
    const newDate = new Date(updated.date);
    if (oldType === 'expense') {
      await recalculateBudgetSpent(req.user._id, oldCategory, oldDate.getMonth() + 1, oldDate.getFullYear());
    }
    if (updated.type === 'expense') {
      await recalculateBudgetSpent(req.user._id, updated.category, newDate.getMonth() + 1, newDate.getFullYear());
    }

    res.json(updated);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete transaction
// @route   DELETE /api/transactions/:id
// @access  Private
const deleteTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const { category, type, date } = transaction;
    await transaction.deleteOne();

    // Recalculate budget after delete
    if (type === 'expense') {
      const txDate = new Date(date);
      await recalculateBudgetSpent(req.user._id, category, txDate.getMonth() + 1, txDate.getFullYear());
    }

    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single transaction
// @route   GET /api/transactions/:id
// @access  Private
const getTransactionById = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    res.json(transaction);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTransactions,
  getTransactionSummary,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactionById,
  recalculateBudgetSpent,
};
