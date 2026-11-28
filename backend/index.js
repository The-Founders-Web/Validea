import express from 'express';
import cors from 'cors';

const app = express();

import dotenv from 'dotenv';
dotenv.config();

import connectDB from './db.js';

// Connect to MongoDB
connectDB();

// Middleware

app.use(cors());
app.use(express.json());

import ideaRoutes from './routes/idea.js';
import authRoutes from './routes/auth.js';




// Define the PORT number
const PORT = 3000; 

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});