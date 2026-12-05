# HopLink Emergency Dispatch Dashboard

A full-stack hackathon prototype for the **HopLink** offline multi-hop civilian emergency messaging system.

This repository contains the **Emergency Dispatch Dashboard website and Express/SQLite backend** only. It does **not** modify or contain the Android application.

> **Prototype Disclaimer:** This is a hackathon prototype, not a real emergency-services dispatch integration. It displays gateway-relayed SOS packets and does not claim operator acknowledgement, emergency-services dispatch, or guaranteed mesh delivery.

---

## 1. Project Overview

HopLink enables civilian phones without internet access to send SOS messages over a multi-hop offline mesh network:

- **Phone A (Original Sender):** Creates an SOS alert while offline.
- **Phone B & Phone C (Relay Devices):** Forward the SOS packet across the offline mesh.
- **Phone D (Gateway Device):** Receives the SOS packet and has internet connectivity. Phone D uploads the original SOS packet to `POST /api/sos`.
- **HopLink Dashboard:** Stores the packet in SQLite, preserves the original sender's identity, message, hop path, and GPS coordinates (never replacing them with the gateway's location), and plots geolocated alerts on an OpenStreetMap GIS interface.

Normal person-to-person messages stay inside the HopLink Android app and are never sent to this dashboard.

---

## 2. Architecture Diagram

```mermaid
flowchart LR
    A["Phone A (Offline Sender)"] -->|"Offline Mesh Hop 1"| B["Phone B (Relay)"]
    B -->|"Offline Mesh Hop 2"| C["Phone C (Relay)"]
    C -->|"Offline Mesh Hop 3"| D["Phone D (Internet Gateway)"]
    D -->|"HTTPS POST /api/sos"| E["Express Backend on Render (Node.js + Zod)"]
    E -->|"INSERT OR IGNORE"| F["Persistent SQLite Disk (better-sqlite3)"]
    G["React + Vite + Leaflet 1.9.4 UI (Vercel)"] -->|"VITE_API_BASE_URL + /api/sos & /api/health"| E
```

---

## 3. Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, Recharts, Leaflet `1.9.4`, React-Leaflet `4.2.1`, Lucide React
- **Backend:** Node.js, Express, TypeScript, Zod
- **Database:** SQLite via `better-sqlite3` (persistent disk file, `DATA_DIR` configurable)
- **Map Tiles:** OpenStreetMap standard street map tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`)
- **Testing:** Vitest, Supertest, React Testing Library, JSDOM

---

## 4. Prerequisites & Local Development (Windows PowerShell)

1. Install **Node.js v20+** and **npm**.
2. Clone the repository and install dependencies:
   ```powershell
   Copy-Item .env.example .env
   npm install
   ```
3. Run both frontend (`http://localhost:5173`) and backend (`http://localhost:3001`):
   ```powershell
   npm run dev
   ```
   In local development, `VITE_API_BASE_URL` is left empty so Vite proxies `/api` and `/health` to `http://localhost:3001`.

### Build, Typecheck, and Test Commands
```powershell
npm run typecheck
npm test
npm run build
```

---

## 5. API Contract (Locked Android Contract)

- `POST /api/sos` — Accepts SOS packet JSON (`packetId`, `senderNodeId`, `senderName`, `message`, `hopCount`, `hopPath`, `gatewayNodeId`, `gatewayName`, `createdAtMs`, `uploadedAtMs`, plus optional nullable `latitude`, `longitude`, `accuracyMeters`). Unknown fields such as `locationCached` are tolerated. Duplicate `packetId` values return `HTTP 200` without overwriting.
- `GET /api/sos` — Returns `{ "alerts": [...] }` newest first.
- `GET /api/health` and `GET /health` — Executes `SELECT 1 AS ok` against SQLite and returns `HTTP 200` when healthy or `HTTP 503` if unavailable.

---

## 6. Deployment Instructions (Vercel Frontend + Render Backend)

Because this backend uses `better-sqlite3` with a persistent local SQLite database file (`hoplink.db`), **the Express backend cannot run on Vercel serverless functions** (which have ephemeral filesystems).

If the frontend is deployed to Vercel without `VITE_API_BASE_URL` pointing to a live Express backend, requests to `/api/health` and `/api/sos` hit Vercel's static SPA host and return `index.html`, causing `Unexpected token '<', "<!doctype "... is not valid JSON`.

### Step 1 — Deploy the Express + SQLite Backend on Render
1. In **Render**, create a new **Web Service** connected to `Codex296/DashBoard` (or use the included `render.yaml` blueprint).
2. **Build Command:** `npm install --include=dev && npm run build:server`
3. **Start Command:** `npm start`
4. **Health Check Path:** `/api/health`
5. **Persistent Disk:** Mount a persistent disk at `/var/data`.
6. **Environment Variables (Render):**
   - `NODE_ENV=production`
   - `DATA_DIR=/var/data`
   - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app` (comma-separated if multiple origins, or `*` for prototype testing)
7. Verify `https://<your-render-service>.onrender.com/api/health` returns JSON:
   ```json
   { "ok": true, "status": "healthy", "database": "connected" }
   ```

### Step 2 — Configure the Vercel Frontend
1. In **Vercel → Project Settings → Environment Variables**, add:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` (no trailing slash)
2. Ensure Vercel uses the included `vercel.json` (`buildCommand: npm run build:client`, `outputDirectory: dist/client`).
3. **Redeploy** the Vercel project so Vite bakes `VITE_API_BASE_URL` into the production frontend bundle.

### Alternative: Single Full-Stack Render Web Service
You can also deploy both frontend and backend together on Render (`npm install && npm run build`, `npm start`, `DATA_DIR=/var/data`, `NODE_ENV=production`) with `VITE_API_BASE_URL` unset.

---

## 7. Judge Mode

- **Judge Mode tab:** Interactive mesh topology simulator (6 scenarios, draggable nodes, packet animation, playback controls) and **Real SOS Route Replay** (replays recorded `hopPath` from actual backend alerts).
- **Judge Map Demo: OFF / ON:** Previews 5 in-memory simulated Bengaluru SOS alerts on the Map, Live SOS Feed, Summary Stats, Analytics, and Alert History without touching SQLite.

---

## 8. Troubleshooting

- **`Unexpected token '<', "<!doctype "... is not valid JSON` on Vercel:** `VITE_API_BASE_URL` is missing or the Express backend is not deployed. Deploy the backend to Render, set `VITE_API_BASE_URL` in Vercel, and redeploy Vercel.
- **Backend Disconnected in UI:** Check that the Render backend `/api/health` returns HTTP 200 JSON and that `CORS_ORIGIN` on Render includes your Vercel origin.
