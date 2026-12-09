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

const reportService = {
    getReportSummary,
    getMonthlyTrends,
    getExpensesByCategory,
};

export default reportService;
