import express from "express";
import { createIdea, getIdeaById, getAllIdeas, getIdeaStats, getMyIdeaStats, getCommunityIdeaStats, updateIdeaById, deleteIdeaById, voteOnIdea } from "../controllers/ideaController.js";
import { authenticate } from "../authenticate.js";

const router = express.Router();

// Create a new idea
router.post("/create", authenticate, createIdea);

// Get all ideas
router.get("/all", authenticate, getAllIdeas);

// Owner-only analytics dashboard
router.get("/analytics/mine", authenticate, getMyIdeaStats);
router.get("/analytics/community", authenticate, getCommunityIdeaStats);

// Vote on an idea; voting the same way again removes the vote
router.post("/:id/vote", authenticate, voteOnIdea);

// Aggregated analytics for an idea; demographics are thresholded by the controller
router.get("/:id/stats", authenticate, getIdeaStats);

// Update an idea by ID
router.put("/:id", authenticate, updateIdeaById);

// Get an idea by ID
router.get("/:id", authenticate, getIdeaById);

// Delete an idea by ID
router.delete("/:id", authenticate, deleteIdeaById);

export default router;