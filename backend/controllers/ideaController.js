import ideaModel from '../models/ideaModel.js';

// Create a new idea
export const createIdea = async (req, res) => {
    try {
        const { title, description, userId } = req.body;

        // Check if the idea already exists
        const existingIdea = await ideaModel.findOne({ title });
        if (existingIdea) {
            return res.status(400).json({ message: 'Idea already exists' });
        }

        // Create a new idea
        const newIdea = new ideaModel({ title, description, user: userId });
        await newIdea.save();
        
        res.status(201).json({ message: 'Idea created successfully', idea: newIdea });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get an idea by ID
export const getIdeaById = async (req, res) => {
    try {
        const { id } = req.params;
        const idea = await ideaModel.findById(id).populate('user', 'name email');
        if (!idea) {
            return res.status(404).json({ message: 'Idea not found' });
        }
        res.status(200).json({ idea });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get all ideas
export const getAllIdeas = async (req, res) => {
    try {
        const ideas = await ideaModel.find().populate('user', 'name email');
        res.status(200).json({ ideas });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Update an idea by ID
export const updateIdeaById = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description } = req.body;

        const updatedIdea = await ideaModel.findByIdAndUpdate(
            id,
            { title, description },
            { new: true }
        );

        if (!updatedIdea) {
            return res.status(404).json({ message: 'Idea not found' });
        }

        res.status(200).json({ message: 'Idea updated successfully', idea: updatedIdea });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Delete an idea by ID
export const deleteIdeaById = async (req, res) => {
    try {
        const { id } = req.params;

        const deletedIdea = await ideaModel.findByIdAndDelete(id);

        if (!deletedIdea) {
            return res.status(404).json({ message: 'Idea not found' });
        }

        res.status(200).json({ message: 'Idea deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};