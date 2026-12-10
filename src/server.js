import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { connectDB, closeDB } from './db.js';
import authRoutes from './routes/auth.js';
import notesRoutes from './routes/notes.js';
import { appEvents } from './utils/events.js';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, { cors: { origin: process.env.CLIENT_ORIGIN || 'http://localhost:5000' } });
const PORT = Number(process.env.PORT || 5000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  console.error('Set JWT_SECRET in .env to a random string at least 24 characters long.');
  process.exit(1);
}

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.resolve(__dirname, '../public')));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'Secure Connect Platform' }));
app.use('/api/auth', authRoutes);
app.use('/api/notes', notesRoutes);
app.get('/api', (_req, res) => res.json({ message: 'Secure Connect API', endpoints: ['/api/health', '/api/auth/signup', '/api/auth/login', '/api/auth/me', '/api/notes'] }));

// Authenticate the Socket.IO handshake with the same JWT used by the REST API.
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required: provide a JWT token.'));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!ObjectId.isValid(payload.sub)) return next(new Error('Invalid token subject.'));
    const { getDB } = await import('./db.js');
    const user = await getDB().collection('users').findOne({ _id: new ObjectId(payload.sub) }, { projection: { passwordHash: 0 } });
    if (!user) return next(new Error('User not found.'));
    socket.user = { id: user._id.toString(), username: user.username, role: user.role };
    next();
  } catch { next(new Error('Invalid or expired JWT token.')); }
});

io.on('connection', (socket) => {
  console.log(`[socket] ${socket.user.username} connected`);
  socket.join('general');
  socket.emit('chat:system', { message: `Connected as ${socket.user.username}. You joined the general room.` });
  socket.on('chat:message', (payload = {}) => {
    const message = String(payload.message || '').trim();
    const room = String(payload.room || 'general').trim().slice(0, 40) || 'general';
    if (!message || message.length > 500) return socket.emit('chat:error', { message: 'Message must contain 1–500 characters.' });
    socket.join(room);
    const record = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, username: socket.user.username, userId: socket.user.id, message, room, sentAt: new Date().toISOString() };
    io.to(room).emit('chat:message', record);
    appEvents.emit('chat:message', { room, username: socket.user.username });
  });
  socket.on('disconnect', () => console.log(`[socket] ${socket.user.username} disconnected`));
});

app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error.' });
});

await connectDB();
server.listen(PORT, () => console.log(`Secure Connect running at http://localhost:${PORT}`));

async function shutdown() {
  console.log('\nShutting down...');
  io.close();
  server.close(async () => { await closeDB(); process.exit(0); });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
