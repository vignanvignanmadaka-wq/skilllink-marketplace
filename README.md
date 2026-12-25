# SkillLink — Connecting Skilled Workers with Customers

[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Express.js](https://img.shields.io/badge/Express-4-111827?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![React](https://img.shields.io/badge/React-Vite-61DAFB?style=flat-square&logo=react&logoColor=111827)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=flat-square)](LICENSE)

SkillLink is a full-stack **MERN** (`MongoDB`, `Express.js`, `React.js`, `Node.js`) digital workforce marketplace designed to connect customers with verified skilled workers and service professionals.

```mermaid
flowchart LR
  Customer["Customer / Worker / Admin UI (React + Tailwind)"] -->|"JWT Auth"| API["Express REST API"]
  API --> Discovery["MongoDB Aggregation + Haversine Radius Search"]
  API --> Workflow["Requests -> Quotations -> Price Negotiation -> Booking"]
  API --> Payments["Razorpay HMAC-SHA256 Checkout & Invoices"]
  API --> DB["MongoDB / Embedded Fallback"]
```

## Core Features Implemented

- **Separate Registration & Role-Based Authentication**: Dedicated Customer, Worker, and Administrator flows using `JWT` and `bcryptjs` with protected API routes and React route guards.
- **Worker Profiles & Verification**: Workers configure specialization, categories, skills, experience, hourly/visit rates, location, service radius (km), contact info, and availability schedule, plus upload verification documents (`multer`) for Administrator review.
- **Skill-Based & Location-Based Discovery**: Search and filter workers using **MongoDB Aggregation Framework** pipelines and Haversine service-radius matching by skill, category, city/area, GPS coordinates, experience, availability, and ratings.
- **Service Requests, Quotations & Price Negotiation**: Customers submit requests with preferred schedules and budgets; verified workers submit quotations; both parties negotiate service charges with an auditable counter-offer log before confirming bookings.
- **Booking Lifecycle Tracking**: Real-time milestone updates (`confirmed` → `scheduled` → `in_progress` → `completed`) with activity logs.
- **Payments, Promos & Invoices**: Supports **Razorpay** online checkout (with HMAC-SHA256 signature verification and built-in sandbox checkout mode when live keys aren't set) and **Cash on Service**, promotional discount codes, and printable/PDF-ready itemized **Invoices**.
- **Customer Interaction & Trust**: Post-service star ratings & written reviews (re-aggregated via MongoDB `$group`), contextual customer-worker messaging, in-app notifications + **Nodemailer** email triggers, booking history, and dispute resolution.
- **Administrator Command Center**: MongoDB Aggregation analytics, worker verification approval/rejection queue, user suspension/activation, service category CRUD, platform job monitoring, dispute resolution, and promotional offer management.

## Demo Accounts (Seeded Automatically)

- **Customer**: `customer@skilllink.com` / `Password123!`
- **Verified Worker**: `worker@skilllink.com` / `Password123!`
- **Pending Verification Worker**: `arjun.pending@skilllink.com` / `Password123!`
- **Administrator**: `admin@skilllink.com` / `Password123!`

## Running Locally

1. Install dependencies:
   ```bash
   npm run install:all
   ```
2. Configure environment variables in `backend/.env` (optional: external `MONGODB_URI`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `SMTP_*`; by default a persistent local embedded MongoDB starts automatically if no external `mongod` is running).
3. Start the backend (`http://localhost:5000`) and frontend (`http://localhost:5173`):
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
4. Run automated backend E2E tests and frontend production build:
   ```bash
   npm run test:backend
   npm run build
   ```
