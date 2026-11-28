import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import ideaModel from '../models/ideaModel.js';
import { deleteIdeaById } from '../controllers/ideaController.js';

function createResponse() {
    return {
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
}

test('a user cannot delete an idea owned by someone else', async () => {
    const originalFindById = ideaModel.findById;
    const originalFindOneAndDelete = ideaModel.findOneAndDelete;
    let deleteAttempted = false;
    const ideaId = new mongoose.Types.ObjectId();

    ideaModel.findById = () => ({
        select: async () => ({ user: { equals: () => false } }),
    });
    ideaModel.findOneAndDelete = async () => {
        deleteAttempted = true;
    };

    try {
        const response = createResponse();
        await deleteIdeaById(
            { params: { id: String(ideaId) }, user: { _id: new mongoose.Types.ObjectId() } },
            response,
        );

        assert.equal(response.statusCode, 403);
        assert.equal(deleteAttempted, false);
    } finally {
        ideaModel.findById = originalFindById;
        ideaModel.findOneAndDelete = originalFindOneAndDelete;
    }
});

test('delete queries are constrained to the authenticated owner', async () => {
    const originalFindById = ideaModel.findById;
    const originalFindOneAndDelete = ideaModel.findOneAndDelete;
    const ideaId = new mongoose.Types.ObjectId();
    const userId = new mongoose.Types.ObjectId();
    let deleteFilter;

    ideaModel.findById = () => ({
        select: async () => ({ user: { equals: (candidate) => candidate.equals(userId) } }),
    });
    ideaModel.findOneAndDelete = async (filter) => {
        deleteFilter = filter;
        return { _id: ideaId };
    };

    try {
        const response = createResponse();
        await deleteIdeaById(
            { params: { id: String(ideaId) }, user: { _id: userId } },
            response,
        );

        assert.equal(response.statusCode, 200);
        assert.equal(String(deleteFilter._id), String(ideaId));
        assert.equal(String(deleteFilter.user), String(userId));
    } finally {
        ideaModel.findById = originalFindById;
        ideaModel.findOneAndDelete = originalFindOneAndDelete;
    }
});
