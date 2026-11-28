import authenticate from "../middleware/authenticate.js";
import express from "express";
import { createUser, getUserByEmail } from "../controllers/userController.js";
import { generateToken } from "../authenticate.js";
import { loginUser } from "../authenticate.js";

const router = express.Router();

// Signup route
router.post("/signup", createUser);

// Login route
router.post("/login", loginUser);

// Get user by email route
router.get("/user", authenticate, getUserByEmail);

export default router;