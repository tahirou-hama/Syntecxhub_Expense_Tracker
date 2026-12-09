const mongoose = require("mongoose");

const Transaction = require("../models/Transaction");

const { parseDateRange, formatAmount } = require("../utils/reportHelpers");

// GET /api/reports/summary
// Retrieve financial totals for the authenticated user.
const getFinancialSummary = async (req, res) => {
  try {
    // Validate optional date filters.
    const { error, dateFilter } = parseDateRange(req.query);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    // Only include the authenticated user's USD transactions.
    const matchStage = {
      user: new mongoose.Types.ObjectId(req.user._id),
      currency: "USD",
    };

    if (dateFilter) {
      matchStage.date = dateFilter;
    }

    // Calculate income, expenses, and transaction counts.
    const results = await Transaction.aggregate([
      {
        $match: matchStage,
      },
      {
        $group: {
          _id: null,

          totalIncome: {
            $sum: {
              $cond: [
                { $eq: ["$type", "income"] },
                "$amount",
                mongoose.Types.Decimal128.fromString("0.00"),
              ],
            },
          },

          totalExpenses: {
            $sum: {
              $cond: [
                { $eq: ["$type", "expense"] },
                "$amount",
                mongoose.Types.Decimal128.fromString("0.00"),
              ],
            },
          },

          incomeCount: {
            $sum: {
              $cond: [{ $eq: ["$type", "income"] }, 1, 0],
            },
          },

          expenseCount: {
            $sum: {
              $cond: [{ $eq: ["$type", "expense"] }, 1, 0],
            },
          },

          totalTransactions: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalIncome: 1,
          totalExpenses: 1,

          netBalance: {
            $subtract: ["$totalIncome", "$totalExpenses"],
          },

          incomeCount: 1,
          expenseCount: 1,
          totalTransactions: 1,
        },
      },
    ]);

    // Return zero values when no transactions match.
    const summary = results[0] || {
      totalIncome: null,
      totalExpenses: null,
      netBalance: null,
      incomeCount: 0,
      expenseCount: 0,
      totalTransactions: 0,
    };

    return res.status(200).json({
      success: true,
      data: {
        currency: "USD",
        totalIncome: formatAmount(summary.totalIncome),
        totalExpenses: formatAmount(summary.totalExpenses),
        netBalance: formatAmount(summary.netBalance),
        incomeCount: summary.incomeCount,
        expenseCount: summary.expenseCount,
        totalTransactions: summary.totalTransactions,
      },
    });
  } catch (error) {
    console.error("Get financial summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve financial summary.",
    });
  }
};

// GET /api/reports/monthly-trends
// Retrieve monthly income, expenses, and net balance.
const getMonthlyTrends = async (req, res) => {
  try {
    const { error, dateFilter } = parseDateRange(req.query);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    const matchStage = {
      user: new mongoose.Types.ObjectId(req.user._id),
      currency: "USD",
    };

    if (dateFilter) {
      matchStage.date = dateFilter;
    }

    const results = await Transaction.aggregate([
      {
        $match: matchStage,
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$date",
              timezone: "UTC",
            },
          },
          totalIncome: {
            $sum: {
              $cond: [
                { $eq: ["$type", "income"] },
                "$amount",
                mongoose.Types.Decimal128.fromString("0.00"),
              ],
            },
          },
          totalExpenses: {
            $sum: {
              $cond: [
                { $eq: ["$type", "expense"] },
                "$amount",
                mongoose.Types.Decimal128.fromString("0.00"),
              ],
            },
          },
          totalTransactions: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          month: "$_id",
          totalIncome: 1,
          totalExpenses: 1,
          netBalance: {
            $subtract: ["$totalIncome", "$totalExpenses"],
          },
          totalTransactions: 1,
        },
      },
      {
        $sort: {
          month: 1,
        },
      },
    ]);

    const monthlyTrends = results.map((item) => ({
      month: item.month,
      totalIncome: formatAmount(item.totalIncome),
      totalExpenses: formatAmount(item.totalExpenses),
      netBalance: formatAmount(item.netBalance),
      totalTransactions: item.totalTransactions,
    }));

    return res.status(200).json({
      success: true,
      data: {
        currency: "USD",
        trends: monthlyTrends,
      },
    });
  } catch (error) {
    console.error("Get monthly trends error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve monthly financial trends.",
    });
  }
};

// GET /api/reports/expenses-by-category
// Retrieve expense totals grouped by category.
const getExpensesByCategory = async (req, res) => {
  try {
    const { error, dateFilter } = parseDateRange(req.query);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    const matchStage = {
      user: new mongoose.Types.ObjectId(req.user._id),
      currency: "USD",
      type: "expense",
    };

    if (dateFilter) {
      matchStage.date = dateFilter;
    }

    const results = await Transaction.aggregate([
      {
        $match: matchStage,
      },
      {
        $group: {
          _id: {
            $ifNull: ["$category", "Uncategorized"],
          },
          totalAmount: {
            $sum: "$amount",
          },
        },
      },
      {
        $sort: {
          totalAmount: -1,
        },
      },
      {
        $group: {
          _id: null,
          categories: {
            $push: {
              category: "$_id",
              totalAmount: "$totalAmount",
            },
          },
          totalExpenses: {
            $sum: "$totalAmount",
          },
        },
      },
      {
        $unwind: "$categories",
      },

      {
        $project: {
          _id: 0,
          category: "$categories.category",
          totalAmount: "$categories.totalAmount",
          totalExpenses: 1,
          percentage: {
            $cond: [
              { $gt: ["$totalExpenses", 0] },
              {
                $multiply: [
                  {
                    $divide: ["$categories.totalAmount", "$totalExpenses"],
                  },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
    ]);

    const categoryBreakdown = results.map((item) => ({
      category: item.category,
      totalAmount: formatAmount(item.totalAmount),
      percentage: Number(item.percentage.toString()).toFixed(2),
    }));

    const totalExpenses = results[0]?.totalExpenses;

    return res.status(200).json({
      success: true,
      data: {
        currency: "USD",
        totalExpenses: formatAmount(totalExpenses),
        categories: categoryBreakdown,
      },
    });
  } catch (error) {
    console.error("Get expenses by category error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve expenses by category.",
    });
  }
};

module.exports = {
  getFinancialSummary,
  getMonthlyTrends,
  getExpensesByCategory,
};
