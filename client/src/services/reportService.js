import api from './api';

// Retrieve financial summary statistics.
const getReportSummary = async (params = {}) => {
    const response = await api.get('/reports/summary', {
        params,
    });

    return response.data;
};

// Retrieve monthly income and expense trends.
const getMonthlyTrends = async (params = {}) => {
    const response = await api.get('/reports/monthly-trends', {
        params,
    });

    return response.data;
};

// Retrieve expense distribution by category.
const getExpensesByCategory = async (params = {}) => {
    const response = await api.get('/reports/expenses-by-category', {
        params,
    });

    return response.data;
};

// Compare the current month/year with the previous month/year.
const getPeriodComparisons = async (period) => {
    const response = await api.get('/reports/comparisons', {
        params: { period },
    });

    return response.data;
};

// Retrieve spending insights and recommendations.
const getSpendingInsights = async () => {
    const response = await api.get('/reports/insights');

    return response.data;
};

const reportService = {
    getReportSummary,
    getMonthlyTrends,
    getExpensesByCategory,
    getPeriodComparisons,
    getSpendingInsights,
};

export default reportService;
