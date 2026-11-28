import express from 'express';
import cors from 'cors';

const app = express();

import dotenv from 'dotenv';
dotenv.config();

import connectDB from './db.js';

// Connect to MongoDB
connectDB();

// Middleware

app.use(cors({ origin: '*' }));
app.use(express.json());

import ideaRoutes from './routes/idea.js';
import authRoutes from './routes/auth.js';

// Routes
app.use('/api/ideas', ideaRoutes);
app.use('/api/auth', authRoutes);

app.use('/health', (req, res) => {
    res.status(200).json({ message: 'Server is healthy' });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Internal Server Error' });
});

// Handle 404 errors for undefined routes
app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});


// Define the PORT number
const PORT = 3000; 

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});