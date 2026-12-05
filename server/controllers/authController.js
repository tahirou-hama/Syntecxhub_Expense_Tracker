const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Cookie configuration

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 *1000, // 7days
};

// Generate JWT and store it in an HTTP-only cookie
const sendTokenCookie = (userId, res) => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is missing from environment variables.');
    }

    const token = jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: '7d'}
    );
    res.cookie('token', token, cookieOptions);
};

// @desc Register a new user
// @route POST /api/auth/register
// @access Public
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide your name, email, and password.',
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.',
            });
        }

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
        });

        return res.status(201).json({
            success: true,
            message: 'Account created successfully.',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                profileImage: user.profileImage,
            },
        });
    } catch (error) {
        console.error('Registration error:', error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.',
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while creating your account.',
        });
    }
};

// @desc Authenticate an existing user
// @route POST /api/auth/login
// @access Public

const loginUser = async (req, res) => {
    try {
        const {email, password} = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide your email and password.',
            });
        }

        // Explicitly retrieve the password hash (select: false in User model)
        const user = await User.findOne({
            email: email.trim().toLowerCase(),
        }).select('+password');
        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.',
            });
        }

        sendTokenCookie(user._id.toString(), res);

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                profileImage: user.profileImage,
            },
        });
    } catch (error) {
        console.error('Login error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while logging in.',
        });
    }
};

// @desc Log out the current user
// @route POST /api/auth/logout
// @access Public
const logoutUser = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        path: '/',
    });

    return res.status(200).json({
        success:true,
        message: 'Logged out successfully.',
    });
};

// @desc Get the currently authenticated user
// @route GET /api/auth/me
// @access Private
const getCurrentUser = async (req, res) => {
    return res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            profileImage: req.user.profileImage,
        },
    });
};

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
};