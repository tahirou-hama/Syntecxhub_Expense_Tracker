const express = require('express');

const {
    getFinancialSummary,
    getMonthlyTrends,
    getExpensesByCategory,
    getPeriodComparisons,
    getSpendingInsights,
} = require('../controllers/reportController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All report routes require authentication.
router.use(protect);

// GET /api/reports/summary
router.get('/summary', getFinancialSummary);

// GET /api/reports/monthly-trends
router.get('/monthly-trends', getMonthlyTrends);

// GET /api/reports/expenses-by-category
router.get('/expenses-by-category', getExpensesByCategory);

// GET /api/reports/comparisons
router.get('/comparisons', getPeriodComparisons);

// GET /api/reports/insights
router.get('/insights', getSpendingInsights);

module.exports = router;
