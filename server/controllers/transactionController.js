const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');


// Only accept positive monetary amounts with up to two decimal places.
// Amounts must be strings to avoid JavaScript floating-point precision issues.
const parseAmount = (value) => {
    if (
        typeof value !== 'string' ||
        !/^\d+(?:\.\d{1,2})?$/.test(value.trim())
    ) {
        return null;
    }

    const normalizedAmount = value.trim();
    const numericAmount = Number(normalizedAmount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return null;
    }

    return mongoose.Types.Decimal128.fromString(normalizedAmount);
};

// Parse dates and reject impossible YYYY-MM-DD calendar dates.
const parseDate = (value) => {
    if (typeof value !== 'string' || !value.trim()) {
        return null;
    }

    const dateOnlyMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (dateOnlyMatch) {
        const year = Number(dateOnlyMatch[1]);
        const month = Number(dateOnlyMatch[2]);
        const day = Number(dateOnlyMatch[3]);

        const parsedDate = new Date(0);
        parsedDate.setUTCFullYear(year, month - 1, day);
        parsedDate.setUTCHours(0, 0, 0, 0);

        // Detect dates that JavaScript would otherwise normalize.
        if (
            parsedDate.getUTCFullYear() !== year ||
            parsedDate.getUTCMonth() !== month - 1 ||
            parsedDate.getUTCDate() !== day
        ) {
            return null;
        }

        return parsedDate;
    }

    const parsedDate = new Date(value);

    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
};

// Escape special regex characters before using user input in a search.
const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Convert Decimal128 to a string before sending it to React.
const formatTransaction = (transaction) => {
    const data = transaction.toObject();

    return {
        ...data,
        amount: data.amount.toString(),
    };
};

// Return consistent validation and server errors.
const handleControllerError = (error, res, message) => {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }

    console.error(message, error.message);

    return res.status(500).json({
        success: false,
        message: 'An unexpected server error occurred.',
    });
};


// POST /api/transactions
// Create a transaction for the authenticated user.
const createTransaction = async (req, res) => {
    try {
        const {
            type,
            title,
            amount,
            category,
            currency,
            date,
            notes,
            paymentMethod,
        } = req.body;

        if (!type || !title || amount === undefined || !category) {
            return res.status(400).json({
                success: false,
                message: 'Please provide the transaction type, title, amount, and category.',
            });
        }

        const parsedAmount = parseAmount(amount);

        if (!parsedAmount) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be a positive number with no more than two decimal places.',
            });
        }

        const transactionData = {
            user: req.user._id,
            type,
            title,
            amount: parsedAmount,
            category,
        };

        if (currency !== undefined) transactionData.currency = currency;
        if (date !== undefined) transactionData.date = date;
        if (notes !== undefined) transactionData.notes = notes;
        if (paymentMethod !== undefined) {
            transactionData.paymentMethod = paymentMethod;
        }

        const transaction = await Transaction.create(transactionData);

        return res.status(201).json({
            success: true,
            message: 'Transaction created successfully.',
            transaction: formatTransaction(transaction),
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Create transaction error:'
        );
    }
};

// GET /api/transactions
// Retrieve only the authenticated user's transactions.
// Optional filters: search, type, category, startDate, endDate, page, limit.

const getTransactions = async (req, res) => {
    try {
        const {
            type,
            category,
            search,
            startDate,
            endDate,
            page = '1',
            limit = '20',
        } = req.query;

        const filter = {
            user: req.user._id,
        };
        // Search transaction titles, ignoring letter case.
        if (search !== undefined) {
        if (typeof search !== 'string') {
            return res.status(400).json({
            success: false,
            message: 'Search must be a valid text value.',
        });
    }

    const normalizedSearch = search.trim();

    if (normalizedSearch.length > 100) {
        return res.status(400).json({
            success: false,
            message: 'Search cannot exceed 100 characters.',
        });
    }

    if (normalizedSearch) {
        filter.title = {
            $regex: escapeRegex(normalizedSearch),
            $options: 'i',
        };
    }
}

        if (type) {
            if (!['income', 'expense'].includes(type)) {
                return res.status(400).json({
                    success: false,
                    message: 'Type must be income or expense.',
                });
            }

            filter.type = type;
        }

        if (category) {
            filter.category = category;
        }

        if (startDate || endDate) {
            filter.date = {};

            if (startDate) {
                const parsedStartDate = parseDate(startDate);

                if (!parsedStartDate) {
                    return res.status(400).json({
                        success: false,
                        message: 'Please provide a valid start date.',
                    });
                }

                filter.date.$gte = parsedStartDate;
            }

            if (endDate) {
                const parsedEndDate = parseDate(endDate);

                if (!parsedEndDate) {
                    return res.status(400).json({
                        success: false,
                        message: 'Please provide a valid end date.',
                    });
                }

                // Include the entire end date when YYYY-MM-DD is supplied.
                if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
                    parsedEndDate.setUTCHours(23, 59, 59, 999);
                }

                filter.date.$lte = parsedEndDate;
            }

            if (
                filter.date.$gte &&
                filter.date.$lte &&
                filter.date.$gte > filter.date.$lte
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Start date cannot be later than end date.',
                });
            }
        }

        const parsedPage = Number(page);
        const parsedLimit = Number(limit);

        if (
            !Number.isInteger(parsedPage) ||
            parsedPage < 1 ||
            !Number.isInteger(parsedLimit) ||
            parsedLimit < 1 ||
            parsedLimit > 100
        ) {
            return res.status(400).json({
                success: false,
                message: 'Page must be positive and limit must be between 1 and 100.',
            });
        }

        const skip = (parsedPage - 1) * parsedLimit;

        const [transactions, total] = await Promise.all([
            Transaction.find(filter)
                .sort({ date: -1, createdAt: -1 })
                .skip(skip)
                .limit(parsedLimit),
            Transaction.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            count: transactions.length,
            total,
            page: parsedPage,
            totalPages: Math.ceil(total / parsedLimit),
            transactions: transactions.map(formatTransaction),
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Get transactions error:'
        );
    }
};

// PUT /api/transactions/:id
// Update a transaction only if it belongs to the authenticated user.
const updateTransaction = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid transaction ID.',
            });
        }

        const allowedFields = [
            'type',
            'title',
            'amount',
            'category',
            'currency',
            'date',
            'notes',
            'paymentMethod',
        ];

        const updates = Object.keys(req.body).filter((field) =>
            allowedFields.includes(field)
        );

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one valid field to update.',
            });
        }

        const transaction = await Transaction.findOne({
            _id: id,
            user: req.user._id,
        });

        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found.',
            });
        }

        for (const field of updates) {
            if (field === 'amount') {
                const parsedAmount = parseAmount(req.body.amount);

                if (!parsedAmount) {
                    return res.status(400).json({
                        success: false,
                        message: 'Amount must be a positive number with no more than two decimal places.',
                    });
                }

                transaction.amount = parsedAmount;
            } else {
                transaction[field] = req.body[field];
            }
        }

        await transaction.save();

        return res.status(200).json({
            success: true,
            message: 'Transaction updated successfully.',
            transaction: formatTransaction(transaction),
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Update transaction error:'
        );
    }
};

// DELETE /api/transactions/:id
// Delete a transaction only if it belongs to the authenticated user.
const deleteTransaction = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid transaction ID.',
            });
        }

        const transaction = await Transaction.findOneAndDelete({
            _id: id,
            user: req.user._id,
        });

        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found.',
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Transaction deleted successfully.',
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Delete transaction error:'
        );
    }
};

module.exports = {
    createTransaction,
    getTransactions,
    updateTransaction,
    deleteTransaction,
};
