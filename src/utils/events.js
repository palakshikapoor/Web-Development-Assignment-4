import { EventEmitter } from 'node:events';

// Demonstrates Node.js EventEmitter for event-driven server-side logging.
export const appEvents = new EventEmitter();
appEvents.on('user:registered', ({ email }) => console.log(`[event] New user registered: ${email}`));
appEvents.on('note:created', ({ ownerId, noteId }) => console.log(`[event] Note ${noteId} created by user ${ownerId}`));
appEvents.on('chat:message', ({ room, username }) => console.log(`[event] Chat message in ${room} from ${username}`));
