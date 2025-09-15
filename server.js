// server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Allows requests from other origins (your extension)
app.use(express.json()); // Allows the server to understand JSON data

// --- Database Connection ---
const MONGO_URI = 'mongodb+srv://vishal1002:qiEiiLiWXz7Ksf2M@cluster0.bw91mju.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0'; // 👈 Paste your connection string here

mongoose.connect(MONGO_URI)
  .then(() => console.log('Successfully connected to MongoDB'))
  .catch(err => console.error('Connection error', err));

  // In server.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const JWT_SECRET = 'your-super-secret-key-that-is-long-and-random'; // Store this securely!

// --- User Schema (if needed in future) ---
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});
const User = mongoose.model('User', userSchema);
// --- Database Schema ---
const problemSchema = new mongoose.Schema({
  name: String,
  url: { type: String, required: true },
  // This links a problem to a specific user
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
});
// Add a compound index to ensure the URL is unique PER USER
problemSchema.index({ url: 1, userId: 1 }, { unique: true });
const Problem = mongoose.model('Problem', problemSchema);

// --- API Routes ---
// GET all problems
// --- AUTH ROUTES ---

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    const user = await User.create({ email, password: hashedPassword });
    res.status(201).json({ message: 'User created' });
  } catch (error) {
    res.status(400).json({ message: 'Error creating user', error });
  }
});
// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !await bcrypt.compare(password, user.password)) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token });
});
// In server.js, after the auth routes

const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId; // Add userId to the request object
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};
// In server.js

// GET all problems FOR THE LOGGED-IN USER
app.get('/api/problems', authMiddleware, async (req, res) => {
  try {
    const problems = await Problem.find({ userId: req.userId });
    res.json(problems);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching problems' });
  }
});

// POST a new problem FOR THE LOGGED-IN USER
app.post('/api/problems', authMiddleware, async (req, res) => {
  const { name, url } = req.body;
  try {
    const existingProblem = await Problem.findOne({ url, userId: req.userId });
    if (existingProblem) {
      return res.status(409).json({ message: 'Problem already saved' });
    }
    const newProblem = new Problem({ name, url, userId: req.userId });
    await newProblem.save();
    res.status(201).json(newProblem);
  } catch (error) {
    res.status(500).json({ message: 'Error saving problem' });
  }
});
// POST a new problem
// In server.js

// POST a new problem (Updated Logic)
// POST a new problem FOR THE LOGGED-IN USER
app.post('/api/problems', authMiddleware, async (req, res) => {
  const { name, url } = req.body;
  try {
    const existingProblem = await Problem.findOne({ url, userId: req.userId });
    if (existingProblem) {
      return res.status(409).json({ message: 'Problem already saved' });
    }
    const newProblem = new Problem({ name, url, userId: req.userId });
    await newProblem.save();
    res.status(201).json(newProblem);
  } catch (error) {
    res.status(500).json({ message: 'Error saving problem' });
  }
});
// --- Start Server ---
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});