const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect private routes by verifying the JWT cookie
const protect = async (req, res, next) => {
    try{
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized. Please log in.',
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET is missing from environment variables.');

            return res.status(500).json({
                success: false,
                message: 'Authentication configuration error.',
            });
        }

        // Verify the JWT
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Find the user associated with the token
        const user = await User.findById(decoded.userId).select('-password');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User associated with this session no longer exists.',
            });
        }

        // Attach the authenticated user to the request
        req.user = user;

        next();
    } catch (error) {
        if (
            error.name === 'JsonWebTokenError' ||
            error.name === 'TokenExpiredError'
        ) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired session. Please log in again.',
            });
        }

        console.error('Authentication middleware error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Authentication failed.',
        });
    }
};

module.exports = { protect };