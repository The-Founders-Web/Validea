import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import ideaModel from '../models/ideaModel.js';
import { voteOnIdea } from '../controllers/ideaController.js';
import { applyVote } from '../utils/ideaVotes.js';

test('a vote changes between up and down and toggles off on the same choice', () => {
    const idea = { votes: [], upvotes: 0, downvotes: 0 };

    applyVote(idea, 'user-1', 1);
    assert.deepEqual({ upvotes: idea.upvotes, downvotes: idea.downvotes }, { upvotes: 1, downvotes: 0 });

    applyVote(idea, 'user-1', -1);
    assert.deepEqual({ upvotes: idea.upvotes, downvotes: idea.downvotes }, { upvotes: 0, downvotes: 1 });

    applyVote(idea, 'user-1', -1);
    assert.deepEqual({ upvotes: idea.upvotes, downvotes: idea.downvotes }, { upvotes: 0, downvotes: 0 });
    assert.equal(idea.votes.length, 0);
});

test('votes from separate users are tracked independently', () => {
    const idea = { votes: [], upvotes: 0, downvotes: 0 };

    applyVote(idea, 'user-1', 1);
    applyVote(idea, 'user-2', 1);
    applyVote(idea, 'user-3', -1);

    assert.deepEqual({ upvotes: idea.upvotes, downvotes: idea.downvotes }, { upvotes: 2, downvotes: 1 });
    assert.equal(idea.votes.length, 3);
});

test('the vote API returns the updated counts and current user vote', async () => {
    const originalFindById = ideaModel.findById;
    const authorId = new mongoose.Types.ObjectId();
    const voterId = new mongoose.Types.ObjectId();
    const idea = {
        _id: new mongoose.Types.ObjectId(),
        user: authorId,
        votes: [],
        upvotes: 0,
        downvotes: 0,
        save: async () => {},
        populate: async () => idea,
        toObject() {
            return {
                _id: this._id,
                user: this.user,
                votes: this.votes.map((entry) => ({ ...entry })),
                upvotes: this.upvotes,
                downvotes: this.downvotes,
            };
        },
    };

    ideaModel.findById = () => ({ select: async () => idea });

    try {
        for (const [vote, expected] of [
            ['up', { upvotes: 1, downvotes: 0, myVote: 'up' }],
            ['down', { upvotes: 0, downvotes: 1, myVote: 'down' }],
            ['down', { upvotes: 0, downvotes: 0, myVote: null }],
        ]) {
            const response = {
                statusCode: 200,
                body: null,
                status(code) {
                    this.statusCode = code;
                    return this;
                },
                json(body) {
                    this.body = body;
                    return this;
                },
            };

            await voteOnIdea(
                {
                    params: { id: String(idea._id) },
                    body: { vote },
                    user: { _id: voterId },
                },
                response,
            );

            assert.equal(response.statusCode, 200);
            assert.deepEqual(
                {
                    upvotes: response.body.idea.upvotes,
                    downvotes: response.body.idea.downvotes,
                    myVote: response.body.idea.myVote,
                },
                expected,
            );
        }
    } finally {
        ideaModel.findById = originalFindById;
    }
});
