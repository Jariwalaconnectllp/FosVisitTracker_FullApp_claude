# 🗺️ FOS Visit Tracker

A full-stack Field Officer / Salesman Visit Tracking web application. Salesmen log dealer visits with photo + GPS proof, Branch Managers (BM) set monthly visit targets and track team performance, and detailed reports show visit history per dealer (salesman vs BM visits).

---

## ✨ Features

- **3 user roles**: Admin, Branch Manager (BM), Salesman — each with their own dashboard and permissions
- **Log visits** with dealer search, photo upload, GPS capture, purpose, remarks, outcome
- **Target vs Achieved** tracking with color-coded progress (green/amber/red)
- **BM visits tracked separately** from salesman visits — compare both per dealer
- **6 report types**: Dealer Visit Report, Salesman Performance, Monthly Summary, Dealer Coverage, Purpose Analysis, BM vs Salesman comparison
- **Dealer "needs attention" alerts** — flags dealers not visited in 30+ days
- **Excel export** on key reports
- **Mobile-first design** — built for salesmen using phones in the field
- **Fast by design** — batched database queries (no N+1 lag), debounced search, paginated lists, indexed database fields

---

## 🧱 Tech Stack

- **Frontend:** React 18 + Vite, Tailwind CSS, React Router, Recharts, Axios
- **Backend:** Node.js + Express
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** JWT + bcrypt
- **File uploads:** Cloudinary (photo proof of visits)
- **Excel export:** ExcelJS

---

## 📋 Prerequisites

Before you start, install/create:

1. **Node.js 18+** — [nodejs.org](https://nodejs.org)
2. **PostgreSQL database** — easiest free option: [Supabase](https://supabase.com) or [Render PostgreSQL](https://render.com)
3. **Git** — [git-scm.com](https://git-scm.com)
4. **Cloudinary account (free)** — [cloudinary.com](https://cloudinary.com) for photo uploads

---

## 🚀 Local Setup (Run on your computer first)

### Step 1: Install dependencies

```bash
# Backend
cd server
npm install

# Frontend (in a new terminal)
cd client
npm install
```

### Step 2: Configure environment variables

```bash
cd server
cp .env.example .env
```

Open `server/.env` and fill in:

```env
DATABASE_URL="postgresql://user:password@host:5432/dbname"
JWT_SECRET="any-random-long-string-here"
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
```

Get your Cloudinary credentials from your Cloudinary Dashboard (cloud name, API key, API secret are shown right on the homepage after signup).

### Step 3: Setup the database

```bash
cd server
npx prisma migrate dev --name init
npx prisma db seed
```

This creates all tables and fills them with realistic demo data (10 salesmen, 2 BMs, 1 admin, 20 dealers, 200+ visits).

### Step 4: Run the app

**Option A — one command (recommended):**
```bash
# from the project root folder
./start.sh
```

**Option B — manually, two terminals:**
```bash
# Terminal 1
cd server
npm run dev

# Terminal 2
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🔑 Default Login Credentials (Demo Data)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@company.com | Admin@1234 |
| Branch Manager | bm1@company.com | BM@1234 |
| Branch Manager | bm2@company.com | BM@1234 |
| Salesman | salesman1@company.com | Sales@1234 |
| Salesman | salesman2@company.com … salesman10@company.com | Sales@1234 |

**⚠️ Change these passwords before going live with real data.**

---

## ☁️ Deploy to Production (GitHub → Vercel + Render)

### Step 1: Push to GitHub

```bash
cd fos-visit-tracker
git init
git add .
git commit -m "Initial commit - FOS Visit Tracker"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/fos-visit-tracker.git
git push -u origin main
```

### Step 2: Deploy the Backend on Render.com (Free)

1. Go to [render.com](https://render.com) → Sign up / log in
2. Click **New +** → **Web Service**
3. Connect your GitHub repo
4. Render will detect `render.yaml` automatically — confirm settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install && npx prisma generate && npx prisma migrate deploy`
   - **Start Command:** `npm start`
5. Add environment variables in the Render dashboard (same as your `.env` file): `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
6. For `DATABASE_URL`, either create a free Render PostgreSQL database (New + → PostgreSQL) and copy its connection string, or use Supabase
7. Click **Create Web Service** — wait for deploy. Copy the live URL (e.g. `https://fos-visit-tracker-api.onrender.com`)
8. Once live, run the seed once via Render Shell tab: `npx prisma db seed`

### Step 3: Deploy the Frontend on Vercel (Free)

1. Go to [vercel.com](https://vercel.com) → Sign up / log in
2. Click **Add New** → **Project** → Import your GitHub repo
3. Set **Root Directory** to `client`
4. Before deploying, update `client/vite.config.js` proxy is only for local dev — for production, you need the frontend to call your live backend. Add an environment variable in Vercel:
   - `VITE_API_URL` = `https://fos-visit-tracker-api.onrender.com/api/v1`
5. Update `client/src/services/api.js` baseURL to use `import.meta.env.VITE_API_URL || '/api/v1'` (already supports this pattern — just confirm before deploy)
6. Click **Deploy**

Your app is now live! Visit your Vercel URL to start using it.

### Step 4: Update CORS

Go back to Render → your backend service → environment variables → set `CLIENT_URL` to your Vercel URL (e.g. `https://fos-visit-tracker.vercel.app`) so the backend allows requests from your live frontend. Redeploy the backend.

---

## 👤 Adding Your First Real Dealer and Salesman

1. Log in as a BM (or Admin)
2. Go to **Manage Salesmen** → click **Add Salesman** → fill in their name, email, and phone. They'll get a default password (`Sales@1234`) which they should change after first login
3. Go to **Manage Dealers** → click **Add Dealer** → fill in dealer details and assign a unique dealer code
4. Go to the dealer's page and assign it to one or more salesmen
5. Go to **Set Targets** to assign a monthly visit target to each salesman

---

## 🛠️ Troubleshooting

**"Cannot connect to database"**
Double check your `DATABASE_URL` format: `postgresql://user:password@host:port/database`. Make sure your database allows external connections if using a remote host.

**"Photo upload fails"**
Check that `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are correctly set in `.env`. Photos are optional — the app works without them if `REQUIRE_PHOTO_ON_VISIT=false`.

**"CORS error in browser console"**
Make sure `CLIENT_URL` in your backend `.env` matches your frontend's actual URL exactly (including https:// and no trailing slash).

**"Login fails with correct password"**
Run `npx prisma db seed` again — this is safe to re-run, it uses upserts and won't duplicate data.

**App feels slow with lots of data**
The database schema includes indexes on the most-queried fields (visitorId, dealerId, month/year). If you have 10,000+ visits and still see lag, consider adding read replicas or upgrading your database plan — the app's queries are already batched to avoid N+1 patterns.

---

## 📁 Project Structure

```
fos-visit-tracker/
├── client/          # React frontend
├── server/          # Express backend + Prisma schema
├── render.yaml       # Backend deployment config
├── start.sh           # One-command local dev script
└── README.md
```

---

## 📝 License

Free to use and modify for your business.
