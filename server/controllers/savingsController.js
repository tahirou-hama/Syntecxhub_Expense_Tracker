
const mongoose = require('mongoose');

const SavingsGoal = require('../models/SavingsGoal');
const SavingsContribution = require('../models/SavingsContribution');

// Accept positive monetary amounts as strings with up to two decimals.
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

// Parse valid dates and reject impossible YYYY-MM-DD dates.
const parseDate = (value) => {
    if (typeof value !== 'string' || !value.trim()) {
        return null;
    }

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (match) {
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);

        const date = new Date(0);
        date.setUTCFullYear(year, month - 1, day);
        date.setUTCHours(0, 0, 0, 0);

        if (
            date.getUTCFullYear() !== year ||
            date.getUTCMonth() !== month - 1 ||
            date.getUTCDate() !== day
        ) {
            return null;
        }

        return date;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
};

// Convert Decimal128 amounts to strings before sending JSON.
const formatContribution = (contribution) => {
    const data = contribution.toObject();

    return {
        ...data,
        amount: data.amount.toString(),
    };
};

// Standard controller error handling.
const handleControllerError = (error, res, message) => {
    if (
        error.name === 'ValidationError' ||
        error.name === 'CastError'
    ) {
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

// Calculate a goal's saved amount from its contributions.
const calculateGoalProgress = async (goalId, userId) => {
    const result = await SavingsContribution.aggregate([
        {
            $match: {
                goal: new mongoose.Types.ObjectId(goalId),
                user: new mongoose.Types.ObjectId(userId),
            },
        },
        {
            $group: {
                _id: null,
                totalSaved: { $sum: '$amount' },
                contributionCount: { $sum: 1 },
            },
        },
    ]);

    const totalSaved = result[0]?.totalSaved?.toString() || '0.00';
    const contributionCount = result[0]?.contributionCount || 0;

    return {
        totalSaved,
        contributionCount,
    };
};

// Format a goal with calculated progress.
const formatGoal = async (goal) => {
    const progress = await calculateGoalProgress(
        goal._id,
        goal.user
    );

    const targetAmount = Number(goal.targetAmount.toString());
    const savedAmount = Number(progress.totalSaved);

    return {
        ...goal.toObject(),
        targetAmount: goal.targetAmount.toString(),
        totalSaved: progress.totalSaved,
        contributionCount: progress.contributionCount,
        remainingAmount: Math.max(
            0,
            targetAmount - savedAmount
        ).toFixed(2),
        progressPercentage: targetAmount > 0
            ? Number(
                Math.min(
                    100,
                    (savedAmount / targetAmount) * 100
                ).toFixed(2)
            )
            : 0,
    };
};

// --------------------------------------------------
// GOAL CONTROLLERS
// --------------------------------------------------

// POST /api/savings/goals
const createSavingsGoal = async (req, res) => {
    try {
        const {
            name,
            description,
            targetAmount,
            targetDate,
        } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            targetAmount === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a goal name and target amount.',
            });
        }

        const parsedAmount = parseAmount(targetAmount);

        if (!parsedAmount) {
            return res.status(400).json({
                success: false,
                message: 'Target amount must be positive with no more than two decimal places.',
            });
        }

        const goalData = {
            user: req.user._id,
            name,
            targetAmount: parsedAmount,
        };

        if (description !== undefined) {
            goalData.description = description;
        }

        if (targetDate !== undefined && targetDate !== '') {
            const parsedTargetDate = parseDate(targetDate);

            if (!parsedTargetDate) {
                return res.status(400).json({
                    success: false,
                    message: 'Please provide a valid target date.',
                });
            }

            goalData.targetDate = parsedTargetDate;
        }

        const goal = await SavingsGoal.create(goalData);

        return res.status(201).json({
            success: true,
            message: 'Savings goal created successfully.',
            goal: await formatGoal(goal),
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Create savings goal error:'
        );
    }
};

// GET /api/savings/goals
const getSavingsGoals = async (req, res) => {
    try {
        const goals = await SavingsGoal.find({
            user: req.user._id,
        }).sort({ createdAt: -1 });

        const formattedGoals = await Promise.all(
            goals.map(formatGoal)
        );

        const totalSavings = formattedGoals.reduce(
            (total, goal) =>
                total + Math.round(Number(goal.totalSaved) * 100),
            0
        );

        return res.status(200).json({
            success: true,
            count: formattedGoals.length,
            totalSavings: (totalSavings / 100).toFixed(2),
            goals: formattedGoals,
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Get savings goals error:'
        );
    }
};

// GET /api/savings/goals/:id
const getSavingsGoal = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid savings goal ID.',
            });
        }

        const goal = await SavingsGoal.findOne({
            _id: id,
            user: req.user._id,
        });

        if (!goal) {
            return res.status(404).json({
                success: false,
                message: 'Savings goal not found.',
            });
        }

        const contributions = await SavingsContribution.find({
            goal: goal._id,
            user: req.user._id,
        }).sort({ date: -1, createdAt: -1 });

        return res.status(200).json({
            success: true,
            goal: await formatGoal(goal),
            contributions: contributions.map(formatContribution),
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Get savings goal error:'
        );
    }
};

// PUT /api/savings/goals/:id
const updateSavingsGoal = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid savings goal ID.',
            });
        }

        const allowedFields = [
            'name',
            'description',
            'targetAmount',
            'targetDate',
        ];

        const updates = Object.keys(req.body).filter(
            (field) => allowedFields.includes(field)
        );

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one valid field to update.',
            });
        }

        const goal = await SavingsGoal.findOne({
            _id: id,
            user: req.user._id,
        });

        if (!goal) {
            return res.status(404).json({
                success: false,
                message: 'Savings goal not found.',
            });
        }

        for (const field of updates) {
            if (field === 'targetAmount') {
                const parsedAmount = parseAmount(
                    req.body.targetAmount
                );

                if (!parsedAmount) {
                    return res.status(400).json({
                        success: false,
                        message: 'Target amount must be positive with no more than two decimal places.',
                    });
                }

                goal.targetAmount = parsedAmount;
            } else if (field === 'targetDate') {
                if (
                    req.body.targetDate === null ||
                    req.body.targetDate === ''
                ) {
                    goal.targetDate = null;
                } else {
                    const parsedDate = parseDate(
                        req.body.targetDate
                    );

                    if (!parsedDate) {
                        return res.status(400).json({
                            success: false,
                            message: 'Please provide a valid target date.',
                        });
                    }

                    goal.targetDate = parsedDate;
                }
            } else {
                goal[field] = req.body[field];
            }
        }

        await goal.save();

        return res.status(200).json({
            success: true,
            message: 'Savings goal updated successfully.',
            goal: await formatGoal(goal),
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Update savings goal error:'
        );
    }
};

// DELETE /api/savings/goals/:id
const deleteSavingsGoal = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid savings goal ID.',
            });
        }

        let deleted = false;

        await session.withTransaction(async () => {
            const goal = await SavingsGoal.findOneAndDelete(
                {
                    _id: id,
                    user: req.user._id,
                },
                { session }
            );

            if (!goal) {
                return;
            }

            await SavingsContribution.deleteMany(
                {
                    goal: goal._id,
                    user: req.user._id,
                },
                { session }
            );

            deleted = true;
        });

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: 'Savings goal not found.',
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Savings goal and its contributions deleted successfully.',
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Delete savings goal error:'
        );
    } finally {
        await session.endSession();
    }
};

// --------------------------------------------------
// CONTRIBUTION CONTROLLERS
// --------------------------------------------------

// POST /api/savings/goals/:id/contributions
const createSavingsContribution = async (req, res) => {
    try {
        const { id } = req.params;
        const { amount, date, note } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid savings goal ID.',
            });
        }

        const parsedAmount = parseAmount(amount);

        if (!parsedAmount) {
            return res.status(400).json({
                success: false,
                message: 'Contribution amount must be positive with no more than two decimal places.',
            });
        }

        const goal = await SavingsGoal.findOne({
            _id: id,
            user: req.user._id,
        });

        if (!goal) {
            return res.status(404).json({
                success: false,
                message: 'Savings goal not found.',
            });
        }

        const contributionData = {
            user: req.user._id,
            goal: goal._id,
            amount: parsedAmount,
        };

        if (date !== undefined) {
            const parsedContributionDate = parseDate(date);

            if (!parsedContributionDate) {
                return res.status(400).json({
                    success: false,
                    message: 'Please provide a valid contribution date.',
                });
            }

            contributionData.date = parsedContributionDate;
        }

        if (note !== undefined) {
            contributionData.note = note;
        }

        const contribution = await SavingsContribution.create(
            contributionData
        );

        return res.status(201).json({
            success: true,
            message: 'Savings contribution added successfully.',
            contribution: formatContribution(contribution),
            goal: await formatGoal(goal),
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Create savings contribution error:'
        );
    }
};

// PUT /api/savings/contributions/:id
const updateSavingsContribution = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid savings contribution ID.',
            });
        }

        const allowedFields = ['amount', 'date', 'note'];

        const updates = Object.keys(req.body).filter(
            (field) => allowedFields.includes(field)
        );

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one valid field to update.',
            });
        }

        const contribution = await SavingsContribution.findOne({
            _id: id,
            user: req.user._id,
        });

        if (!contribution) {
            return res.status(404).json({
                success: false,
                message: 'Savings contribution not found.',
            });
        }

        for (const field of updates) {
            if (field === 'amount') {
                const parsedAmount = parseAmount(req.body.amount);

                if (!parsedAmount) {
                    return res.status(400).json({
                        success: false,
                        message: 'Contribution amount must be positive with no more than two decimal places.',
                    });
                }

                contribution.amount = parsedAmount;
            } else if (field === 'date') {
                const parsedDate = parseDate(req.body.date);

                if (!parsedDate) {
                    return res.status(400).json({
                        success: false,
                        message: 'Please provide a valid contribution date.',
                    });
                }

                contribution.date = parsedDate;
            } else {
                contribution.note = req.body.note;
            }
        }

        await contribution.save();

        const goal = await SavingsGoal.findOne({
            _id: contribution.goal,
            user: req.user._id,
        });

        return res.status(200).json({
            success: true,
            message: 'Savings contribution updated successfully.',
            contribution: formatContribution(contribution),
            goal: goal ? await formatGoal(goal) : null,
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Update savings contribution error:'
        );
    }
};

// DELETE /api/savings/contributions/:id
const deleteSavingsContribution = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid savings contribution ID.',
            });
        }

        const contribution = await SavingsContribution.findOneAndDelete({
            _id: id,
            user: req.user._id,
        });

        if (!contribution) {
            return res.status(404).json({
                success: false,
                message: 'Savings contribution not found.',
            });
        }

        const goal = await SavingsGoal.findOne({
            _id: contribution.goal,
            user: req.user._id,
        });

        return res.status(200).json({
            success: true,
            message: 'Savings contribution deleted successfully.',
            goal: goal ? await formatGoal(goal) : null,
        });
    } catch (error) {
        return handleControllerError(
            error,
            res,
            'Delete savings contribution error:'
        );
    }
};

module.exports = {
    createSavingsGoal,
    getSavingsGoals,
    getSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    createSavingsContribution,
    updateSavingsContribution,
    deleteSavingsContribution,
};
