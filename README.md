# 🚗 Tesla Live Car Tracker

A modern, mobile-first, real-time car tracking dashboard with visual design inspired by **Octopus Electroverse**. Built specifically to stream live telemetry and trip history directly from **TeslaMate** running in Kubernetes / Docker.

---

## ✨ Features

- 🗺️ **Full-Screen Electroverse-Inspired Map**:
  - Built with **MapLibre GL JS** for smooth 60fps animations.
  - Multi-theme support: **Dark**, **Light**, and **Satellite**.
  - Heading rotation matching vehicle direction.
  - Custom glowing vehicle marker with live state indicators (Driving, Charging, Parked, Asleep).
  - One-touch **Follow Car** auto-centering camera mode.
- ⚡ **Live Real-Time Telemetry Stream**:
  - Subscribes directly to TeslaMate's MQTT broker using Server-Sent Events (SSE).
  - Speed (`km/h`), State of Charge (`%`), Usable Battery (`%`), Estimated & Rated Range (`km`).
  - Active power flow (`kW` acceleration vs regenerative braking indicator).
  - Real-time charging telemetry: `kW`, `V`, `A`, energy added (`kWh`), time to full charge.
  - Climate controls: Inside & Outside temperatures (`°C`), climate active status.
  - Security & vehicle closures: Locked / Unlocked, Sentry mode status, Doors, Frunk, Trunk, and Windows.
- 🧭 **Active Navigation HUD**:
  - Shows current destination, estimated minutes to arrival (ETA), remaining battery on arrival, and traffic delay indicators.
- 📜 **Historical Drives & Charging Log**:
  - Reads directly from TeslaMate's PostgreSQL database.
  - Browse past drives with start/end addresses, distance, duration, efficiency (`Wh/km`), and maximum speeds.
  - Tap any drive to draw and inspect the exact drive route path on the map.
  - Browse past charging sessions with energy added (`kWh`), starting/ending SoC, address, and cost.
- 🔒 **Role-Based PIN Access & Master Portal Lock**:
  - Two tiers of PIN authentication:
    - **Master PINs** (`MASTER_PINS`, default: `125727`): Full portal access with ability to lock or unlock the portal for normal users via a dedicated quick control button.
    - **Normal PINs** (`APP_PINS`, default: `123456`): Standard portal access. When the portal is locked, normal users see a minimalist "Site is locked, ask to unlock" screen.
  - Real-time lock/unlock state synchronization across active sessions via SSE.
  - Enforces CAPTCHA challenge after **3 failed login attempts**.
  - Supports Cloudflare Turnstile, hCaptcha, and **built-in zero-dependency self-hosted SVG CAPTCHA challenge** (works 100% offline).

---

## 🛠️ Architecture & Tech Stack

- **Framework**: Next.js (App Router, React 19, TypeScript, Tailwind CSS v4)
- **Map Engine**: MapLibre GL JS
- **Data Ingestion**:
  - Real-time: MQTT client (`mqtt`) via Server-Sent Events (`/api/car/live`)
  - Historical & Hydration: PostgreSQL (`pg`) pool querying TeslaMate tables
- **Authentication**: `jose` (JWT Session cookies) + Rate-limited PIN verification

---

## 🚀 Deployment to Kubernetes

The app is ready to deploy into the same namespace as TeslaMate and PostgreSQL:

```bash
# 1. (Optional) Customize PINs in k8s/secret.yaml
kubectl apply -f k8s/secret.yaml

# 2. Deploy the application
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml
```

The Kubernetes deployment automatically reuses the existing `postgres-secret` and `teslamate-secret` in the `default` namespace.

---

## 💻 Local Development & Docker

### Local dev server:
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Docker Compose:
```bash
docker compose up -d --build
```
