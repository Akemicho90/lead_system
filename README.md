# Lead System

A zero-cost, database-free lead capture system using a **React** front end and a stateless **Node.js (Express + Nodemailer)** pass-through API designed for **Render**.

## Project Structure

- `frontend/` — React + Vite front end with a dark frosted-glassmorphism showcase card, bottom-left chartreuse aura, minimalist high-contrast white form, browser validation, and Render cold-start loading feedback.
- `backend/` — Express API (`POST /api/leads`, `GET /health`) with strict `cors` origin allowlisting, payload validation, and Nodemailer SMTP dispatch to two configured recipient addresses.
- `render.yaml` — Render Blueprint defining the Node web service and static front-end site.

## Local Development

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your SMTP_USER, SMTP_PASS, LEAD_TO_EMAIL, and LEAD_CC_EMAIL
npm install
npm run dev
```

The API runs on `http://localhost:3001` by default.

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:3001`.

## Render Deployment

1. Push this repository to GitHub.
2. In Render, create a **Blueprint** from the repo (or create the two services manually from `render.yaml`):
   - **Backend (`lead-system-api`)**: Set `ALLOWED_ORIGIN` to your front-end Render URL (e.g. `https://lead-system-web.onrender.com`), plus `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `LEAD_TO_EMAIL`, and `LEAD_CC_EMAIL`.
   - **Frontend (`lead-system-web`)**: Set `VITE_API_BASE_URL` to your backend Render URL (e.g. `https://lead-system-api.onrender.com`), then trigger a deploy so Vite bakes the API URL into the static bundle.
