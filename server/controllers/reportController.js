const mongoose = require("mongoose");

const Transaction = require("../models/Transaction");

const {
    parseDateRange,
    formatAmount,
    getPeriodDateRanges,
    calculatePercentageChange,
} = require("../utils/reportHelpers");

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

// GET /api/reports/comparisons
// Compare the current calendar month/year with the previous period.
const getPeriodComparisons = async (req, res) => {
  try {
    const { period } = req.query;

    // Accept only monthly or yearly comparisons.
    if (!["monthly", "yearly"].includes(period)) {
      return res.status(400).json({
        success: false,
        message: "Period must be monthly or yearly.",
      });
    }

    // Calculate current and previous calendar-period boundaries.
    const dateRanges = getPeriodDateRanges(period);

    const currentStart = dateRanges.current.$gte;

    // Retrieve only the authenticated user's USD transactions.
    const results = await Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(req.user._id),
          currency: "USD",
          date: {
            $gte: dateRanges.previous.$gte,
            $lt: dateRanges.current.$lt,
          },
        },
      },
      {
        $group: {
          _id: {
            $cond: [
              { $gte: ["$date", currentStart] },
              "current",
              "previous",
            ],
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
          _id: 1,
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

    // Index aggregation results by period.
    const periodResults = {
      current: null,
      previous: null,
    };

    results.forEach((item) => {
      periodResults[item._id] = item;
    });

    // Provide zero values when a period has no transactions.
    const formatPeriod = (item) => ({
      totalIncome: formatAmount(item?.totalIncome),
      totalExpenses: formatAmount(item?.totalExpenses),
      netBalance: formatAmount(item?.netBalance),
      incomeCount: item?.incomeCount || 0,
      expenseCount: item?.expenseCount || 0,
      totalTransactions: item?.totalTransactions || 0,
    });

    const current = formatPeriod(periodResults.current);
    const previous = formatPeriod(periodResults.previous);

    // Generate readable period labels.
    const currentLabel =
      period === "monthly"
        ? currentStart.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })
        : String(currentStart.getUTCFullYear());

    const previousStart = dateRanges.previous.$gte;

    const previousLabel =
      period === "monthly"
        ? previousStart.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })
        : String(previousStart.getUTCFullYear());

    return res.status(200).json({
      success: true,
      data: {
        currency: "USD",
        period,
        current: {
          label: currentLabel,
          ...current,
        },
        previous: {
          label: previousLabel,
          ...previous,
        },
        changes: {
          incomePercentage: calculatePercentageChange(
            current.totalIncome,
            previous.totalIncome
          ),
          expensesPercentage: calculatePercentageChange(
            current.totalExpenses,
            previous.totalExpenses
          ),
          netBalancePercentage: calculatePercentageChange(
            current.netBalance,
            previous.netBalance
          ),
          transactionsPercentage: calculatePercentageChange(
            current.totalTransactions,
            previous.totalTransactions
          ),
        },
      },
    });
  } catch (error) {
    console.error("Get period comparisons error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve financial period comparisons.",
    });
  }
};

// GET /api/reports/insights
// Generate spending insights for the authenticated user's current month.
const getSpendingInsights = async (req, res) => {
  try {
    // Get the current and previous calendar-month boundaries.
    const dateRanges = getPeriodDateRanges("monthly");
    const currentStart = dateRanges.current.$gte;

    // Retrieve expense totals grouped by period and category.
    const results = await Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(req.user._id),
          currency: "USD",
          type: "expense",
          date: {
            $gte: dateRanges.previous.$gte,
            $lt: dateRanges.current.$lt,
          },
        },
      },
      {
        $group: {
          _id: {
            period: {
              $cond: [
                { $gte: ["$date", currentStart] },
                "current",
                "previous",
              ],
            },
            category: {
              $ifNull: ["$category", "Uncategorized"],
            },
          },
          totalAmount: {
            $sum: "$amount",
          },
          transactionCount: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          totalAmount: -1,
        },
      },
    ]);

    // Separate current-month and previous-month category results.
    const currentCategories = new Map();
    const previousCategories = new Map();

    results.forEach((item) => {
      const category = item._id.category;

      const categoryData = {
        totalAmount: formatAmount(item.totalAmount),
        transactionCount: item.transactionCount,
      };

      if (item._id.period === "current") {
        currentCategories.set(category, categoryData);
      } else {
        previousCategories.set(category, categoryData);
      }
    });

    // Calculate total expenses for each period.
    const calculateTotal = (categories) =>
      Array.from(categories.values()).reduce(
        (total, item) => total + Number(item.totalAmount),
        0
      );

    const currentTotal = calculateTotal(currentCategories);
    const previousTotal = calculateTotal(previousCategories);

    // Calculate each category's spending change.
    const allCategoryNames = new Set([
      ...currentCategories.keys(),
      ...previousCategories.keys(),
    ]);

    const categoryInsights = Array.from(allCategoryNames).map((category) => {
      const currentAmount =
        Number(currentCategories.get(category)?.totalAmount || 0);

      const previousAmount =
        Number(previousCategories.get(category)?.totalAmount || 0);

      return {
        category,
        currentAmount: currentAmount.toFixed(2),
        previousAmount: previousAmount.toFixed(2),
        changePercentage: calculatePercentageChange(
          currentAmount,
          previousAmount
        ),
        transactionCount:
          currentCategories.get(category)?.transactionCount || 0,
      };
    });

    // Rank categories by current-month spending.
    const rankedCategories = categoryInsights
      .filter((item) => Number(item.currentAmount) > 0)
      .sort(
        (a, b) =>
          Number(b.currentAmount) - Number(a.currentAmount)
      );

    const topCategory = rankedCategories[0] || null;

    // Generate recommendations based on actual spending patterns.
    const recommendations = [];

    if (currentTotal === 0 && previousTotal === 0) {
      recommendations.push(
        "There is not enough expense data to generate spending recommendations yet."
      );
    } else if (currentTotal === 0) {
      recommendations.push(
        "You have no recorded expenses this month. Add transactions to receive more detailed spending insights."
      );
    } else {
      if (topCategory) {
        const categoryShare = (Number(topCategory.currentAmount) / currentTotal) * 100;

        recommendations.push(
          `${topCategory.category} is your highest spending category, accounting for ${categoryShare.toFixed(1)}% of your expenses this month.`
        );
      }

      const increasedCategories = categoryInsights.filter(
        (item) =>
          Number(item.currentAmount) > 0 &&
          item.changePercentage !== null &&
          Number(item.changePercentage) >= 10
      );

      increasedCategories.forEach((item) => {
        recommendations.push(
          `Spending in ${item.category} has increased by ${item.changePercentage}% compared with last month. Consider reviewing these expenses.`
        );
      });

      if (previousTotal > 0) {
        const totalChange = calculatePercentageChange(
          currentTotal,
          previousTotal
        );

        if (Number(totalChange) > 0) {
          recommendations.push(
            `Your total expenses have increased by ${totalChange}% compared with last month. Review your spending to identify possible savings.`
          );
        } else if (Number(totalChange) < 0) {
          recommendations.push(
            `Your total expenses have decreased by ${Math.abs(Number(totalChange)).toFixed(2)}% compared with last month. Keep up the good work.`
          );
        } else {
          recommendations.push(
            "Your total expenses are unchanged compared with last month."
          );
        }
      } else {
        recommendations.push(
          "There is no previous-month expense baseline for a total spending comparison."
        );
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        currency: "USD",
        currentPeriod: {
          label: currentStart.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          }),
          totalExpenses: currentTotal.toFixed(2),
          categoryCount: rankedCategories.length,
        },
        previousPeriod: {
          label: dateRanges.previous.$gte.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          }),
          totalExpenses: previousTotal.toFixed(2),
        },
        spendingChangePercentage: calculatePercentageChange(
          currentTotal,
          previousTotal
        ),
        topCategory,
        categories: categoryInsights,
        recommendations,
        hasExpenseData: currentTotal > 0 || previousTotal > 0,
      },
    });
  } catch (error) {
    console.error("Get spending insights error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate spending insights.",
    });
  }
};

module.exports = {
  getFinancialSummary,
  getMonthlyTrends,
  getExpensesByCategory,
  getPeriodComparisons,
  getSpendingInsights,
};
