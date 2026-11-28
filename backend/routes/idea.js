import authenticate from "../middleware/authenticate.js";
import express from "express";
import { createIdea, getIdeaById, getAllIdeas, updateIdeaById, deleteIdeaById } from "../controllers/ideaController.js";

const router = express.Router();

// Create a new idea
router.post("/create", authenticate, createIdea);

// Get all ideas
router.get("/all", authenticate, getAllIdeas);

// Update an idea by ID
router.put("/update", authenticate, updateIdeaById);

// Get an idea by ID
router.get("/get", authenticate, getIdeaById);

// Delete an idea by ID
router.delete("/delete", authenticate, deleteIdeaById);

export default router;