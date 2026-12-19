const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getBudgets, createBudget, updateBudget, deleteBudget, getBudgetAlerts } = require('../controllers/budgetController');

// alerts must come before /:id
router.get('/alerts', protect, getBudgetAlerts);

router.route('/')
  .get(protect, getBudgets)
  .post(protect, createBudget);

router.route('/:id')
  .put(protect, updateBudget)
  .delete(protect, deleteBudget);

module.exports = router;
