import userModel from '../models/userModel.js';

// Create a new user
export const createUser = async (req, res) => {
    try {
        const { name, email, password, age, location, gender } = req.body;

        // Check if the user already exists
        const existingUser = await userModel.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }
        
        // Create a new user
        const newUser = new userModel({ name, email, password, age, location, gender });
        await newUser.save();
        
        res.status(201).json({ message: 'User created successfully', user: newUser });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};


// Get a user by ID
export const getUserByEmail = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await userModel.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json({ user });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};  