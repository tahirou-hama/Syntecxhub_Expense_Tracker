const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { 
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
} = require('../controllers/authController');

const router = express.Router();

// Register a new user
router.post('/register', registerUser);

// Log in an existing user
router.post('/login', loginUser);

// Logout user
router.post('/logout', logoutUser);

// Get the currently authenticated user
router.get('/me', protect, getCurrentUser);

module.exports = router;