
const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema(
    {
        // The user who owns this budget.
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'A budget must belong to a user.'],
        },

        // Must match the category of expense transactions.
        category: {
            type: String,
            required: [true, 'Please provide a budget category.'],
            trim: true,
            maxlength: [50, 'Category cannot exceed 50 characters.'],
        },

        // Monthly spending limit.
        amount: {
            type: mongoose.Schema.Types.Decimal128,
            required: [true, 'Please provide the budget amount.'],
            validate: {
                validator: (value) =>
                    value !== null &&
                    Number.isFinite(Number(value.toString())) &&
                    Number(value.toString()) > 0,
                message: 'Budget amount must be greater than zero.',
            },
        },

        // Month: January = 1, December = 12.
        month: {
            type: Number,
            required: [true, 'Please provide the budget month.'],
            min: [1, 'Month must be between 1 and 12.'],
            max: [12, 'Month must be between 1 and 12.'],
            validate: {
                validator: Number.isInteger,
                message: 'Month must be a whole number.',
            },
        },

        // Four-digit calendar year.
        year: {
            type: Number,
            required: [true, 'Please provide the budget year.'],
            min: [2000, 'Year must be 2000 or later.'],
            max: [9999, 'Please provide a valid year.'],
            validate: {
                validator: Number.isInteger,
                message: 'Year must be a whole number.',
            },
        },

        // This application currently uses US dollars.
        currency: {
            type: String,
            default: 'USD',
            enum: {
                values: ['USD'],
                message: 'Budget currency must be USD.',
            },
        },
    },
    {
        timestamps: true,
    }
);

// A user can have only one budget per category and month.
budgetSchema.index(
    { user: 1, category: 1, month: 1, year: 1 },
    { unique: true }
);

// Optimize monthly budget retrieval.
budgetSchema.index({ user: 1, year: 1, month: 1 });

const Budget = mongoose.model('Budget', budgetSchema);

module.exports = Budget;
