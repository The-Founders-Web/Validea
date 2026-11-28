import express from "express";
import { getUser } from "../controllers/userController.js";
import { authenticate, loginUser, signupUser } from "../authenticate.js";

const router = express.Router();

// Signup route
router.post("/signup", signupUser);

// Login route
router.post("/login", loginUser);

// Get user by email route
router.get("/user", authenticate, getUser);

export default router;