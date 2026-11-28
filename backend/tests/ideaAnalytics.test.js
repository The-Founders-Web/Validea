import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import ideaModel from '../models/ideaModel.js';
import { getMyIdeaStats } from '../controllers/ideaController.js';
import { buildIdeaStats, getDemographicBreakdown } from '../utils/ideaAnalytics.js';

test('the private dashboard query is scoped to the authenticated owner', async () => {
    const originalFind = ideaModel.find;
    const userId = new mongoose.Types.ObjectId();
    let queryFilter;
    ideaModel.find = (filter) => {
        queryFilter = filter;
        return { select: async () => [] };
    };

    try {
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
        await getMyIdeaStats({ user: { _id: userId } }, response);

        assert.deepEqual(queryFilter, { user: userId });
        assert.equal(response.statusCode, 200);
        assert.equal(response.body.stats.ideaCount, 0);
    } finally {
        ideaModel.find = originalFind;
    }
});

test('demographic breakdowns require a minimum sample and combine small groups', () => {
    const fewVoters = Array.from({ length: 4 }, () => ({ age: 30, location: 'Paris', gender: 'Woman' }));
    assert.equal(getDemographicBreakdown(fewVoters).available, false);

    const voters = [
        ...Array.from({ length: 3 }, () => ({ age: 30, location: 'Paris', gender: 'Woman' })),
        ...Array.from({ length: 2 }, () => ({ age: 40, location: 'Rome', gender: 'Man' })),
    ];
    const breakdown = getDemographicBreakdown(voters);

    assert.equal(breakdown.available, true);
    assert.deepEqual(breakdown.ageBands, [
        { label: '25–34', count: 3 },
        { label: 'Other', count: 2 },
    ]);
    assert.deepEqual(breakdown.locations, [
        { label: 'Paris', count: 3 },
        { label: 'Other', count: 2 },
    ]);
});

test('idea analytics aggregate vote counts without exposing voter identities', () => {
    const votersById = new Map([
        ['voter-1', { age: 28, location: 'Paris', gender: 'Woman' }],
        ['voter-2', { age: 31, location: 'Paris', gender: 'Woman' }],
        ['voter-3', { age: 35, location: 'Paris', gender: 'Man' }],
        ['voter-4', { age: 44, location: 'Paris', gender: 'Woman' }],
        ['voter-5', { age: 52, location: 'Paris', gender: 'Woman' }],
    ]);
    const stats = buildIdeaStats([{
        _id: 'idea-1',
        title: 'A thoughtful idea',
        votes: [
            { user: 'voter-1', value: 1 },
            { user: 'voter-2', value: 1 },
            { user: 'voter-3', value: -1 },
            { user: 'voter-4', value: 1 },
            { user: 'voter-5', value: -1 },
        ],
    }], votersById);

    assert.deepEqual(
        { upvotes: stats.upvotes, downvotes: stats.downvotes, totalVotes: stats.totalVotes },
        { upvotes: 3, downvotes: 2, totalVotes: 5 },
    );
    assert.equal(stats.demographics.available, true);
    assert.equal(stats.demographics.upvotes.available, false);
    assert.equal(stats.demographics.downvotes.available, false);
    assert.equal(JSON.stringify(stats).includes('voter-1'), false);
});

test('community demographics count unique voters and apply thresholds per vote direction', () => {
    const votersById = new Map([
        ['voter-1', { age: 28, location: 'Paris', gender: 'Woman' }],
        ['voter-2', { age: 31, location: 'Paris', gender: 'Woman' }],
        ['voter-3', { age: 35, location: 'Paris', gender: 'Man' }],
        ['voter-4', { age: 44, location: 'Paris', gender: 'Woman' }],
    ]);
    const stats = buildIdeaStats([
        { _id: 'idea-1', title: 'First', votes: [
            { user: 'voter-1', value: 1 },
            { user: 'voter-2', value: 1 },
            { user: 'voter-3', value: -1 },
        ] },
        { _id: 'idea-2', title: 'Second', votes: [
            { user: 'voter-1', value: 1 },
            { user: 'voter-4', value: -1 },
        ] },
    ], votersById);

    assert.equal(stats.totalVotes, 5);
    assert.equal(stats.uniqueVoters, 4);
    assert.equal(stats.demographics.available, false);
    assert.equal(stats.demographics.upvotes.available, false);
});
