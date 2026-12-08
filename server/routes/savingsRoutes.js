
const express = require('express');

const {
    createSavingsGoal,
    getSavingsGoals,
    getSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    createSavingsContribution,
    updateSavingsContribution,
    deleteSavingsContribution,
} = require('../controllers/savingsController');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All savings routes require authentication.
router.use(protect);

// Savings goals
router.route('/goals')
    .post(createSavingsGoal)
    .get(getSavingsGoals);

router.route('/goals/:id')
    .get(getSavingsGoal)
    .put(updateSavingsGoal)
    .delete(deleteSavingsGoal);

// Contributions belonging to a savings goal
router.post(
    '/goals/:id/contributions',
    createSavingsContribution
);

// Individual contribution management
router.route('/contributions/:id')
    .put(updateSavingsContribution)
    .delete(deleteSavingsContribution);

module.exports = router;