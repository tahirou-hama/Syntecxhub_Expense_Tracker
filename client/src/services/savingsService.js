
import api from './api';

// Savings goals

const getSavingsGoals = async () => {
    const response = await api.get('/savings/goals');

    return response.data;
};

const getSavingsGoal = async (goalId) => {
    const response = await api.get(
        `/savings/goals/${encodeURIComponent(goalId)}`
    );

    return response.data;
};

const createSavingsGoal = async (goalData) => {
    const response = await api.post('/savings/goals', goalData);

    return response.data;
};

const updateSavingsGoal = async (goalId, goalData) => {
    const response = await api.put(
        `/savings/goals/${encodeURIComponent(goalId)}`,
        goalData
    );

    return response.data;
};

const deleteSavingsGoal = async (goalId) => {
    const response = await api.delete(
        `/savings/goals/${encodeURIComponent(goalId)}`
    );

    return response.data;
};

// Savings contributions

const createSavingsContribution = async (goalId, contributionData) => {
    const response = await api.post(
        `/savings/goals/${encodeURIComponent(goalId)}/contributions`,
        contributionData
    );

    return response.data;
};

const updateSavingsContribution = async (
    contributionId,
    contributionData
) => {
    const response = await api.put(
        `/savings/contributions/${encodeURIComponent(contributionId)}`,
        contributionData
    );

    return response.data;
};

const deleteSavingsContribution = async (contributionId) => {
    const response = await api.delete(
        `/savings/contributions/${encodeURIComponent(contributionId)}`
    );

    return response.data;
};

const savingsService = {
    getSavingsGoals,
    getSavingsGoal,
    createSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    createSavingsContribution,
    updateSavingsContribution,
    deleteSavingsContribution,
};

export default savingsService;
