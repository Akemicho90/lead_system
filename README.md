# Lead System

A zero-cost, database-free lead capture system using a **React** front end and a stateless **Node.js (Express + Nodemailer)** service deployed together on **Render**.

## Project Structure

- `frontend/` — React + Vite front end with a frosted-glassmorphism form, browser validation, top-left back button, and Render cold-start loading feedback.
- `backend/` — Express server (`POST /api/leads`, `GET /health`) that validates submissions, dispatches emails via Nodemailer to two configured recipients, and serves the built `frontend/dist` bundle.
- `render.yaml` — Render Blueprint for the single-server deployment.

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

## Render Deployment (Single-Server)

In your Render Web Service (`https://lead-system-hqxs.onrender.com`):

- **Root Directory:** *(leave completely empty)*
- **Build Command:**
  ```bash
  npm install --prefix backend && npm install --prefix frontend && npm run build --prefix frontend
  ```
- **Start Command:**
  ```bash
  npm start --prefix backend
  ```
- **Environment Variables:** `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` (a sender email verified in Brevo, e.g. `"Lead System <you@gmail.com>"`), `LEAD_TO_EMAIL`, `LEAD_CC_EMAIL` (and optionally `ALLOWED_ORIGIN` if you also allow an external domain). *(Brevo sends over HTTPS port 443, avoiding Render Free tier's outbound SMTP block on ports 25/465/587.)*
