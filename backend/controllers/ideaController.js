import mongoose from 'mongoose';
import ideaModel from '../models/ideaModel.js';
import userModel from '../models/userModel.js';
import { buildIdeaStats } from '../utils/ideaAnalytics.js';
import { applyVote } from '../utils/ideaVotes.js';

function serializeIdea(idea, userId) {
    const result = idea.toObject();
    const vote = result.votes?.find((entry) => String(entry.user) === String(userId))?.value;

    delete result.votes;
    result.myVote = vote === 1 ? 'up' : vote === -1 ? 'down' : null;
    return result;
}

function readIdeaFields(body, partial = false) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'An idea title and description are required' };
    }

    const updates = {};
    for (const field of ['title', 'description']) {
        if (partial && !Object.hasOwn(body, field)) continue;

        const value = typeof body[field] === 'string' ? body[field].trim() : '';
        const maxLength = field === 'title' ? 120 : 2000;
        if (!value || value.length > maxLength) {
            return { error: `${field === 'title' ? 'Title' : 'Description'} must be between 1 and ${maxLength} characters` };
        }
        updates[field] = value;
    }

    if (!Object.keys(updates).length) {
        return { error: 'Provide a title or description to update' };
    }

    return { updates };
}

async function findOwnedIdea(id, userId, res) {
    if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({ message: 'Invalid idea ID' });
        return null;
    }

    const idea = await ideaModel.findById(id).select('user');
    if (!idea) {
        res.status(404).json({ message: 'Idea not found' });
        return null;
    }
    if (!idea.user?.equals(userId)) {
        res.status(403).json({ message: 'You can only change your own ideas' });
        return null;
    }

    return idea;
}

function handleServerError(res, error, operation) {
    if (error.name === 'VersionError') {
        return res.status(409).json({ message: 'This idea changed while you were updating it. Please try again.' });
    }
    if (error.name === 'ValidationError') {
        return res.status(400).json({ message: 'Please provide a valid title and description' });
    }

    console.error(`${operation} failed:`, error.message);
    return res.status(500).json({ message: 'Unable to complete this idea request right now' });
}

export const createIdea = async (req, res) => {
    const { updates, error } = readIdeaFields(req.body);
    if (error) return res.status(400).json({ message: error });

    try {
        const idea = new ideaModel({ ...updates, user: req.user._id });
        await idea.save();
        await idea.populate('user', 'name email');
        return res.status(201).json({
            message: 'Idea created successfully',
            idea: serializeIdea(idea, req.user._id),
        });
    } catch (requestError) {
        return handleServerError(res, requestError, 'Create idea');
    }
};

export const getIdeaById = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid idea ID' });
    }

    try {
        const idea = await ideaModel
            .findById(req.params.id)
            .select('+votes')
            .populate('user', 'name email');
        if (!idea) {
            return res.status(404).json({ message: 'Idea not found' });
        }

        return res.status(200).json({ idea: serializeIdea(idea, req.user._id) });
    } catch (error) {
        return handleServerError(res, error, 'Get idea');
    }
};

export const getAllIdeas = async (req, res) => {
    try {
        const ideas = await ideaModel
            .find()
            .select('+votes')
            .populate('user', 'name email')
            .sort({ updatedAt: -1 });

        return res.status(200).json({
            ideas: ideas.map((idea) => serializeIdea(idea, req.user._id)),
        });
    } catch (error) {
        return handleServerError(res, error, 'List ideas');
    }
};

async function getVotersById(ideas) {
    const voterIds = [
        ...new Set(
            ideas.flatMap((idea) => (idea.votes || []).map((vote) => String(vote.user))),
        ),
    ];
    if (!voterIds.length) return new Map();

    const voters = await userModel
        .find({ _id: { $in: voterIds } })
        .select('age location gender');
    return new Map(voters.map((voter) => [String(voter._id), voter]));
}

export const getIdeaStats = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid idea ID' });
    }

    try {
        const idea = await ideaModel.findById(req.params.id).select('+votes');
        if (!idea) {
            return res.status(404).json({ message: 'Idea not found' });
        }

        const votersById = await getVotersById([idea]);
        const stats = buildIdeaStats([idea], votersById);
        return res.status(200).json({
            stats: {
                ...stats,
                isOwner: idea.user?.equals?.(req.user._id) || String(idea.user) === String(req.user._id),
                idea: { _id: String(idea._id), title: idea.title },
            },
        });
    } catch (error) {
        return handleServerError(res, error, 'Get idea analytics');
    }
};

export const getMyIdeaStats = async (req, res) => {
    try {
        const ideas = await ideaModel.find({ user: req.user._id }).select('+votes');
        const votersById = await getVotersById(ideas);
        return res.status(200).json({ stats: buildIdeaStats(ideas, votersById) });
    } catch (error) {
        return handleServerError(res, error, 'Get dashboard analytics');
    }
};

export const getCommunityIdeaStats = async (req, res) => {
    try {
        const ideas = await ideaModel.find().select('+votes');
        const votersById = await getVotersById(ideas);
        return res.status(200).json({ stats: buildIdeaStats(ideas, votersById) });
    } catch (error) {
        return handleServerError(res, error, 'Get community analytics');
    }
};

export const updateIdeaById = async (req, res) => {
    try {
        const existingIdea = await findOwnedIdea(req.params.id, req.user._id, res);
        if (!existingIdea) return;

        const { updates, error } = readIdeaFields(req.body, true);
        if (error) return res.status(400).json({ message: error });

        const idea = await ideaModel
            .findOneAndUpdate(
                { _id: req.params.id, user: req.user._id },
                { $set: updates },
                { new: true, runValidators: true },
            )
            .select('+votes')
            .populate('user', 'name email');

        if (!idea) {
            return res.status(404).json({ message: 'Idea not found' });
        }

        return res.status(200).json({
            message: 'Idea updated successfully',
            idea: serializeIdea(idea, req.user._id),
        });
    } catch (error) {
        return handleServerError(res, error, 'Update idea');
    }
};

export const deleteIdeaById = async (req, res) => {
    try {
        const existingIdea = await findOwnedIdea(req.params.id, req.user._id, res);
        if (!existingIdea) return;

        const deletedIdea = await ideaModel.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id,
        });
        if (!deletedIdea) {
            return res.status(404).json({ message: 'Idea not found' });
        }

        return res.status(200).json({ message: 'Idea deleted successfully' });
    } catch (error) {
        return handleServerError(res, error, 'Delete idea');
    }
};

export const voteOnIdea = async (req, res) => {
    const value = req.body?.vote === 'up' ? 1 : req.body?.vote === 'down' ? -1 : null;
    if (value === null) {
        return res.status(400).json({ message: 'Vote must be either "up" or "down"' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid idea ID' });
    }

    try {
        const idea = await ideaModel.findById(req.params.id).select('+votes');
        if (!idea) {
            return res.status(404).json({ message: 'Idea not found' });
        }

        const userId = req.user._id;
        applyVote(idea, userId, value);
        await idea.save();
        await idea.populate('user', 'name email');
        return res.status(200).json({
            message: 'Vote saved successfully',
            idea: serializeIdea(idea, userId),
        });
    } catch (error) {
        return handleServerError(res, error, 'Vote on idea');
    }
};
