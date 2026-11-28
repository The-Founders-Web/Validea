import mongoose from "mongoose";

const VoteSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: "User",
        },
        value: {
            type: Number,
            required: true,
            enum: [-1, 1],
        },
    },
    { _id: false }
);

const IdeaSchema = mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120,
        },
        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: "User",
        },
        upvotes: {
            type: Number,
            default: 0,
            min: 0,
        },
        downvotes: {
            type: Number,
            default: 0,
            min: 0,
        },
        votes: {
            type: [VoteSchema],
            default: [],
            select: false,
        },
    },
    {
        timestamps: true,
        optimisticConcurrency: true,
    }
);

const Idea = mongoose.model("Idea", IdeaSchema);

export default Idea;