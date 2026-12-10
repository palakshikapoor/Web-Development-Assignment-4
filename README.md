# Secure Connect and Communication Platform — Lab 4

A runnable Lab 4 project implementing signup/login, bcrypt password hashing, JWT authentication, protected routes, role-based access control (RBAC), a secure Notes CRUD API, authenticated real-time chat with Socket.IO, environment variables with dotenv, and event-driven logging using Node.js `EventEmitter`.

## Requirements
- Node.js 18 or newer (Node.js 20 LTS recommended)
- MongoDB running locally, or a MongoDB Atlas connection string
- A terminal (PowerShell / Command Prompt on Windows is fine)

## 1. Install and configure
1. Extract the ZIP file.
2. Open the extracted `secure-connect-platform` folder in VS Code.
3. Open a terminal in that folder.
4. Install dependencies:
   ```bash
   npm install
   ```
5. Copy `.env.example` to a new file named `.env`.
   - Windows Command Prompt: `copy .env.example .env`
   - PowerShell: `Copy-Item .env.example .env`
6. Open `.env` and set `JWT_SECRET` to a long random string (at least 24 characters). Keep `.env` private; do not upload it to GitHub.
7. Ensure MongoDB is running locally. The default URI is `mongodb://127.0.0.1:27017`. If using MongoDB Atlas, replace `MONGODB_URI` with your Atlas connection string and ensure your network/IP access is configured.

## 2. Start the project
With MongoDB running, in the project folder run:
```bash
npm run dev
```
Or use `npm start`.

Expected terminal output includes a MongoDB connection message and `Secure Connect running at http://localhost:5000`.
Open **http://localhost:5000** in your browser. The page has signup, login, notes, and chat sections.

## 3. Test the functionality
1. Create an account with a username, email, and password of at least 8 characters.
2. Log in. The API returns a JWT; the demo page stores it in session storage for the current tab.
3. Create a note and click **Load my notes**. Notes are private to the logged-in user by default.
4. Open another browser window, create/log into a second account, and send chat messages to see real-time Socket.IO events.
5. Test protection by logging out and trying to load notes; the API should respond with `401` and `No token provided`.

## 4. API endpoints
All request bodies are JSON unless stated otherwise.

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Check server status |
| POST | `/api/auth/signup` | No | Create an account |
| POST | `/api/auth/login` | No | Verify credentials and get JWT |
| GET | `/api/auth/me` | Bearer JWT | Return current user |
| GET | `/api/notes` | Bearer JWT | List the current user's notes |
| POST | `/api/notes` | Bearer JWT | Create a note |
| PATCH | `/api/notes/:id` | Bearer JWT | Update an owned note (or any note as admin) |
| DELETE | `/api/notes/:id` | Bearer JWT | Delete an owned note (or any note as admin) |
| GET | `/api/notes/admin/all` | Admin JWT | List all notes (RBAC demonstration) |
| GET | `/api/notes?all=true` | Admin JWT | Admin can request all notes |

### Example signup request
`POST http://localhost:5000/api/auth/signup`
```json
{
  "username": "victor",
  "email": "victor@example.com",
  "password": "ExamplePass123"
}
```

### Example login request
`POST http://localhost:5000/api/auth/login`
```json
{
  "email": "victor@example.com",
  "password": "ExamplePass123"
}
```
Copy the `token` from the response. For protected routes, add this header in Postman:
```
Authorization: Bearer PASTE_TOKEN_HERE
```

### Example create note request
`POST http://localhost:5000/api/notes`
Header: `Authorization: Bearer PASTE_TOKEN_HERE`
```json
{
  "title": "My First Note",
  "content": "This is my first secure note."
}
```

## 5. Where each lab concept is implemented
- **Signup/login:** `src/routes/auth.js`
- **bcrypt hashing and verification:** `src/routes/auth.js`
- **JWT creation and verification:** `src/routes/auth.js`, `src/middleware/auth.js`
- **Protected routes:** `src/middleware/auth.js`, `src/routes/notes.js`
- **RBAC:** `requireRole()` middleware and `/api/notes/admin/all`
- **Notes CRUD:** `src/routes/notes.js`
- **Real-time bidirectional chat:** Socket.IO in `src/server.js` and browser UI in `public/index.html`
- **EventEmitter:** `src/utils/events.js`
- **Environment variables:** `.env` loaded through `dotenv`
- **MongoDB persistence:** `src/db.js`; collections `users` and `notes`

## Notes
- New accounts receive the `user` role. The admin-only endpoint demonstrates RBAC and returns `403` for normal users. For a classroom demonstration, you may manually change one user's `role` to `admin` in MongoDB Compass; do not expose role changes as a public signup option.
- Chat messages are broadcast in real time but are not stored in MongoDB in this version; user accounts and notes are persisted.
- This is an educational lab, not a production-ready security product. For production, add rate limiting, stronger validation, HTTPS, secure deployment secrets, and a reviewed access-control policy.
