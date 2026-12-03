# HireSphere — Full-Stack Applicant Tracking System (MERN)

HireSphere is a full-stack Applicant Tracking System (ATS) built with **MongoDB, Express.js, React.js, and Node.js**, featuring role-based dashboards for **Candidates**, **Recruiters**, and **Admins**, real-time notifications via **Socket.IO**, transparent skill matching, PDF resume parsing, multi-round interview scheduling with `.ics` calendar exports, 100-point evaluation scorecards, and downloadable PDF offer letters.

## Architecture Overview

- **Backend (`backend/`)**: Node.js + Express REST APIs, Mongoose schemas with compound unique & text indexes, JWT + bcrypt authentication, Multer file uploads (PDF resumes & images), Socket.IO real-time notifications, MongoDB aggregation pipelines for analytics, `pdf-parse` resume extraction, and `pdfkit` offer letter generation.
- **Frontend (`frontend/`)**: React + Vite + Tailwind CSS, Redux Toolkit (`auth`, `jobs`, `notifications`), React Router v7 with role-protected nested routes, Context API (`ToastContext`, `SocketContext`), custom hooks (`useDebounce`), and reusable UI components (`DataTable`, `Modal`, `StatusBadge`).

## Quick Start (Development)

### 1. Configure Environment
Copy `backend/.env.example` to `backend/.env` and configure your MongoDB URI (or set `USE_IN_MEMORY_DB=true` for zero-setup local evaluation without an external MongoDB daemon):

```bash
cp backend/.env.example backend/.env
```

### 2. Install Dependencies & Seed Demo Data
```bash
npm run install:all
npm run seed
```
Seeded demo credentials (password: `Password123!`):
- **Admin**: `admin@hiresphere.io`
- **Recruiter**: `recruiter@novatech.io`
- **Candidate**: `candidate@hiresphere.io`

### 3. Run Development Servers
In two terminals:
```bash
npm run dev:backend
npm run dev:frontend
```
Frontend runs on `http://localhost:5173` and proxies `/api`, `/uploads`, and `/socket.io` to `http://localhost:5000`.

## Deployment Options

In production (`NODE_ENV=production` or `SERVE_FRONTEND=true`), Express automatically serves the built React app from `frontend/dist` alongside `/api/*`, `/uploads/*`, and Socket.IO from a single port (`PORT`, default `5000`).

### Option 1: Single-Server Production Mode (Local / VM)
```bash
npm run build
NODE_ENV=production SERVE_FRONTEND=true npm start
```
Set `SEED_ON_START=true` on first boot if you want the initial demo dataset seeded automatically when the database is empty.

### Option 2: Docker & Docker Compose (App + MongoDB)
```bash
docker compose up --build -d
```
Includes a `mongo:7` service with persistent volumes for MongoDB data and uploaded resumes/images.

### Option 3: Railway or Render (Cloud PaaS)
- **Railway**: Configured via [railway.json](./railway.json) (`npm run build` / `npm start`, health check `/api/health`). Attach a Railway MongoDB service and set `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `SERVE_FRONTEND=true`.
- **Render**: Configured via [render.yaml](./render.yaml). Connect your Git repository as a Blueprint and supply your MongoDB Atlas `MONGO_URI`.

## Verification & API Testing

```bash
npm run test:backend
npm run build:frontend
```

Import [HireSphere.postman_collection.json](./HireSphere.postman_collection.json) into Postman to test REST endpoints.
