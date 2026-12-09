const express = require('express');

const {
    getFinancialSummary,
    getMonthlyTrends,
    getExpensesByCategory,
} = require('../controllers/reportController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All report routes require authentication.
router.use(protect);

// GET /api/reports/summary
router.get('/summary', getFinancialSummary);
router.get('/monthly-trends', getMonthlyTrends);
router.get('/expenses-by-category', getExpensesByCategory);

module.exports = router;
