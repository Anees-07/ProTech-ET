const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');

// @desc    Get budgets for a specific month/year
// @route   GET /api/budgets
// @access  Private
const getBudgets = async (req, res, next) => {
  try {
    const currentDate = new Date();
    const month = parseInt(req.query.month) || currentDate.getMonth() + 1;
    const year = parseInt(req.query.year) || currentDate.getFullYear();

    const budgets = await Budget.find({ user: req.user._id, month, year }).sort({ category: 1 });
    res.json(budgets);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a budget
// @route   POST /api/budgets
// @access  Private
const createBudget = async (req, res, next) => {
  try {
    const { category, limit, alertThreshold, month, year } = req.body;

    if (!category || !limit || !month || !year) {
      return res.status(400).json({ message: 'Category, limit, month, and year are required' });
    }

    // Check for duplicate
    const existing = await Budget.findOne({ user: req.user._id, category, month, year });
    if (existing) {
      return res.status(400).json({ message: `Budget for ${category} in this month already exists` });
    }

    // Calculate current spent from existing transactions
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const spentResult = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'expense',
          category,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const spent = spentResult.length > 0 ? spentResult[0].total : 0;

    const budget = await Budget.create({
      user: req.user._id,
      category,
      limit: parseFloat(limit),
      spent,
      alertThreshold: alertThreshold || 80,
      month: parseInt(month),
      year: parseInt(year),
    });

    res.status(201).json(budget);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a budget
// @route   PUT /api/budgets/:id
// @access  Private
const updateBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });

    if (!budget) {
      return res.status(404).json({ message: 'Budget not found' });
    }

    const { limit, alertThreshold } = req.body;

    if (limit !== undefined) budget.limit = parseFloat(limit);
    if (alertThreshold !== undefined) budget.alertThreshold = parseInt(alertThreshold);

    const updated = await budget.save();
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a budget
// @route   DELETE /api/budgets/:id
// @access  Private
const deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });

    if (!budget) {
      return res.status(404).json({ message: 'Budget not found' });
    }

    await budget.deleteOne();
    res.json({ message: 'Budget deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get budget alerts (categories exceeding threshold)
// @route   GET /api/budgets/alerts
// @access  Private
const getBudgetAlerts = async (req, res, next) => {
  try {
    const currentDate = new Date();
    const month = parseInt(req.query.month) || currentDate.getMonth() + 1;
    const year = parseInt(req.query.year) || currentDate.getFullYear();

    const budgets = await Budget.find({ user: req.user._id, month, year });

    const alerts = budgets
      .filter((b) => b.limit > 0 && (b.spent / b.limit) * 100 >= b.alertThreshold)
      .map((b) => ({
        _id: b._id,
        category: b.category,
        limit: b.limit,
        spent: b.spent,
        percentage: Math.round((b.spent / b.limit) * 100),
        alertThreshold: b.alertThreshold,
        isOverBudget: b.spent > b.limit,
      }));

    res.json(alerts);
  } catch (error) {
    next(error);
  }
};

module.exports = { getBudgets, createBudget, updateBudget, deleteBudget, getBudgetAlerts };
