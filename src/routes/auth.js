import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getDB } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { appEvents } from '../utils/events.js';

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/signup', async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (username.length < 2) return res.status(400).json({ message: 'Username must contain at least 2 characters.' });
    if (!emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    const users = getDB().collection('users');
    if (await users.findOne({ email })) return res.status(409).json({ message: 'Email is already registered.' });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = { username, email, passwordHash, role: 'user', createdAt: new Date() };
    const result = await users.insertOne(user);
    appEvents.emit('user:registered', { email });
    return res.status(201).json({ message: 'User registered successfully.', user: { id: result.insertedId, username, email, role: user.role } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Email is already registered.' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = await getDB().collection('users').findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ message: 'Invalid email or password.' });
    const token = jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '2h' });
    return res.json({ message: 'Login successful.', token, expiresIn: process.env.JWT_EXPIRES_IN || '2h', user: { id: user._id, username: user.username, email: user.email, role: user.role } });
  } catch (error) { next(error); }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: { id: req.user._id, username: req.user.username, email: req.user.email, role: req.user.role } });
});

export default router;
