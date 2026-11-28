import userModel from '../models/userModel.js';

// Get a user by ID
export const getUser = async (req, res) => {
    try {
        const user = await userModel.findOne({ _id: req.user.id });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json({ user });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};  