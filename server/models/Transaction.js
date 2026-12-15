const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
    {
        // The user who owns this transaction.
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'A transaction must belong to a user.'],
        },

        // Distinguishes money received from money spent.
        type: {
            type: String,
            required: [true, 'Please specify the transaction title.'],
            enum: {
                values: ['income', 'expense'],
                message: 'Transaction type must be income or expense.',
            },
        },

        title: {
            type: String,
            required: [true, 'please provide a transaction title.'],
            trim: true,
            maxlength: [100, 'Title cannot exceed 100 characters.'],
        },

         // Decimal128 helps avoid floating-point precision problems
        // when storing monetary values.
        amount: {
            type: mongoose.Schema.Types.Decimal128,
            required: [true, 'Please provide the transaction amount.'],
           validate: {
    validator: (value) =>
        value !== null &&
        Number.isFinite(Number(value.toString())) &&
        Number(value.toString()) > 0,
    message: 'Amount must be greater than zero.',
},
        },
        category: {
            type: String,
            required: [true, 'Please provide a transaction category.'],
            trim: true,
            maxlength: [50, 'Category cannot exceed 50 characters.'],
        },

        // ISO 4217 currency code. Defaults to US dollars.
        currency: {
            type: String,
            trim: true,
            uppercase: true,
            default: 'USD',
            match: [
                /^[A-Z]{3}$/,
                'Please provide a valid three-letter currency code.',
            ],
        },

        date: {
            type: Date,
            required: [true, 'Please provide the transaction date.'],
            default: Date.now,
        },

        notes: {
            type: String,
            trim: true,
            maxlength: [500, 'Notes cannot exceed 500 characters.'],
            default: '',
        },

        paymentMethod: {
            type: String,
            enum: {
                values: [
                    'cash',
                    'bank_transfer',
                    'card',
                    'mobile_money',
                    'other',
                ],
                message: 'Please provide a valid payment method.',
            },
            default: 'other',
        },
    },

    {
        timestamps: true,
    }
);

// Optimize queries that retrieve a user's transactions by date.
transactionSchema.index({ user: 1, date: -1 });

// Optimize filtering by transaction type and date.
transactionSchema.index({ user: 1, type: 1, date: -1 });

// Optimize category-based transaction filtering.
transactionSchema.index({ user: 1, category: 1, date: -1 });
const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;
