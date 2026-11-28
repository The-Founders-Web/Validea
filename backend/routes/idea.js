import express from "express";
import { createIdea, getIdeaById, getAllIdeas, updateIdeaById, deleteIdeaById } from "../controllers/ideaController.js";
import { authenticate } from "../authenticate.js";

const router = express.Router();

// Create a new idea
router.post("/create", authenticate, createIdea);

// Get all ideas
router.get("/all", authenticate, getAllIdeas);

// Update an idea by ID
router.put("/:id", authenticate, updateIdeaById);

// Get an idea by ID
router.get("/:id", authenticate, getIdeaById);

// Delete an idea by ID
router.delete("/:id", authenticate, deleteIdeaById);

export default router;