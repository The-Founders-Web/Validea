import express from "express";
import { createIdea, getIdeaById, getAllIdeas, updateIdeaById, deleteIdeaById, voteOnIdea } from "../controllers/ideaController.js";
import { authenticate } from "../authenticate.js";

const router = express.Router();

// Create a new idea
router.post("/create", authenticate, createIdea);

// Get all ideas
router.get("/all", authenticate, getAllIdeas);

// Vote on an idea; voting the same way again removes the vote
router.post("/:id/vote", authenticate, voteOnIdea);

// Update an idea by ID
router.put("/:id", authenticate, updateIdeaById);

// Get an idea by ID
router.get("/:id", authenticate, getIdeaById);

// Delete an idea by ID
router.delete("/:id", authenticate, deleteIdeaById);

export default router;