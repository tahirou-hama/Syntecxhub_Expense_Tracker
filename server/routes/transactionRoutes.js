const express = require("express");

const {
  createTransaction,
  getTransactions,
  exportTransactions,
  updateTransaction,
  deleteTransaction,
} = require("../controllers/transactionController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// All transaction routes require authentication.
router.use(protect);

router.route("/").post(createTransaction).get(getTransactions);
router.get("/export", exportTransactions);

router.route("/:id").put(updateTransaction).delete(deleteTransaction);

module.exports = router;
