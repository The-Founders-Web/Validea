import userModel from '../models/userModel.js';

// Get a user by ID
export const getUser = async (req, res) => {
    try {
        const user = await userModel
            .findById(req.user._id)
            .select('_id name email age location gender createdAt');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json({ user });
    } catch (error) {
        console.error('Unable to load current user:', error.message);
        res.status(500).json({ message: 'Unable to load user right now' });
    }
};