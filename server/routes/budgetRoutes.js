const express = require('express');

const {
    createBudget,
    getBudgets,
    getBudget,
    updateBudget,
    deleteBudget,
} = require('../controllers/budgetController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All budget routes require authentication.
router.use(protect);

router.route('/')
    .post(createBudget)
    .get(getBudgets);

router.route('/:id')
    .get(getBudget)
    .put(updateBudget)
    .delete(deleteBudget);

module.exports = router;
