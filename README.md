# HarvestLink Board: Backend (API)

**Project overview.** HarvestLink Board is a farmgate price and post-harvest spoilage reducer for smallholder farmers and traders in Ghana. This repository is the **REST API** (Node.js, Express, PostgreSQL). It handles accounts with roles (farmer, buyer, admin), produce and price listings, buyer inquiries, the post-harvest learning guides and admin oversight. The frontend lives in a separate repository.

## Deployment links

| Part | Link |
|---|---|
| Backend API (Render) | https://harvestlink-backend-6lbl.onrender.com |
| Frontend (GitHub Pages) | https://osman-gyan.github.io/harvestlink-frontend/ |
| Frontend repository | https://github.com/osman-Gyan/harvestlink-frontend |

> Render free services sleep after inactivity. The first request can take about 50 seconds.

## Login details

| Role | Email | Password |
|---|---|---|
| Admin | admin@harvestlink.com | Admin@12345 |
| Farmer / Seller | farmer@test.com | password123 |
| Buyer / Trader | buyer@test.com | password123 |

## Feature checklist

| # | Requirement | Done |
|---|---|---|
| 1 | Registration and login with distinct roles (farmer, buyer; admin seeded) | ✅ |
| 1 | Profile with region, role, contact and preferred market | ✅ |
| 1 | Update profile | ✅ |
| 2 | Sellers post produce/price entries (name, variety, quantity, unit price, market, freshness status, note) | ✅ |
| 2 | Search and filter by produce, location/market and freshness status | ✅ |
| 3 | Buyers send inquiries on a listing and track Pending / Accepted / Declined | ✅ |
| 3 | Farmers accept or decline inquiries | ✅ |
| 3 | Post-Harvest & Storage Guide with search and filter by crop or topic | ✅ |
| 4 | Admin can review, edit or remove any listing | ✅ |
| 4 | Admin can add, update and delete guides | ✅ |
| 4 | Admin summary: active listings, inquiries placed, users by role | ✅ |
| - | Passwords hashed (bcrypt), JWT auth, role-based access control | ✅ |
| - | Node.js + PostgreSQL; deployed on Render | ✅ |

## API summary

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET / PUT | `/api/auth/me` | logged in |
| GET | `/api/listings?q=&produce=&location=&status=` | public |
| POST / PUT / DELETE | `/api/listings`, `/api/listings/:id` | farmer (own) / admin |
| GET | `/api/listings/mine` | farmer |
| POST | `/api/inquiries` | buyer |
| GET | `/api/inquiries/mine`, `/api/inquiries/received` | buyer / farmer |
| PATCH | `/api/inquiries/:id` (accepted or declined) | farmer |
| GET | `/api/guides?q=&crop=&topic=` | public |
| POST / PUT / DELETE | `/api/guides`, `/api/guides/:id` | admin |
| GET | `/api/admin/stats`, `/api/admin/listings` | admin |

## Installation (run locally)

Requirements: Node.js 18+, PostgreSQL 14+.

```bash
git clone https://github.com/YOUR-USERNAME/harvestlink-backend.git
cd harvestlink-backend
npm install
cp .env.example .env        # then edit .env with your DB password and a JWT secret
```

Create the database (once):

```bash
psql -U postgres -c "CREATE DATABASE harvestlink;"
```

Create tables and demo data, then start the server:

```bash
npm run seed    # creates tables, admin + test users, sample guides and listings
npm start       # API on http://localhost:5001
```

Tables are also created automatically every time the server starts.

## Deploying to Render

1. Render dashboard → **New → PostgreSQL** (free). Copy its **External Database URL** (use it for seeding) and **Internal Database URL**.
2. **New → Web Service** → connect this repo. Build command `npm install`, start command `npm start`.
3. Environment variables: `DATABASE_URL` (Internal URL), `JWT_SECRET`, `FRONTEND_URL` (your GitHub Pages origin, e.g. `https://YOUR-USERNAME.github.io`, no path, no trailing slash), `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Add `DB_SSL=true` if you use the External URL.
4. Seed once from your computer: set `DATABASE_URL` in your local `.env` to the External URL, add `DB_SSL=true`, run `npm run seed`.

Database: PostgreSQL hosted on Neon. Tables are defined in src/schema.sql and demo data comes from npm run seed.

## AI Accountability & Attribution Log

## AI Accountability & Attribution Log

| AI tool | Used for | What I modified / verified myself |
|---|---|---|
| Claude (Anthropic) | Generated the starting Express project: folder structure, PostgreSQL schema, route handlers (auth, listings, inquiries, guides, admin), JWT/role middleware and the seed script | Created the `harvestlink` database, created my own `.env`, ran the seed script and started the server locally. Tested the API through the frontend as all three roles (farmer, buyer, admin): posting and editing listings, sending inquiries, accepting them and viewing admin stats. Opened `/api/guides` in the browser to confirm data was coming from my database. |
| Claude (Anthropic) | Explained how JWT login, bcrypt password hashing, parameterised SQL queries and CORS work, so I could follow the code | Read through each route file with the explanation beside it and confirmed that `.env` is ignored by Git so my password is not uploaded. |
| Claude (Anthropic) | Helped diagnose two setup errors by suggesting what to check | I ran the checks and applied the fixes myself (in reflection). |

### Personal reflection
When I first ran `npm run seed`, I got "SASL: client password must be a string", which meant the app had no database password. Using a command that prints the loaded variable with the password hidden, I saw `NOT LOADED` and found my file was named `.env .` instead of `.env`, so I renamed it. Later `npm start` failed with `EADDRINUSE` because macOS AirPlay Receiver already uses port 5000, so I moved the API to port 5001 in `.env` and updated my frontend config to match.