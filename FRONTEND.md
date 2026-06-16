# MediBook — Frontend (Mobile App) Documentation

## Overview

MediBook's mobile app is built with **Expo SDK 54** (React Native + TypeScript) using **Expo Router v6** for file-system based navigation. It targets iOS, Android, and Web from a single codebase.

---

## Tech Stack

| Concern           | Library                                     |
|-------------------|---------------------------------------------|
| Framework         | React Native + Expo SDK 54                  |
| Navigation        | Expo Router v6 (file-system routing)        |
| State/Data        | React Query (`@tanstack/react-query`)        |
| Auth/Storage      | `@react-native-async-storage/async-storage` |
| HTTP Client       | Custom `customFetch` (workspace lib)        |
| Icons             | `@expo/vector-icons` (Ionicons)             |
| Haptics           | `expo-haptics`                              |
| Fonts             | `expo-font`, Inter via `@expo-google-fonts` |

---

## Project Structure

```
artifacts/mobile/
├── app/                        # Expo Router pages (file = route)
│   ├── _layout.tsx             # Root layout — AuthProvider + QueryClient
│   ├── index.tsx               # Redirect → /(auth)/login or role tabs
│   ├── (auth)/                 # Unauthenticated screens
│   │   ├── _layout.tsx         # Stack navigator
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   ├── forgot-password.tsx
│   │   ├── otp-verify.tsx
│   │   └── reset-password.tsx
│   ├── (patient)/              # Patient tab navigator
│   │   ├── _layout.tsx         # Tab bar (Home / Doctors / Bookings / Profile)
│   │   ├── index.tsx           # Home dashboard
│   │   ├── doctors.tsx         # Browse + filter doctors
│   │   ├── doctor/[id].tsx     # Doctor detail + booking modal
│   │   ├── bookings.tsx        # My appointments list
│   │   └── profile.tsx         # Profile editor
│   ├── (admin)/                # Admin tab navigator
│   │   ├── _layout.tsx         # Tab bar (Dashboard / Doctors / Appts / Settings)
│   │   ├── index.tsx           # Admin dashboard with stats
│   │   ├── doctors.tsx         # Doctor CRUD
│   │   ├── appointments.tsx    # All appointments + status management
│   │   ├── departments.tsx     # Department CRUD
│   │   ├── patients.tsx        # Patient list
│   │   └── settings.tsx        # App settings
│   └── (tabs)/                 # Legacy redirect (not used)
├── components/                 # Shared UI components
│   ├── ui/
│   │   ├── Button.tsx          # Branded button (primary / outline / ghost)
│   │   ├── Input.tsx           # Form input with icon + error state
│   │   └── SkeletonLoader.tsx  # Shimmer loading placeholder
│   ├── AppointmentCard.tsx     # Appointment list item with status badge
│   ├── DoctorCard.tsx          # Doctor list item with rating + fee
│   ├── StatCard.tsx            # Dashboard metric card
│   ├── StatusBadge.tsx         # Color-coded status pill
│   ├── ErrorBoundary.tsx       # React error boundary wrapper
│   └── ErrorFallback.tsx       # Fallback UI for errors
├── context/
│   └── AuthContext.tsx         # JWT session management
├── services/
│   ├── api.ts                  # Typed fetch helpers (get/post/put/patch/del)
│   └── types.ts                # All TypeScript interface definitions
├── constants/
│   └── colors.ts               # Brand color palette
└── hooks/
    └── useColors.ts            # Color-aware hook
```

---

## Navigation Flow

```
app/index.tsx
   │
   ├── isLoading → splash / loading screen
   ├── not logged in → /(auth)/login
   ├── role = PATIENT → /(patient)/ (tabs)
   └── role = ADMIN   → /(admin)/  (tabs)
```

### Auth Group `(auth)`
Stack-based. No tab bar.
- `/login` → `/register` ↔ mutual link
- `/login` → `/forgot-password` → `/otp-verify` → `/reset-password`

### Patient Group `(patient)`
Bottom tab bar with 4 tabs:

| Tab      | Screen file           | Description                              |
|----------|-----------------------|------------------------------------------|
| Home     | `(patient)/index.tsx` | Stats cards + upcoming + recent appts    |
| Doctors  | `doctors.tsx`         | Search/filter doctors by department      |
| Bookings | `bookings.tsx`        | Full appointment history with cancel     |
| Profile  | `profile.tsx`         | Edit name/phone/photo + logout           |

Doctor booking flow: `doctors.tsx` → `doctor/[id].tsx` → pick date → pick slot → confirm modal → `POST /appointments`

### Admin Group `(admin)`
Bottom tab bar with 4 tabs:

| Tab          | Screen file             | Description                              |
|--------------|-------------------------|------------------------------------------|
| Dashboard    | `(admin)/index.tsx`     | Stats + doctor/dept counts + recent appts|
| Doctors      | `doctors.tsx`           | CRUD doctors + assign department         |
| Appointments | `appointments.tsx`      | View all + filter by status + update     |
| Settings     | `settings.tsx`          | Manage depts, patients, notifications    |

---

## Authentication & Session

**File:** `context/AuthContext.tsx`

The `AuthProvider` wraps the entire app and provides:

```typescript
interface AuthContextValue {
  user: User | null;        // logged-in user object
  accessToken: string | null;
  isLoading: boolean;       // true while checking stored token on app start
  login(email, password): Promise<void>;
  register(data): Promise<void>;
  logout(): Promise<void>;
  updateUser(user): void;
}
```

**Token lifecycle:**
1. On login/register: access + refresh tokens stored; access in React state, refresh in `AsyncStorage`
2. On app start: reads refresh token from `AsyncStorage`, calls `POST /api/auth/refresh` to restore session
3. Every API call: `setAuthTokenGetter` gives `customFetch` the current access token via closure
4. On logout: calls `POST /api/auth/logout` then clears both tokens from state and `AsyncStorage`

---

## API Service Layer

**File:** `services/api.ts`

Simple wrappers around `customFetch` from `@workspace/api-client-react`:

```typescript
get<T>(path)           // GET /api{path}
post<T>(path, body)    // POST /api{path}
put<T>(path, body)     // PUT /api{path}
patch<T>(path, body)   // PATCH /api{path}
del<T>(path)           // DELETE /api{path}
```

All throw `ApiError` (with `.status`, `.data`, `.message`) on non-2xx responses.

**Base URL configuration** (in `AuthContext.tsx`):
```typescript
// For Expo web (running against the Replit proxy):
setBaseUrl(`https://${process.env.EXPO_PUBLIC_DOMAIN}`);

// For native (Expo Go on local network):
// EXPO_PUBLIC_API_URL=http://192.168.x.x:5000
setBaseUrl(process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:5000");
```

---

## Key TypeScript Types

**File:** `services/types.ts`

```typescript
interface User {
  _id: string; name: string; email: string; phone: string;
  role: "PATIENT" | "ADMIN"; profileImage?: string; isActive: boolean;
}

interface Doctor {
  _id: string; name: string; qualification: string;
  experience: number; fee: number; bio: string; rating: number;
  status: "ACTIVE" | "INACTIVE";
  departmentId: Department | string;
}

interface Department { _id: string; name: string; description: string; status: string; }

interface Appointment {
  _id: string;
  patientId: User | string;
  doctorId: Doctor | string;
  departmentId: Department | string;
  appointmentDate: string;   // YYYY-MM-DD
  appointmentTime: string;   // HH:MM
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  notes?: string;
}

interface AuthResponse { accessToken: string; refreshToken: string; user: User; }
interface AppointmentStats { total: number; upcoming: number; completed: number; cancelled: number; today: number; }
```

---

## UI Components

### `Button` (`components/ui/Button.tsx`)
```tsx
<Button
  title="Sign In"
  onPress={handleLogin}
  variant="primary"    // "primary" | "outline" | "ghost"
  isLoading={loading}
  disabled={false}
/>
```

### `Input` (`components/ui/Input.tsx`)
```tsx
<Input
  label="Email"
  value={email}
  onChangeText={setEmail}
  placeholder="you@example.com"
  icon="mail-outline"      // Ionicon name
  keyboardType="email-address"
  error={errors.email}
/>
```

### `DoctorCard` (`components/DoctorCard.tsx`)
Displays: doctor photo (or initials avatar), name, qualification, department badge, rating stars, consultation fee, and an arrow to navigate to the detail screen.

### `AppointmentCard` (`components/AppointmentCard.tsx`)
Displays: doctor name + department, appointment date/time, status badge (color-coded), and a cancel button for patient-cancellable appointments.

### `StatCard` (`components/StatCard.tsx`)
Dashboard metric card with icon, label, and value. Used on both patient and admin home screens.

### `StatusBadge` (`components/StatusBadge.tsx`)
Color-coded pill: PENDING (orange), CONFIRMED (blue), COMPLETED (green), CANCELLED (red).

### `SkeletonLoader` (`components/ui/SkeletonLoader.tsx`)
Animated shimmer placeholder for loading states.

---

## Color Palette

**File:** `constants/colors.ts`

```typescript
{
  primary:    "#2563EB",   // Brand blue
  secondary:  "#0EA5E9",   // Sky blue
  success:    "#22C55E",   // Green
  danger:     "#EF4444",   // Red
  warning:    "#F59E0B",   // Amber
  info:       "#6366F1",   // Indigo
  background: "#F8FAFC",   // Light grey
  surface:    "#FFFFFF",   // Card white
  text:       "#0F172A",   // Near-black
  textSecondary: "#64748B",// Muted
  border:     "#E2E8F0",   // Light border
}
```

---

## Environment Variables (Mobile)

Create `artifacts/mobile/.env.local` for local development:

```env
# For Expo Go on your phone (pointing to local API server)
EXPO_PUBLIC_API_URL=http://192.168.1.100:5000

# Auto-set by Replit workflow for web preview — do not set manually on Replit
# EXPO_PUBLIC_DOMAIN=<your-replit-dev-domain>
```

> When running on Expo Go on a physical device, use your machine's LAN IP (not `localhost`) so the phone can reach your API server.

---

## Running Locally

```bash
# Install dependencies
pnpm install

# Start the Expo dev server
pnpm --filter @workspace/mobile run dev

# For Expo Go on your phone: scan the QR code
# For web preview: open http://localhost:8081
```

---

## Building for Production

### Android APK (via EAS Build)
```bash
npm install -g eas-cli
cd artifacts/mobile
eas login
eas build:configure
eas build --platform android --profile preview
```

### iOS (via EAS Build)
```bash
eas build --platform ios --profile preview
```

See the main README for full EAS setup instructions.
