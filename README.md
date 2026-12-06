
# Campus Lost and Found Portal

Full-stack web app for Sai University's *Web Technology and Internet Programming* project.
Users report lost or found items, search and filter listings, submit claims, and track recovery. Admins manage everything.

**Stack:** HTML5, CSS3, JavaScript ES6+ modules (Fetch API, async/await) | Node.js + Express | MongoDB (Mongoose) | JWT + bcrypt | Postman | Git/GitHub

## Run locally
1. Install Node 18+ and MongoDB (or create a free MongoDB Atlas cluster).
2. `npm install`
3. `cp .env.example .env` and set `MONGO_URI` and a long random `JWT_SECRET`.
4. `npm run seed` (loads 12 sample items and demo accounts)
5. `npm start` then open http://localhost:3000

Demo logins: `admin@sai.edu` / `Admin@123`, `anita@sai.edu` and `ravi@sai.edu` / `Password@123`.

## Features
Home with recent items and search | register/login/logout with JWT | lost/found reports with optional image upload |
filters by keyword, category, location, type | claim submit/approve/reject | user dashboard | admin dashboard with statistics.

**Custom feature:** possible-match alerts (reporting a lost item surfaces similar open found items, and vice versa) plus sorting by date of incident.

## API
| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/auth/me | user |
| GET | /api/items?q=&category=&location=&type=&sort= | public |
| GET | /api/items/:id | public |
| GET | /api/items/mine | user |
| POST / PUT / DELETE | /api/items, /api/items/:id | owner or admin |
| PATCH | /api/items/:id/status | owner or admin |
| POST | /api/claims | user (not own item) |
| GET | /api/claims/mine, /api/claims/received | user |
| PATCH | /api/claims/:id/status | listing owner or admin |
| GET | /api/admin/stats, /items, /claims | admin |

## Security
bcrypt password hashing, JWT auth, role checks, input validation, escaped regex search (no NoSQL injection), helmet headers,
auth rate limiting, upload type and size limits, output escaping on the client.

## Postman
Import `postman/Campus_Lost_Found.postman_collection.json` (12 test cases covering success, invalid input, retrieval, update, claim, and unauthorized/forbidden access). Run `npm run seed` first, then run the collection and screenshot the results for your report.

## Deploy (Render + MongoDB Atlas)
Push to GitHub, create a Render Web Service (build `npm install`, start `npm start`), and set `MONGO_URI` and `JWT_SECRET`. Run the seed once against Atlas.
Note: Render's free disk is not persistent, so uploaded images may disappear on restart. Use this only for demo or switch uploads to cloud storage.

## AI-use disclosure
Add your own statement here as your course requires (tools used, what they helped with, and what you wrote or modified yourself).
# campus-lost-and-found-portal
