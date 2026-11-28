import jsonwebtoken from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from './models/userModel.js';

export const generateToken = (user) => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured');
    }

    return jsonwebtoken.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '7d' },
    );
};

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const loginUser = async (req, res) => {
    try {
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body?.password === 'string' ? req.body.password : '';

        if (!isValidEmail(email) || !password) {
            return res.status(400).json({ message: 'A valid email and password are required' });
        }

        const user = await User.findOne({ email }).select('+password');
        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const token = generateToken(user);
        return res.status(200).json({ message: 'Login successful', token });
    } catch (error) {
        console.error('Login failed:', error.message);
        return res.status(500).json({ message: 'Unable to sign in right now' });
    }
};

export const signupUser = async (req, res) => {
    try {
        const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body?.password === 'string' ? req.body.password : '';
        const age = Number(req.body?.age);
        const location = typeof req.body?.location === 'string' ? req.body.location.trim() : '';
        const gender = typeof req.body?.gender === 'string' ? req.body.gender.trim() : '';

        if (
            !name ||
            name.length > 80 ||
            !isValidEmail(email) ||
            password.length < 6 ||
            !Number.isInteger(age) ||
            age < 1 ||
            age > 120 ||
            !location ||
            location.length > 120 ||
            !gender
        ) {
            return res.status(400).json({ message: 'Please provide valid account details' });
        }

        const existingUser = await User.findOne({ email }).select('_id');
        if (existingUser) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }

        const newUser = new User({ name, email, password, age, location, gender });
        await newUser.save();

        const token = generateToken(newUser);
        return res.status(201).json({ message: 'User created successfully', token });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'Please provide valid account details' });
        }

        console.error('Signup failed:', error.message);
        return res.status(500).json({ message: 'Unable to create your account right now' });
    }
};

export const authenticate = async (req, res, next) => {
    const bearerMatch = req.headers.authorization?.match(/^Bearer\s+(\S+)$/i);
    if (!bearerMatch) {
        return res.status(401).json({ message: 'A bearer access token is required' });
    }

    if (!process.env.JWT_SECRET) {
        return next(new Error('JWT_SECRET is not configured'));
    }

    let decoded;
    try {
        decoded = jsonwebtoken.verify(bearerMatch[1], process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ message: 'Invalid or expired access token' });
    }

    if (!mongoose.isValidObjectId(decoded.userId)) {
        return res.status(401).json({ message: 'Invalid or expired access token' });
    }

    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
        return res.status(401).json({ message: 'User account is no longer available' });
    }

    req.user = user;
    return next();
};
