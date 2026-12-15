
const mongoose = require('mongoose');

const savingsGoalSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },

        name: {
            type: String,
            required: [true, 'Please provide a savings goal name.'],
            trim: true,
            maxlength: [80, 'Goal name cannot exceed 80 characters.'],
        },

        description: {
            type: String,
            trim: true,
            maxlength: [500, 'Description cannot exceed 500 characters.'],
            default: '',
        },

        targetAmount: {
            type: mongoose.Schema.Types.Decimal128,
            required: true,
        },

        targetDate: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

savingsGoalSchema.index({ user: 1, createdAt: -1 });

const SavingsGoal = mongoose.model('SavingsGoal', savingsGoalSchema);

module.exports = SavingsGoal;
