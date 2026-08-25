# AGENTS.md

## 🚀 Mandatory Deployment Workflow

Whenever making code, configuration, or UI changes to this project, **always build, import, and deploy permanently to the local k3s cluster**:

### 1. Build the Docker Image
```bash
docker build -t car-tracker:latest .
```

### 2. Import into k3s Containerd
```bash
docker save car-tracker:latest | sudo k3s ctr images import -
```

### 3. Apply Kubernetes Manifests & Secrets (if modified)
```bash
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/deployment.yaml
```

### 4. Restart Deployment & Verify Rollout
```bash
kubectl rollout restart deployment car-tracker
kubectl rollout status deployment car-tracker
```

### 5. Verify Pod Health
```bash
kubectl get pods -l app=car-tracker
```

---

## 🔒 Security, Authentication & Role Invariants

### 1. Two-Tier PIN System
- **Master PINs** (`MASTER_PINS`, default: `125727`):
  - Full telemetry, live streaming, and trip history access.
  - Can toggle portal locked/unlocked state via the dedicated quick control button in the UI (`POST /api/auth/lock`).
- **Normal PINs** (`APP_PINS`, default: `123456`):
  - Standard viewer access.
  - When the portal is locked, normal users see the minimalist full-screen `"Site is locked, ask to unlock"` screen (`LockedScreen.tsx`) and telemetry endpoints return `423 Locked`.
- **Portal Lock Initial State**: Defaults to **locked** (`true`) in memory on application startup.

### 2. Real-Time Lock State Synchronization
- Lock/unlock transitions are broadcast live over the Server-Sent Events (`/api/car/live`) stream.
- Connected normal clients automatically lock or unlock in real time without needing a browser reload.

### 3. Brute-Force Defense & CAPTCHA
- Failed attempts are tracked per IP in memory (`failedAttemptsMap` in `src/lib/auth.ts`).
- **$\ge$ 3 failed attempts**: Requires CAPTCHA verification (supports Cloudflare Turnstile, hCaptcha, or built-in self-hosted SVG CAPTCHA).
- Valid logins issue an HTTP-only JWT session cookie (`car_track_session`).

---

## 📡 Real-Time Telemetry & Data Sources

### 1. MQTT Telemetry Stream (`src/lib/mqtt.ts`)
- Connects to the local MQTT broker (`teslamate` broker credentials from `teslamate-secret`).
- Subscribes to topics: `teslamate/cars/1/#` (e.g. `latitude`, `longitude`, `speed`, `battery_level`, `power`, `heading`, `state`, `shift_state`, `inside_temp`, `outside_temp`, `doors_open`, `locked`, `sentry_mode`, etc.).
- Streams updates to the frontend via Server-Sent Events at [`/api/car/live`](./src/app/api/car/live/route.ts).

### 2. PostgreSQL Historical Data & Geocoding (`src/lib/db.ts`)
- Reuses the existing PostgreSQL database (`teslamate` db from `postgres-secret`).
- Queries tables: `cars`, `positions`, `drives`, `charging_processes`, `addresses`, `geofences`, and `states`.
- Endpoints:
  - [`/api/car/history`](./src/app/api/car/history/route.ts): Recent drives and charging sessions.
  - [`/api/car/drive/[id]`](./src/app/api/car/drive/%5Bid%5D/route.ts): Detailed GPS route polyline points for map visualization.
  - [`/api/car/status`](./src/app/api/car/status/route.ts): Latest car telemetry snapshot.

---

## 🌐 Internationalization (i18n) & UI Conventions

- **Supported Languages**: Portuguese (`pt`, default) and English (`en`).
- All user-facing strings must be added to [`src/lib/i18n.ts`](./src/lib/i18n.ts) in both `pt` and `en` dictionaries.
- UI styling follows a mobile-first responsive layout matching the Octopus Electroverse dark/emerald design system using CSS variables (`var(--bg-page)`, `var(--card-bg)`, `var(--text-primary)`).
- Map is powered by **MapLibre GL JS** with support for Dark, Light, and Satellite base layers with smooth camera rotation.

---

## 📁 Key File Structure Reference

```
gps/
├── AGENTS.md                   # Mandatory deployment steps & agent invariants
├── Dockerfile                  # Multi-stage production container build
├── k8s/                        # Kubernetes manifests (deployment, service, secret, ingress)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/           # Login, logout, check, lock/unlock, captcha routes
│   │   │   └── car/            # Live SSE stream, status, history, drive routes
│   │   ├── page.tsx            # Main single-page tracking application
│   │   └── layout.tsx          # Root HTML layout and metadata
│   ├── components/
│   │   ├── MapView.tsx         # MapLibre GL map, car marker & drive route polylines
│   │   ├── QuickControls.tsx   # Top-right HUD controls (follow car, theme, lock, logout)
│   │   ├── BottomSheet.tsx     # Mobile bottom drawer (Cockpit, Drives, Charges)
│   │   ├── AuthModal.tsx       # PIN numpad & CAPTCHA modal
│   │   ├── LockedScreen.tsx    # Minimalist full-screen locked state for normal users
│   │   └── LiveViewersWidget.tsx# Active viewer counter badge
│   └── lib/
│       ├── auth.ts             # Roles, JWT, rate limiting, and in-memory portal lock state
│       ├── db.ts               # PostgreSQL database connection and queries
│       ├── mqtt.ts             # MQTT subscriber and live telemetry cache
│       ├── i18n.ts             # English & Portuguese translations
│       └── types.ts            # Core TypeScript interfaces
```

