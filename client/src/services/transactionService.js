
import api from './api';

const getTransactions = async (params = {}) => {
    const response = await api.get('/transactions', {
        params,
    });

    return response.data;
};

const exportTransactions = async (params = {}) => {
    const response = await api.get('/transactions/export', {
        params,
        responseType: 'blob',
    });

    return response;
};

const createTransaction = async (transactionData) => {
    const response = await api.post('/transactions', transactionData);

    return response.data;
};

const updateTransaction = async (transactionId, transactionData) => {
    const response = await api.put(
        `/transactions/${transactionId}`,
        transactionData
    );

    return response.data;
};

const deleteTransaction = async (transactionId) => {
    const response = await api.delete(
        `/transactions/${transactionId}`
    );

    return response.data;
};

const transactionService = {
    getTransactions,
    exportTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
};

export default transactionService;
