# DSA Geek

DSA Geek is a full-stack Data Structures & Algorithms practice platform built with:

- Frontend: HTML, CSS, Vanilla JavaScript
- Backend: Node.js + Express.js
- Database: MongoDB
- Authentication: JWT
- Architecture: MVC

## Features

- Student signup and login
- Separate admin login
- JWT protected APIs
- Pre-seeded DSA sheets for Arrays, Strings, Trees, and Graphs
- Custom sheet creation
- Mark questions as solved with difficulty-based points
- Per-sheet progress tracking
- Public sheet publishing after a milestone
- Admin CRUD for sheets and questions

## Project Structure

```text
config/
controllers/
middleware/
models/
routes/
utils/
public/
  css/
  js/
  pages/
server.js
```

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create an environment file:

```bash
copy .env.example .env
```

3. Update `.env` if needed:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/dsa_geek
JWT_SECRET=replace_with_a_long_random_secret
```

4. Start MongoDB locally.

5. Run the app:

```bash
npm run dev
```

6. Open:

```text
http://localhost:5000
```

## Default Admin Login

- Email: `admin@dsageek.com`
- Password: `Admin@123`

This admin account is seeded automatically on first run.

## Core API Endpoints

### Auth

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/admin/login`
- `GET /api/auth/me`

### User

- `GET /api/sheets`
- `GET /api/sheets/:id`
- `POST /api/sheets/custom`
- `POST /api/questions/:id/solve`
- `GET /api/user/progress`
- `POST /api/sheets/:id/publish`

### Admin

- `GET /api/admin/overview`
- `POST /api/admin/sheets`
- `POST /api/admin/questions`
- `PUT /api/admin/sheets/:id`
- `DELETE /api/admin/sheets/:id`
- `PUT /api/admin/questions/:id`
- `DELETE /api/admin/questions/:id`

## Notes

- Google OAuth is left as a frontend placeholder to keep the stack focused and local-setup friendly.
- Points are awarded once per question: Easy = 2, Medium = 4, Hard = 8.
- Users can publish their own custom sheets after reaching 20 points.
