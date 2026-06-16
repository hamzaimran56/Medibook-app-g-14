# MediBook — Hospital Appointment Booking System

A production-ready full-stack mobile app for hospital appointment booking. Patients can browse doctors, book appointments, and track their history. Admins manage doctors, departments, and all appointments.

---

## Screenshots

| Login | Patient Home | Doctor Booking | Admin Dashboard |
|-------|-------------|----------------|-----------------|
| Sign in with email & password | Stats, upcoming & recent appts | Pick date, slot, confirm | Stats, manage doctors, appointments |

---

## Seed Credentials (development)

| Role    | Email                    | Password     |
|---------|--------------------------|--------------|
| Admin   | `admin@medibook.com`     | `Admin@123`  |
| Patient | `patient@medibook.com`   | `Patient@123`|

---

## Tech Stack

| Layer      | Technology                                        |
|------------|---------------------------------------------------|
| Mobile     | Expo SDK 54, React Native, Expo Router v6, TypeScript |
| API        | Node.js 24, Express 5, TypeScript                 |
| Database   | MongoDB Atlas + Mongoose 9                        |
| Auth       | JWT (access 15m + refresh 7d), bcryptjs           |
| Build      | pnpm workspaces, esbuild, Expo EAS                |

---

## Monorepo Structure

```
medibook/
├── artifacts/
│   ├── api-server/      # Express REST API
│   └── mobile/          # Expo React Native app
├── lib/
│   ├── api-client-react/ # Shared customFetch + React Query hooks
│   ├── api-spec/         # OpenAPI specification
│   └── api-zod/          # Generated Zod schemas
├── package.json          # Root workspace config
├── pnpm-workspace.yaml   # pnpm workspace + catalog
├── tsconfig.base.json
├── BACKEND.md            # Full API reference
└── FRONTEND.md           # Mobile app reference
```

---

## Prerequisites

| Tool            | Version  | Install                                         |
|-----------------|----------|-------------------------------------------------|
| Node.js         | ≥ 20     | https://nodejs.org                              |
| pnpm            | ≥ 9      | `npm install -g pnpm`                           |
| MongoDB Atlas   | any      | https://mongodb.com/atlas (free tier works)     |
| Expo Go (phone) | latest   | App Store / Google Play                         |
| EAS CLI (APK)   | latest   | `npm install -g eas-cli`                        |

---

## Local Setup

### 1 — Clone & Install

```bash
git clone <your-repo-url> medibook
cd medibook
pnpm install
```

### 2 — Configure API Server Environment

Create `artifacts/api-server/.env`:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/medibook?retryWrites=true&w=majority
JWT_SECRET=change-this-to-a-long-random-string
JWT_REFRESH_SECRET=change-this-to-another-long-random-string
PORT=5000
NODE_ENV=development
```

> **MongoDB Atlas (free):** Create a cluster at https://cloud.mongodb.com, create a database user, whitelist your IP (`0.0.0.0/0` for dev), and copy the connection string.

> **Local MongoDB:** Use `MONGODB_URI=mongodb://localhost:27017/medibook` if you have MongoDB installed locally.

### 3 — Configure Mobile Environment

Create `artifacts/mobile/.env.local`:

```env
# Your machine's LAN IP (so Expo Go on your phone can reach the API)
EXPO_PUBLIC_API_URL=http://192.168.1.100:5000
```

Find your LAN IP:
- **macOS/Linux:** `ifconfig | grep "inet " | grep -v 127.0.0.1`
- **Windows:** `ipconfig | findstr "IPv4"`

### 4 — Run API Server

```bash
pnpm --filter @workspace/api-server run dev
```

On first run, it automatically seeds the database with:
- 6 departments (Cardiology, Neurology, Orthopedics, Pediatrics, Dermatology, General Medicine)
- 6 doctors with Mon–Fri 9:00–17:00 schedules
- Admin user: `admin@medibook.com` / `Admin@123`
- Patient user: `patient@medibook.com` / `Patient@123`

**Health check:** `curl http://localhost:5000/api/healthz` → `{"status":"ok"}`

### 5 — Run Mobile App

```bash
pnpm --filter @workspace/mobile run dev
```

Options:
- **Web browser:** Open http://localhost:8081 (for quick testing)
- **Expo Go (iOS/Android):** Scan the QR code in the terminal with the Expo Go app
- **Android Emulator:** Press `a` in the terminal (requires Android Studio + emulator)
- **iOS Simulator:** Press `i` in the terminal (macOS + Xcode required)

> ⚠️ On Expo Go with a physical phone, make sure your phone and computer are on the **same Wi-Fi network** and `EXPO_PUBLIC_API_URL` points to your machine's LAN IP.

---

## Building an Android APK

### Option A — Preview APK (recommended for testing)

```bash
# 1. Create an Expo account at https://expo.dev if you don't have one
npm install -g eas-cli
eas login

# 2. Configure EAS (run from the mobile app directory)
cd artifacts/mobile
eas build:configure

# 3. Build the APK
eas build --platform android --profile preview
```

This produces a `.apk` file you can install directly on any Android device.

### Option B — Production AAB (for Play Store)

```bash
eas build --platform android --profile production
```

### Option C — Local build (no Expo account needed)

```bash
cd artifacts/mobile
# Requires Android Studio + Android SDK
npx expo run:android
```

### EAS Configuration (`eas.json`)

The `artifacts/mobile/eas.json` file should contain:

```json
{
  "cli": { "version": ">= 10.0.0" },
  "build": {
    "preview": {
      "android": { "buildType": "apk" }
    },
    "production": {
      "android": { "buildType": "aab" }
    }
  }
}
```

If `eas.json` doesn't exist, `eas build:configure` creates it.

---

## Building for iOS

```bash
cd artifacts/mobile
eas build --platform ios --profile preview
```

> iOS builds require an Apple Developer account ($99/year). For simulator testing only, you can use `npx expo run:ios` on macOS.

---

## Deploying the API Server

### Option A — Railway (easiest)

1. Push your code to GitHub
2. Go to https://railway.app → New Project → Deploy from GitHub
3. Select the `artifacts/api-server` directory (or root with start command)
4. Set environment variables: `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`
5. Railway auto-detects the build and start scripts

**Start command:** `pnpm --filter @workspace/api-server run start`  
**Build command:** `pnpm install && pnpm --filter @workspace/api-server run build`

### Option B — Vercel

1. Install Vercel CLI: `npm install -g vercel`
2. Add `artifacts/api-server/vercel.json`:
```json
{
  "version": 2,
  "builds": [{ "src": "dist/index.mjs", "use": "@vercel/node" }],
  "routes": [{ "src": "/(.*)", "dest": "dist/index.mjs" }]
}
```
3. Build: `pnpm --filter @workspace/api-server run build`
4. Deploy: `cd artifacts/api-server && vercel --prod`
5. Set env vars in Vercel dashboard

### Option C — Render

1. Create account at https://render.com
2. New Web Service → connect GitHub repo
3. Build command: `pnpm install && pnpm --filter @workspace/api-server run build`
4. Start command: `node artifacts/api-server/dist/index.mjs`
5. Add environment variables
6. Free tier includes 750h/month

### Option D — VPS / DigitalOcean Droplet

```bash
# On the server:
git clone <repo>
cd medibook
pnpm install
pnpm --filter @workspace/api-server run build

# Run with PM2 for process management:
npm install -g pm2
pm2 start artifacts/api-server/dist/index.mjs --name medibook-api
pm2 save
pm2 startup
```

---

## After Deploying the API

Update your mobile app to point to the production API:

**For Expo Go / development build:**  
Set `EXPO_PUBLIC_API_URL=https://your-api-domain.com` in `artifacts/mobile/.env.local`

**For EAS Build:**  
Add to `eas.json` under your build profile:
```json
{
  "build": {
    "production": {
      "env": {
        "EXPO_PUBLIC_API_URL": "https://your-api-domain.com"
      }
    }
  }
}
```

Or set in the Expo dashboard under your project's environment variables.

---

## Useful Commands

```bash
# Install all dependencies
pnpm install

# Run API server (dev, with auto-rebuild)
pnpm --filter @workspace/api-server run dev

# Run mobile app
pnpm --filter @workspace/mobile run dev

# Typecheck everything
pnpm run typecheck

# Build API for production
pnpm --filter @workspace/api-server run build

# Push DB schema changes (if using Drizzle - not needed for MongoDB)
pnpm --filter @workspace/db run push
```

---

## Troubleshooting

### "Cannot connect to API" on Expo Go
- Ensure API server is running (`curl http://localhost:5000/api/healthz`)
- Check `EXPO_PUBLIC_API_URL` uses your **LAN IP**, not `localhost`
- Confirm phone and computer are on the same Wi-Fi

### MongoDB connection failed
- Check `MONGODB_URI` is correct
- Atlas: whitelist your IP in Network Access → Add IP Address → `0.0.0.0/0`
- Atlas: ensure the DB user has `readWrite` permissions

### "Metro bundler error" on web
- Run `pnpm install` again to ensure all packages are installed
- Clear Metro cache: `npx expo start --clear`

### Expo Go shows "Something went wrong"
- Check browser console or terminal logs for the actual error
- Ensure the API server is reachable from the phone

### Login fails with correct credentials
- The API server resets seed user passwords on every restart (by design)
- If you changed a seed user's password manually, restart the API server to reset it

---

## API Documentation

See **[BACKEND.md](./BACKEND.md)** for the full REST API reference including all endpoints, request/response shapes, authentication, and deployment instructions.

## Frontend Documentation

See **[FRONTEND.md](./FRONTEND.md)** for the mobile app architecture, navigation structure, component API, and TypeScript types.
