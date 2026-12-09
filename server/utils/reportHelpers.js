// Parse and validate a YYYY-MM-DD date.
const parseDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);

  const parsedDate = new Date(0);

  parsedDate.setUTCFullYear(year, month - 1, day);
  parsedDate.setUTCHours(0, 0, 0, 0);

  // Reject impossible calendar dates.
  if (
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    return null;
  }

  return parsedDate;
};

// Validate optional startDate and endDate query parameters.
const parseDateRange = (query) => {
  const { startDate, endDate } = query;

  const dateFilter = {};

  let parsedStartDate = null;
  let parsedEndDate = null;

  if (startDate !== undefined) {
    parsedStartDate = parseDate(startDate);

    if (!parsedStartDate) {
      return {
        error: "Please provide a valid start date in YYYY-MM-DD format.",
        dateFilter: null,
      };
    }

    dateFilter.$gte = parsedStartDate;
  }

  if (endDate !== undefined) {
    parsedEndDate = parseDate(endDate);

    if (!parsedEndDate) {
      return {
        error: "Please provide a valid end date in YYYY-MM-DD format.",
        dateFilter: null,
      };
    }

    // Use the beginning of the following day as an exclusive boundary.
    const exclusiveEndDate = new Date(parsedEndDate);

    exclusiveEndDate.setUTCDate(exclusiveEndDate.getUTCDate() + 1);

    dateFilter.$lt = exclusiveEndDate;
  }

  if (parsedStartDate && parsedEndDate && parsedStartDate > parsedEndDate) {
    return {
      error: "Start date cannot be later than end date.",
      dateFilter: null,
    };
  }

  return {
    error: null,
    dateFilter: Object.keys(dateFilter).length > 0 ? dateFilter : null,
  };
};

// Convert an aggregation monetary result into a JSON-safe string.
const formatAmount = (value) => {
  if (value === null || value === undefined) {
    return "0.00";
  }

  const amount = value.toString();
  const isNegative = amount.startsWith("-");

  const unsignedAmount = isNegative ? amount.slice(1) : amount;

  const [integerPart, fractionalPart = ""] = unsignedAmount.split(".");

  const formattedAmount = `${integerPart}.${fractionalPart.padEnd(2, "0")}`;

  return isNegative ? `-${formattedAmount}` : formattedAmount;
};

// Calculate current and previous calendar-period date ranges.
const getPeriodDateRanges = (period, referenceDate = new Date()) => {
  const year = referenceDate.getUTCFullYear();
  const month = referenceDate.getUTCMonth();

  let currentStart;
  let currentEnd;
  let previousStart;
  let previousEnd;

  if (period === "monthly") {
    // Current calendar month.
    currentStart = new Date(Date.UTC(year, month, 1));
    currentEnd = new Date(Date.UTC(year, month + 1, 1));

    // Previous calendar month.
    previousStart = new Date(Date.UTC(year, month - 1, 1));
    previousEnd = currentStart;
  } else if (period === "yearly") {
    // Current calendar year.
    currentStart = new Date(Date.UTC(year, 0, 1));
    currentEnd = new Date(Date.UTC(year + 1, 0, 1));

    // Previous calendar year.
    previousStart = new Date(Date.UTC(year - 1, 0, 1));
    previousEnd = currentStart;
  } else {
    throw new Error("Period must be monthly or yearly.");
  }

  return {
    current: {
      $gte: currentStart,
      $lt: currentEnd,
    },
    previous: {
      $gte: previousStart,
      $lt: previousEnd,
    },
  };
};

// Calculate percentage change without dividing by zero.
const calculatePercentageChange = (current, previous) => {
  const currentAmount = Number(formatAmount(current));
  const previousAmount = Number(formatAmount(previous));

  if (previousAmount === 0) {
    return null;
  }

  return Number(
    (((currentAmount - previousAmount) / previousAmount) * 100).toFixed(2),
  );
};

module.exports = {
  parseDate,
  parseDateRange,
  formatAmount,
  getPeriodDateRanges,
  calculatePercentageChange,
};
