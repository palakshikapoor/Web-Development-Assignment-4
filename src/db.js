import { MongoClient } from 'mongodb';

let client;
let db;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing. Copy .env.example to .env and configure it.');
  client = new MongoClient(uri);
  await client.connect();
  db = client.db(process.env.MONGODB_DB || 'secure_connect_lab');
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('notes').createIndex({ ownerId: 1, updatedAt: -1 });
  console.log(`MongoDB connected (database: ${db.databaseName})`);
  return db;
}

export function getDB() {
  if (!db) throw new Error('Database is not connected');
  return db;
}

export async function closeDB() {
  if (client) await client.close();
}
