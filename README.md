# PrepWise

PrepWise is a role-based technical interview preparation platform built with React, Express, MongoDB, and Supabase Auth. It provides dedicated, track-scoped preparation for **Software Engineer (SWE)** and **Data Analyst** candidates — combining structured practice, timed company-wise mock assessments, self-paced phase-wise roadmaps, and permanent consistency tracking in a clean SaaS workspace with Dark and Light mode support.

---

## Key Features

### 1. Role-Based Track Separation (`Software Engineer` & `Data Analyst`)
- Every account is scoped server-side to the user's assigned target role (`SWE` or `Data Analyst`).
- Practice questions, weekly mock test schedules, dashboard KPIs, and profile summaries are strictly isolated to the user's track so progress and analytics remain accurate and role-relevant.

### 2. Practice Arena (~400 Questions per Track)
- **Software Engineer Track:** DSA, DBMS, Operating Systems, System Design, Computer Networks, and OOP.
- **Data Analyst Track:** SQL, Python & Pandas, Statistics & Probability, Excel & BI, Visualization, and Product Analytics.
- **Three Question Formats:**
  - **MCQs** with instant grading and explanations.
  - **Written Answers** evaluated on concept coverage and minimum word depth with model answers.
  - **Executable Coding Problems** with a multi-language code runner (`JavaScript`, `Python 3`, `C++17`), sample test runner, and hidden test-case grading.
- Includes topic/type/difficulty/status filters, search, and an unsolved-first practice flow.

### 3. Company-Wise Weekly Mock Tests (90 Minutes)
- **18 weekly company-themed assessments** per track (e.g., Google, Amazon, Microsoft, etc.), unlocking weekly on Mondays.
- **15 questions per mock test** (`10 MCQs`, `2 Written`, `3 Coding`) with a 90-minute countdown timer, section tabs, sample test execution, and full post-test answer review.
- Past unlocked tests remain open for **Solo Practice**; personal attempt history, accuracy trends, and topic breakdowns are tracked without leaderboards or rankings.

### 4. Phase-Wise Adaptive Roadmap
- Self-paced, phase-wise and topic-wise learning plan generated from 3 inputs:
  - **Target Time:** 1 Month Crash / 3 Months Balanced / 6 Months In-Depth
  - **Current Level:** Beginner / Intermediate / Revision
  - **Target Goal:** Service-Based / Product-Based / Top Tech
- Each topic supports 3-state tracking (`Not Started`, `In Progress`, `Completed`) and hybrid resources linking both external references (YouTube, articles) and internal PrepWise Practice & Mock Tests.

### 5. Consistency Tracker (1-Year Heatmap & 7-Day Activity)
- **365-day LeetCode-style calendar heatmap** tracking permanent study actions (solved practice questions and submitted mock tests — never passive logins).
- Displays **Total Active Days**, **Max Streak**, **Current Streak**, a **7-day Recent Activity** feed with relative timestamps, and milestone notifications.

### 6. Dashboard, Profile & Connect LeetCode
- **Dashboard:** Role-scoped readiness score, practice completion, roadmap phase progress, upcoming/active mock tests, topic accuracy charts, and recent activity.
- **Profile:** Displays assigned role, Practice Arena summary, Roadmap phase-wise progress, Company-Wise Mock Tests summary, Consistency snapshot, and **Connect LeetCode** (syncs LeetCode stats and auto-marks matching roadmap topics).
- **Dark / Light Mode:** Persistent theme toggle in the navbar across all pages.

---

## Tech Stack & Architecture

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, React Router v7, Recharts, Axios, Tailwind CSS + CSS custom properties |
| **Backend** | Node.js, Express 5, `node-cron` |
| **Auth & Profiles** | Supabase Auth (`@supabase/supabase-js`) + `profiles` table |
| **App Data** | MongoDB + Mongoose (`PracticeRecord`, `TestResult`, `Roadmap`, `ActivityLog`, `Notification`) |
| **Code Execution** | Sandboxed child-process runner (`backend/utils/codeRunner.js`) for JS, Python 3, and C++17 |

### Repository Structure
```text
PREPWISE/
├── backend/
│   ├── config/          # Supabase client, profile helpers, question banks, mock schedules, roadmap blueprint
│   ├── controllers/     # Auth, dashboard, practice, mock tests, roadmap, consistency, LeetCode
│   ├── middleware/      # Supabase JWT verification (protect)
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express API routes
│   ├── utils/           # Code runner utility
│   └── server.js        # Express entry point
└── frontend/
    ├── public/          # index.html, manifest.json, custom PrepWise SVG/ICO/PNG icons
    └── src/
        ├── components/  # Navbar (with theme toggle), PrivateRoute, GlassCard
        ├── context/     # AuthContext, ThemeContext
        ├── pages/       # Login, Register, Dashboard, Roadmap, Practice, MockTest, Consistency, Profile
        └── utils/       # Axios API client
```

---

## Local Setup

### Prerequisites
- Node.js (v18+ recommended) and npm
- MongoDB connection string (MongoDB Atlas or local)
- Supabase project (with Email Auth enabled and a `profiles` table)
- Optional for coding runner: `python3` and `g++` installed on `PATH`

### 1. Backend Setup
```bash
cd backend
npm install
```

Create `backend/.env` (never commit this file):
```env
PORT=5001
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>
JWT_SECRET=your_jwt_secret
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_supabase_service_role_key
FRONTEND_URL=http://localhost:3000
```

Start the backend server:
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
```

Optionally create `frontend/.env` to point to a custom API URL (defaults to `http://localhost:5001/api`):
```env
REACT_APP_API_URL=http://localhost:5001/api
```

Start the frontend dev server:
```bash
npm start
```

Build for production:
```bash
cd frontend
npm run build
```

---

## Deployment Notes (Render)

PrepWise is configured for deployment on **Render** as two services:

1. **Backend Web Service**
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment Variables:** `PORT`, `MONGO_URI`, `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`, `FRONTEND_URL` (set to your deployed frontend URL for email verification redirects).

2. **Frontend Static Site**
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `build`
   - **Environment Variables:** `REACT_APP_API_URL` (set to `https://<your-backend-service>.onrender.com/api`).
   - Add a rewrite rule in Render (`/*` → `/index.html`, Rewrite) so client-side React Router paths (`/dashboard`, `/practice`, `/profile`, etc.) resolve cleanly on refresh.
