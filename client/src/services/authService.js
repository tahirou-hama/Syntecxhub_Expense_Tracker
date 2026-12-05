import api from './api';

// Register a new user
const register = async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
};

// Log in an existing user
const login = async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
};

// Log out the current user
const logout = async () => {
    const response = await api.post('/auth/logout');
    return response.data;
};

// Retrieve the currently authenticated user
const getCurrentUser = async() => {
    const response = await api.get('/auth/me');
    return response.data;
};

const authService = {
    register,
    login,
    logout,
    getCurrentUser,
};

export default authService;