
const mongoose = require('mongoose');

const savingsContributionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },

        goal: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'SavingsGoal',
            required: true,
        },

        amount: {
            type: mongoose.Schema.Types.Decimal128,
            required: true,
        },

        date: {
            type: Date,
            required: true,
            default: Date.now,
        },

        note: {
            type: String,
            trim: true,
            maxlength: [300, 'Note cannot exceed 300 characters.'],
            default: '',
        },
    },
    {
        timestamps: true,
    }
);

savingsContributionSchema.index({
    user: 1,
    goal: 1,
    date: -1,
});

const SavingsContribution = mongoose.model(
    'SavingsContribution',
    savingsContributionSchema
);

module.exports = SavingsContribution;
