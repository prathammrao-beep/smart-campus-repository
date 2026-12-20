# IT'S TIME – Smart Campus Repository

> *"A Smarter Way to Store, Review, Share and Preserve Academic Projects."*

A full-stack, multi-user, real-time web application built with **React + Vite + Tailwind CSS**, **Node.js + Express + Socket.IO**, **MongoDB (Atlas / local)**, **JWT + bcrypt RBAC**, **Cloudinary / local file storage**, and **PDF/DOCX text extraction + TF-IDF cosine similarity plagiarism detection**.

---

## Key Features

- **Public Landing Page**: Live repository preview, real-time institutional statistics, features, workflow timeline, benefits for students & admins, and a backend-connected contact inquiry form.
- **Role-Based Authentication**: Separate **Admin Portal** (`/admin/login`) and **Student Portal** (`/student/login`) using bcrypt password hashing, JWT tokens, remember-me persistence, password reset flow, and strict backend RBAC. Public users cannot self-register as admins.
- **Admin Dashboard (14 Navigation Modules)**:
  1. Dashboard (8 live KPI cards + Recharts department & year charts + activity logs)
  2. Student Management (CRUD, USN/email/dept search, activate/deactivate, submission history)
  3. All Projects
  4. Pending Reviews (structured faculty rubric scoring, approve / reject / request revision)
  5. Approved Projects (featured toggle)
  6. Rejected Projects
  7. Plagiarism Detection (automated TF-IDF + cosine similarity alerts, full corpus scan, resolve alerts)
  8. Project Repository (shared cross-department showcase)
  9. Archive Management (individual & batch academic-year archiving + restore)
  10. Notifications (real-time Socket.IO alerts)
  11. Reports & Analytics (Recharts visualizations + CSV exports + print view)
  12. Admin Profile
  13. Settings (plagiarism thresholds, upload limits, storage/DB diagnostics, contact inquiries)
  14. Logout
- **Student Dashboard (8 Navigation Modules)**:
  1. Dashboard (5 KPI cards, welcome banner, recent submissions, admin feedback, notifications)
  2. Submit New Project (PDF/DOCX upload, team members, live **pre-submission similarity check**)
  3. My Projects (edit/resubmit revision-required items, withdraw pending items, download files)
  4. Project Repository (browse/search/download approved projects across campus)
  5. Project Status (visual lifecycle progress tracker)
  6. Notifications (real-time updates)
  7. My Profile
  8. Logout
- **Real-Time Synchronization**: Socket.IO broadcasts submissions, review decisions, plagiarism alerts, repository updates, and dashboard refreshes immediately across connected users and devices.

---

## Project Structure

```text
smart-campus-repository/
├── client/                  # React + Vite + Tailwind CSS frontend (Vercel)
│   ├── src/
│   │   ├── components/      # Reusable UI, layout, modals, status badges
│   │   ├── context/         # AuthContext, SocketContext, ToastContext
│   │   ├── pages/           # public/, admin/, student/, shared/
│   │   ├── services/        # Axios API & Socket.IO clients
│   │   └── utils/           # Formatting & domain constants
│   └── vercel.json
├── server/                  # Node.js + Express + Socket.IO backend (Render)
│   ├── src/
│   │   ├── config/          # MongoDB, Cloudinary & constants
│   │   ├── controllers/     # REST API controllers
│   │   ├── middleware/      # JWT/RBAC auth, Multer upload, error handler
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # Express route modules
│   │   ├── services/        # PDF/DOCX extractor, TF-IDF engine, storage, Socket.IO
│   │   └── utils/seed.js    # Initial sample data & accounts seeder
│   └── uploads/             # Local disk storage fallback (when Cloudinary is unset)
└── render.yaml              # Render blueprint configuration
```

---

## Local Development Setup

### Prerequisites
- **Node.js** 18+ and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) **OR** a free **MongoDB Atlas** cluster URI

### 1. Backend Setup

```bash
cd server
npm install
```

Check `server/.env` (already generated for local dev, or copy from `server/.env.example`):
- Leave `CLOUDINARY_*` blank to use the built-in local storage fallback (`server/uploads/`).
- Set `MONGODB_URI` to your local MongoDB URI or your MongoDB Atlas connection string.

Seed the initial admin, sample students, projects, and TF-IDF similarity scores:

```bash
npm run seed
```

Start the backend server:

```bash
npm run dev
```

API health check: `http://localhost:5000/api/health`

### 2. Frontend Setup

In a new terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

### Default Local Seed Accounts (from `server/.env`)

- **Admin Portal** (`/admin/login`): `admin@itstime.edu` / `Admin@12345`
- **Student Portal** (`/student/login`): `ananya.verma@itstime.edu` / `Student@12345`
  *(Other seeded students share `SEED_STUDENT_PASSWORD` from `server/.env`)*

> **Security Note:** Always change `JWT_SECRET` and seed passwords before deploying to production.

---

## Switching to Cloud Services (MongoDB Atlas & Cloudinary)

No code changes are required—just update environment variables in `server/.env` (or Render Environment settings):

### MongoDB Atlas
1. Create a free M0 cluster on MongoDB Atlas.
2. Add a database user and allow network access (`0.0.0.0/0` for Render).
3. Copy the connection string and set:
   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/smart_campus_repository?retryWrites=true&w=majority
   ```

### Cloudinary Persistent File Storage
1. Create a free Cloudinary account.
2. Copy your Cloud Name, API Key, and API Secret from the dashboard.
3. Set in `server/.env` / Render:
   ```env
   STORAGE_PROVIDER=auto
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   CLOUDINARY_FOLDER=smart-campus-repository
   ```
   When set, all new PDF/DOCX uploads are automatically stored in Cloudinary instead of `server/uploads/`.

---

## Deployment Guide (Render + Vercel)

### Deploy Backend on Render
1. Push this repository to GitHub.
2. On [Render](https://render.com), click **New → Blueprint** and select this repo (it detects `render.yaml`), OR create a **Web Service** with:
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. Set required environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI` (your MongoDB Atlas URI)
   - `JWT_SECRET` (strong random string)
   - `CLIENT_URL` (your Vercel URL, e.g. `https://your-app.vercel.app`)
   - `CORS_ORIGINS` (your Vercel URL, comma-separated if multiple)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
4. Run `npm run seed` once via Render Shell (or locally pointing at Atlas) to create the initial Admin account.

### Deploy Frontend on Vercel
1. On [Vercel](https://vercel.com), import the same GitHub repository.
2. Set **Root Directory** to `client`.
3. Add environment variables:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
   - `VITE_SOCKET_URL=https://<your-render-service>.onrender.com`
4. Deploy! `client/vercel.json` automatically configures SPA routing rewrites and security headers.
