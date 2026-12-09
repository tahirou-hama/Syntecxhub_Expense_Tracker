import api from './api';

// Retrieve budgets for a selected month and year.
const getBudgets = async (month, year) => {
    const response = await api.get('/budgets', {
        params: {
            month,
            year,
        },
    });

    return response.data;
};

// Retrieve one budget by ID.
const getBudget = async (budgetId) => {
    const response = await api.get(
        `/budgets/${encodeURIComponent(budgetId)}`
    );

    return response.data;
};

// Create a monthly budget.
const createBudget = async (budgetData) => {
    const response = await api.post('/budgets', budgetData);

    return response.data;
};

// Update an existing budget.
const updateBudget = async (budgetId, budgetData) => {
    const response = await api.put(
        `/budgets/${encodeURIComponent(budgetId)}`,
        budgetData
    );

    return response.data;
};

// Delete a budget.
const deleteBudget = async (budgetId) => {
    const response = await api.delete(
        `/budgets/${encodeURIComponent(budgetId)}`
    );

    return response.data;
};

const budgetService = {
    getBudgets,
    getBudget,
    createBudget,
    updateBudget,
    deleteBudget,
};

export default budgetService;
