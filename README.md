# 🗳️ Online Voting System with Fraud Detection

A full-stack web application built with Node.js, Express, MongoDB, EJS, and Passport.js — with built-in fraud detection.

---

## 🚀 Features
- ✅ Register / Login / Logout (Passport.js)
- 🗳️ Cast, Edit, Delete Votes (Full CRUD)
- 🕵️ Fraud Detection (one vote per user + IP rate limiting)
- 👮 Admin Panel (view all votes + fraud flags)
- 📡 RESTful API (`/api/votes`)
- 🎨 Offline CSS (no internet needed)

---

## 🛠️ Tech Stack
Node.js · Express · MongoDB · Mongoose · EJS · CSS (Offline) · Passport.js

---

## ⚙️ How to Run Locally

### 1. Install Node.js
Download from https://nodejs.org (LTS version)

### 2. Install MongoDB
Download from https://www.mongodb.com/try/download/community
- During install, check "Install MongoDB as a Service"

### 3. Setup the project
```bash
cd voting-system
npm install
copy .env.example .env
notepad .env
```

### 4. Edit .env file
```
MONGO_URI=mongodb://localhost:27017/voting_system
SESSION_SECRET=any_random_secret_here
PORT=3000
```

### 5. Run
```bash
npm run dev
```

### 6. Open browser
```
http://localhost:3000
```

---

## 🗄️ MongoDB Setup (Local)

After installing MongoDB, open **MongoDB Compass** and connect to:
```
mongodb://localhost:27017
```

The database `voting_system` and collections (`users`, `votes`, `sessions`) are created **automatically** when you first use the app.

To make yourself admin, open Compass → `voting_system` → `users` → Edit your user:
```json
{ "role": "admin" }
```

---

## 📡 REST API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET    | /api/votes | Get all votes | ✅ |
| GET    | /api/votes/:id | Get one vote | ✅ |
| POST   | /api/votes | Create vote | ✅ |
| PUT    | /api/votes/:id | Update vote | ✅ |
| DELETE | /api/votes/:id | Delete vote | ✅ |

---

## 🕵️ Fraud Detection Rules
1. **One Vote Per User** — each account can only vote once ever
2. **IP Rate Limiting** — more than 3 votes from same IP in 10 min = flagged

---

## 📁 Project Structure
```
voting-system/
├── config/         # DB + Passport setup
├── middleware/     # Auth guard + Fraud detection
├── models/         # User.js + Vote.js
├── routes/         # auth, votes, api
├── views/          # EJS pages
├── public/css/     # Offline CSS
├── .env.example
├── server.js
└── README.md
```

---

## 🐙 Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: Online Voting System with Fraud Detection"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/online-voting-system.git
git push -u origin main
```
