import jsonwebtoken from 'jsonwebtoken';
import User from './models/userModel.js';

export const generateToken = (user) => {
    const payload = {
        userId: user._id,
        email: user.email,
    };

    const token = jsonwebtoken.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
    return token;
}

export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find the user by email
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        // Check if the password is correct
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Invalid password' });
        }
        
        req.user = user;

        // Generate a JWT token
        const token = generateToken(user);
        return res.status(200).json({ message: 'Login successful', token });
    } catch (error) {
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
}

// Signup route controller
export const signupUser = async (req, res) => {
    try {
        const { name, email, password, age, location, gender } = req.body;

        // Check if the user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Create a new user
        const newUser = new User({ name, email, password, age, location, gender });
        await newUser.save();

        req.user = newUser;

        // Generate a JWT token for the new user
        const token = generateToken(newUser);
        return res.status(201).json({ message: 'User created successfully', token });
    } catch (error) {
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
}


// Middleware to authenticate the token

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer token is expected in the format "Bearer <token>"

    if (!token) {
        return res.status(401).json({ message: 'Unauthorized: Access token is missing' });
    }
    try {
        const decoded = jsonwebtoken.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({ message: 'Unauthorized: User not found' });
        }
        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Unauthorized: Invalid token' });
    }
}