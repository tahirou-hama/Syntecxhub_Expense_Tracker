const mongoose = require("mongoose");

const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");

// Validate and convert positive monetary amounts.
const parseAmount = (value) => {
  if (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value.trim())) {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return mongoose.Types.Decimal128.fromString(value.trim());
};

// Validate integer values without silently accepting strings.
const parseInteger = (value, min, max) => {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    return null;
  }

  return value;
};

// Validate and normalize a category.
const parseCategory = (value) => {
  if (typeof value !== "string") {
    return null;
  }

  const category = value.trim();

  if (!category || category.length > 50) {
    return null;
  }

  return category;
};

// Convert Decimal128 values into JSON-safe strings.
const toAmountString = (value) => value.toString();

// Convert a monetary amount into integer cents.
const toCents = (value) => {
  const [whole, fractional = ""] = value.toString().split(".");

  return Number(whole) * 100 + Number(fractional.padEnd(2, "0"));
};

// Convert integer cents back into a monetary string.
const fromCents = (cents) => {
  const sign = cents < 0 ? "-" : "";
  const absoluteCents = Math.abs(cents);

  const whole = Math.floor(absoluteCents / 100);
  const fractional = String(absoluteCents % 100).padStart(2, "0");

  return `${sign}${whole}.${fractional}`;
};

// Calculate spending for one category and calendar month.
const calculateBudgetSpending = async (budget) => {
  const startDate = new Date(Date.UTC(budget.year, budget.month - 1, 1));

  const endDate = new Date(Date.UTC(budget.year, budget.month, 1));

  const result = await Transaction.aggregate([
    {
      $match: {
        user: budget.user,
        type: "expense",
        category: budget.category,
        currency: "USD",
        date: {
          $gte: startDate,
          $lt: endDate,
        },
      },
    },
    {
      $group: {
        _id: null,
        totalSpent: {
          $sum: "$amount",
        },
        transactionCount: {
          $sum: 1,
        },
      },
    },
  ]);

  const totalSpent = result[0]?.totalSpent || null;
  const transactionCount = result[0]?.transactionCount || 0;

  return {
    totalSpent: totalSpent ? toAmountString(totalSpent) : "0.00",
    transactionCount,
  };
};

// Format a budget with its calculated spending information.
const formatBudget = async (budget) => {
  const { totalSpent, transactionCount } =
    await calculateBudgetSpending(budget);

  const budgetCents = toCents(budget.amount);
  const spentCents = toCents(totalSpent);

  const remainingCents = budgetCents - spentCents;

  const spendingPercentage = Number(
    ((spentCents / budgetCents) * 100).toFixed(2),
  );

  return {
    _id: budget._id,
    category: budget.category,
    amount: toAmountString(budget.amount),
    currency: budget.currency,
    month: budget.month,
    year: budget.year,
    totalSpent,
    remainingAmount: fromCents(remainingCents),
    spendingPercentage,
    transactionCount,
    createdAt: budget.createdAt,
    updatedAt: budget.updatedAt,
  };
};

// Create a monthly budget.
const createBudget = async (req, res) => {
  try {
    const { category, amount, month, year } = req.body;

    const parsedCategory = parseCategory(category);
    const parsedAmount = parseAmount(amount);
    const parsedMonth = parseInteger(month, 1, 12);
    const parsedYear = parseInteger(year, 2000, 9999);

    if (!parsedCategory) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid budget category.",
      });
    }

    if (!parsedAmount) {
      return res.status(400).json({
        success: false,
        message:
          "Budget amount must be a positive number with up to two decimal places.",
      });
    }

    if (parsedMonth === null) {
      return res.status(400).json({
        success: false,
        message: "Month must be an integer between 1 and 12.",
      });
    }

    if (parsedYear === null) {
      return res.status(400).json({
        success: false,
        message: "Year must be an integer between 2000 and 9999.",
      });
    }

    const budget = await Budget.create({
      user: req.user._id,
      category: parsedCategory,
      amount: parsedAmount,
      month: parsedMonth,
      year: parsedYear,
      currency: "USD",
    });

    const formattedBudget = await formatBudget(budget);

    return res.status(201).json({
      success: true,
      message: "Budget created successfully.",
      data: formattedBudget,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A budget already exists for this category and month.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Create budget error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create budget.",
    });
  }
};

// Retrieve budgets for a selected month and year.
const getBudgets = async (req, res) => {
  try {
    const currentDate = new Date();

    const month =
      req.query.month === undefined
        ? currentDate.getUTCMonth() + 1
        : Number(req.query.month);

    const year =
      req.query.year === undefined
        ? currentDate.getUTCFullYear()
        : Number(req.query.year);

    const parsedMonth = parseInteger(month, 1, 12);
    const parsedYear = parseInteger(year, 2000, 9999);

    if (parsedMonth === null || parsedYear === null) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid month and year.",
      });
    }

    const budgets = await Budget.find({
      user: req.user._id,
      month: parsedMonth,
      year: parsedYear,
    }).sort({ category: 1 });

    const formattedBudgets = await Promise.all(budgets.map(formatBudget));

    const totalBudgetCents = budgets.reduce(
      (total, budget) => total + toCents(budget.amount),
      0,
    );

    const totalSpentCents = formattedBudgets.reduce(
      (total, budget) => total + toCents(budget.totalSpent),
      0,
    );
    return res.status(200).json({
      success: true,
      count: formattedBudgets.length,
      data: {
        month: parsedMonth,
        year: parsedYear,
        totalBudget: fromCents(totalBudgetCents),
        totalSpent: fromCents(totalSpentCents),
        remainingAmount: fromCents(totalBudgetCents - totalSpentCents),
        budgets: formattedBudgets,
      },
    });
  } catch (error) {
    console.error("Get budgets error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve budgets.",
    });
  }
};

// Retrieve one budget belonging to the authenticated user.
const getBudget = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget ID.",
      });
    }

    const budget = await Budget.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: await formatBudget(budget),
    });
  } catch (error) {
    console.error("Get budget error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve budget.",
    });
  }
};

// Update an existing budget.
const updateBudget = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget ID.",
      });
    }

    const budget = await Budget.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found.",
      });
    }

    const allowedFields = ["category", "amount", "month", "year"];

    const suppliedFields = Object.keys(req.body);

    const invalidFields = suppliedFields.filter(
      (field) => !allowedFields.includes(field),
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Unsupported field(s): ${invalidFields.join(", ")}.`,
      });
    }

    if (suppliedFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update.",
      });
    }

    if (req.body.category !== undefined) {
      const category = parseCategory(req.body.category);

      if (!category) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid budget category.",
        });
      }

      budget.category = category;
    }

    if (req.body.amount !== undefined) {
      const amount = parseAmount(req.body.amount);

      if (!amount) {
        return res.status(400).json({
          success: false,
          message:
            "Budget amount must be a positive number with up to two decimal places.",
        });
      }

      budget.amount = amount;
    }

    if (req.body.month !== undefined) {
      const month = parseInteger(req.body.month, 1, 12);

      if (month === null) {
        return res.status(400).json({
          success: false,
          message: "Month must be an integer between 1 and 12.",
        });
      }

      budget.month = month;
    }

    if (req.body.year !== undefined) {
      const year = parseInteger(req.body.year, 2000, 9999);

      if (year === null) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid year.",
        });
      }

      budget.year = year;
    }

    await budget.save();

    const formattedBudget = await formatBudget(budget);

    return res.status(200).json({
      success: true,
      message: "Budget updated successfully.",
      data: formattedBudget,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A budget already exists for this category and month.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Update budget error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update budget.",
    });
  }
};

// Delete a budget belonging to the authenticated user.
const deleteBudget = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget ID.",
      });
    }

    const budget = await Budget.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Budget deleted successfully.",
    });
  } catch (error) {
    console.error("Delete budget error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete budget.",
    });
  }
};

module.exports = {
  createBudget,
  getBudgets,
  getBudget,
  updateBudget,
  deleteBudget,
};
