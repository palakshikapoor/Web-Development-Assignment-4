import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDB } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { appEvents } from '../utils/events.js';

const router = Router();
router.use(requireAuth);
const notes = () => getDB().collection('notes');
const validId = (id) => ObjectId.isValid(id);

router.get('/', async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' && req.query.all === 'true' ? {} : { ownerId: req.user._id };
    const result = await notes().find(filter).sort({ updatedAt: -1 }).toArray();
    res.json({ notes: result });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();
    if (!title || !content) return res.status(400).json({ message: 'Both title and content are required.' });
    if (title.length > 120 || content.length > 10000) return res.status(400).json({ message: 'Title max is 120 characters; content max is 10000 characters.' });
    const now = new Date();
    const note = { title, content, ownerId: req.user._id, createdAt: now, updatedAt: now };
    const result = await notes().insertOne(note);
    note._id = result.insertedId;
    appEvents.emit('note:created', { ownerId: req.user._id.toString(), noteId: result.insertedId.toString() });
    res.status(201).json({ message: 'Note created.', note });
  } catch (e) { next(e); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid note id.' });
    const note = await notes().findOne({ _id: new ObjectId(req.params.id) });
    if (!note) return res.status(404).json({ message: 'Note not found.' });
    if (req.user.role !== 'admin' && !note.ownerId.equals(req.user._id)) return res.status(403).json({ message: 'You can only edit your own notes.' });
    const update = {};
    if (req.body.title !== undefined) update.title = String(req.body.title).trim();
    if (req.body.content !== undefined) update.content = String(req.body.content).trim();
    if (('title' in update && !update.title) || ('content' in update && !update.content)) return res.status(400).json({ message: 'Title and content cannot be empty.' });
    if (('title' in update && update.title.length > 120) || ('content' in update && update.content.length > 10000)) return res.status(400).json({ message: 'Title max is 120 characters; content max is 10000 characters.' });
    if (!Object.keys(update).length) return res.status(400).json({ message: 'Provide title and/or content to update.' });
    update.updatedAt = new Date();
    await notes().updateOne({ _id: note._id }, { $set: update });
    res.json({ message: 'Note updated.', note: await notes().findOne({ _id: note._id }) });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid note id.' });
    const note = await notes().findOne({ _id: new ObjectId(req.params.id) });
    if (!note) return res.status(404).json({ message: 'Note not found.' });
    if (req.user.role !== 'admin' && !note.ownerId.equals(req.user._id)) return res.status(403).json({ message: 'You can only delete your own notes.' });
    await notes().deleteOne({ _id: note._id });
    res.json({ message: 'Note deleted.' });
  } catch (e) { next(e); }
});

// Small example of role-based access control (RBAC).
router.get('/admin/all', requireRole('admin'), async (_req, res, next) => {
  try { res.json({ notes: await notes().find({}).sort({ updatedAt: -1 }).toArray() }); }
  catch (e) { next(e); }
});

export default router;
