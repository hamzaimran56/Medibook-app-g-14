# MediBook — Backend API Documentation

## Overview

The MediBook API is a RESTful JSON service built with **Express 5**, **MongoDB** (via Mongoose 9), and **JWT** authentication. It powers the MediBook hospital appointment booking mobile app.

- **Base URL (local):** `http://localhost:5000/api`
- **Base URL (production):** `https://<your-domain>/api`
- **Authentication:** Bearer token in `Authorization` header

---

## Architecture

```
artifacts/api-server/src/
├── index.ts              # Entry point — connects MongoDB, seeds DB, starts server
├── app.ts                # Express app — middleware, CORS, rate limiting, routes
├── lib/
│   ├── logger.ts         # Pino logger singleton
│   └── mongodb.ts        # Mongoose connection helper
├── middleware/
│   └── auth.ts           # JWT authenticate + requireRole middlewares
├── models/
│   ├── User.ts           # Patient & Admin users
│   ├── Department.ts     # Hospital departments
│   ├── Doctor.ts         # Doctors (linked to departments)
│   ├── DoctorSchedule.ts # Weekly schedule per doctor
│   ├── Appointment.ts    # Bookings (patient ↔ doctor)
│   └── Notification.ts   # System-wide notifications
├── routes/
│   ├── index.ts          # Route aggregator
│   ├── auth.ts           # /auth/* — register, login, OTP, etc.
│   ├── users.ts          # /users/* — profile, admin user mgmt
│   ├── departments.ts    # /departments/*
│   ├── doctors.ts        # /doctors/*
│   ├── schedules.ts      # /schedules/*
│   ├── appointments.ts   # /appointments/*
│   └── notifications.ts  # /notifications/*
└── utils/
    ├── jwt.ts            # Access (15m) + Refresh (7d) token helpers
    ├── otp.ts            # In-memory OTP store (TTL 10 min)
    └── seed.ts           # Idempotent DB seeder (runs on startup)
```

---

## Environment Variables

| Variable       | Required | Description                                    | Example                                      |
|----------------|----------|------------------------------------------------|----------------------------------------------|
| `MONGODB_URI`  | ✅       | MongoDB Atlas (or local) connection string      | `mongodb+srv://user:pass@cluster.mongodb.net/medibook` |
| `JWT_SECRET`   | ✅       | Secret for signing access tokens               | `super-secret-key-change-in-production`      |
| `JWT_REFRESH_SECRET` | ✅ | Secret for signing refresh tokens             | `another-secret-key`                         |
| `PORT`         | optional | HTTP port (default: `5000`)                    | `5000`                                       |
| `NODE_ENV`     | optional | Environment flag                               | `development` / `production`                 |

---

## Authentication

### Token Strategy
- **Access Token** — JWT, valid **15 minutes**, sent in `Authorization: Bearer <token>` header
- **Refresh Token** — JWT, valid **7 days**, stored in MongoDB; exchange for a new pair at `/auth/refresh`

### Middleware
| Middleware        | Purpose                                         |
|-------------------|-------------------------------------------------|
| `authenticate`    | Verifies access token; populates `req.user`     |
| `requireRole(r)`  | Restricts route to `ADMIN` or `PATIENT`         |

---

## Endpoints

### Auth — `/api/auth`

#### `POST /api/auth/register`
Register a new patient account.

**Request Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+14155552671",
  "password": "Secret@123",
  "confirmPassword": "Secret@123"
}
```
**Response `201`:**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "user": {
    "_id": "...",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "+14155552671",
    "role": "PATIENT",
    "profileImage": null
  }
}
```
**Errors:** `400` validation | `409` email/phone taken

---

#### `POST /api/auth/login`
Authenticate and receive tokens.

**Request Body:**
```json
{ "email": "jane@example.com", "password": "Secret@123" }
```
**Response `200`:** Same shape as `/register`.  
**Errors:** `401` wrong credentials | `403` account disabled

---

#### `POST /api/auth/refresh`
Exchange a valid refresh token for a new token pair.

**Request Body:**
```json
{ "refreshToken": "eyJ..." }
```
**Response `200`:**
```json
{ "accessToken": "eyJ...", "refreshToken": "eyJ..." }
```
**Errors:** `400` missing | `401` invalid/revoked

---

#### `POST /api/auth/logout` 🔒
Invalidates the current refresh token stored in the DB.

**Response `200`:** `{ "message": "Logged out successfully" }`

---

#### `POST /api/auth/forgot-password`
Trigger OTP generation for password reset.

**Request Body:** `{ "email": "jane@example.com" }`  
**Response `200`:**
```json
{
  "message": "OTP sent to your email",
  "otp": "482910"
}
```
> **Note:** In development the OTP is returned in the response. In production, replace `utils/otp.ts` with an email provider (e.g. SendGrid, Nodemailer).

---

#### `POST /api/auth/verify-otp`
Verify the OTP before allowing a password reset.

**Request Body:** `{ "email": "jane@example.com", "otp": "482910" }`  
**Response `200`:** `{ "message": "OTP verified successfully" }`  
**Errors:** `400` invalid/expired OTP

---

#### `POST /api/auth/reset-password`
Set a new password after OTP verification.

**Request Body:**
```json
{
  "email": "jane@example.com",
  "password": "NewSecret@123",
  "confirmPassword": "NewSecret@123"
}
```
**Response `200`:** `{ "message": "Password reset successfully" }`

---

### Users — `/api/users` 🔒

#### `GET /api/users/me`
Returns the current user's profile.

**Response `200`:**
```json
{
  "_id": "...",
  "name": "John Patient",
  "email": "patient@medibook.com",
  "phone": "+10000000001",
  "role": "PATIENT",
  "profileImage": null,
  "isActive": true
}
```

---

#### `PUT /api/users/me`
Update the current user's name, phone, or profileImage (base64 string).

**Request Body (all optional):**
```json
{ "name": "John Doe", "phone": "+14155559999", "profileImage": "data:image/png;base64,..." }
```

---

#### `GET /api/users` 🔒 Admin only
List all patients with appointment counts.

**Response `200`:** Array of user objects with `appointmentCount`.

---

#### `GET /api/users/admin-stats` 🔒 Admin only
Quick stats for the admin dashboard.

**Response `200`:** `{ "totalPatients": 42 }`

---

#### `PATCH /api/users/:id/status` 🔒 Admin only
Enable or disable a user account.

**Request Body:** `{ "isActive": false }`

---

### Departments — `/api/departments`

#### `GET /api/departments`
Public list of active departments.

**Response `200`:** Array of `{ _id, name, description, status }`.

---

#### `GET /api/departments/all` 🔒 Admin only
All departments including inactive ones.

---

#### `POST /api/departments` 🔒 Admin only
Create a new department.

**Request Body:** `{ "name": "Oncology", "description": "Cancer treatment" }`

---

#### `PUT /api/departments/:id` 🔒 Admin only
Update a department (name, description, or status).

---

#### `DELETE /api/departments/:id` 🔒 Admin only
Soft-delete a department (`deletedAt` is set).

---

### Doctors — `/api/doctors`

#### `GET /api/doctors`
Public list of active doctors. Supports query params:
- `?department=<deptId>` — filter by department
- `?search=<text>` — search by name
- `?status=ACTIVE|INACTIVE`

**Response `200`:** Array of doctor objects with populated `departmentId.name`.

---

#### `GET /api/doctors/:id`
Single doctor detail.

---

#### `GET /api/doctors/:id/availability?date=YYYY-MM-DD`
Returns available time slots for a doctor on a given date.

**Response `200`:**
```json
{
  "date": "2026-07-01",
  "slots": ["09:00", "09:30", "10:00", "11:00"]
}
```
Already-booked slots (non-cancelled) are excluded automatically.

---

#### `POST /api/doctors` 🔒 Admin only
**Request Body:**
```json
{
  "departmentId": "...",
  "name": "Dr. Smith",
  "qualification": "MD, FRCS",
  "experience": 8,
  "fee": 120,
  "bio": "Specialist in ...",
  "status": "ACTIVE"
}
```

---

#### `PUT /api/doctors/:id` 🔒 Admin only
Update any doctor field.

---

#### `DELETE /api/doctors/:id` 🔒 Admin only
Soft-delete a doctor.

---

### Schedules — `/api/schedules`

#### `GET /api/schedules/:doctorId`
Get all weekly schedule entries for a doctor.

**Response `200`:** Array of `{ day, startTime, endTime, slotDuration }`.

---

#### `POST /api/schedules/:doctorId` 🔒 Admin only
Replace a doctor's full schedule. Sends an array of day entries.

**Request Body:**
```json
[
  { "day": "MONDAY", "startTime": "09:00", "endTime": "17:00", "slotDuration": 30 },
  { "day": "WEDNESDAY", "startTime": "10:00", "endTime": "15:00", "slotDuration": 30 }
]
```

---

### Appointments — `/api/appointments` 🔒

#### `GET /api/appointments`
- **Patient:** returns own appointments only
- **Admin:** returns all appointments

**Query params:** `?status=PENDING|CONFIRMED|COMPLETED|CANCELLED`, `?page=1`, `?limit=20`, `?doctorId`, `?departmentId`, `?date`

**Response `200`:**
```json
{
  "appointments": [ ... ],
  "total": 42,
  "page": 1,
  "limit": 20
}
```
All related fields (`patientId`, `doctorId`, `departmentId`) are populated.

---

#### `GET /api/appointments/stats`
Appointment statistics for the current user (patient or admin).

**Response `200`:**
```json
{
  "total": 10,
  "upcoming": 2,
  "completed": 7,
  "cancelled": 1,
  "today": 1
}
```

---

#### `POST /api/appointments` 🔒 Patient only
Book a new appointment.

**Request Body:**
```json
{
  "doctorId": "...",
  "departmentId": "...",
  "appointmentDate": "2026-07-01",
  "appointmentTime": "09:00",
  "notes": "Follow-up visit"
}
```
**Response `201`:** Populated appointment object.  
**Errors:** `400` missing fields | `409` slot already booked

---

#### `PATCH /api/appointments/:id/cancel`
Cancel an appointment. Patient can only cancel their own; admin can cancel any.

**Response `200`:** Updated appointment with `status: "CANCELLED"`.

---

#### `PATCH /api/appointments/:id/status` 🔒 Admin only
Set status to any value: `PENDING | CONFIRMED | COMPLETED | CANCELLED`.

**Request Body:** `{ "status": "CONFIRMED" }`

---

### Notifications — `/api/notifications` 🔒

#### `GET /api/notifications`
Returns notifications for the current user (targeted + broadcast).

---

#### `POST /api/notifications` 🔒 Admin only
Create a notification.

**Request Body:**
```json
{
  "title": "Scheduled Maintenance",
  "message": "System will be down Saturday 2–4 AM.",
  "recipientType": "ALL"
}
```
`recipientType`: `"ALL"` | `"PATIENT"` | `"ADMIN"` | `"SPECIFIC"` (use with `recipientId`).

---

## Data Models

### User
| Field          | Type     | Notes                              |
|----------------|----------|------------------------------------|
| name           | String   | required                           |
| email          | String   | unique, lowercase                  |
| phone          | String   | unique                             |
| password       | String   | bcrypt-hashed, min 8 chars         |
| role           | Enum     | `PATIENT` (default) \| `ADMIN`     |
| profileImage   | String   | optional, base64 or URL            |
| isActive       | Boolean  | default `true`                     |
| refreshToken   | String   | set on login, cleared on logout    |
| deletedAt      | Date     | soft-delete timestamp              |

### Doctor
| Field         | Type     | Notes                         |
|---------------|----------|-------------------------------|
| departmentId  | ObjectId | ref: Department               |
| name          | String   | required                      |
| qualification | String   | e.g. `"MD, FACC"`             |
| experience    | Number   | years                         |
| fee           | Number   | consultation fee (USD)        |
| bio           | String   | short description             |
| image         | String   | optional photo URL            |
| rating        | Number   | 0–5, default `4.5`            |
| status        | Enum     | `ACTIVE` (default) \| `INACTIVE` |
| deletedAt     | Date     | soft-delete timestamp         |

### Appointment
| Field           | Type     | Notes                                                       |
|-----------------|----------|-------------------------------------------------------------|
| patientId       | ObjectId | ref: User                                                   |
| doctorId        | ObjectId | ref: Doctor                                                 |
| departmentId    | ObjectId | ref: Department                                             |
| appointmentDate | String   | `YYYY-MM-DD`                                                |
| appointmentTime | String   | `HH:MM` (24h)                                               |
| status          | Enum     | `PENDING` \| `CONFIRMED` \| `COMPLETED` \| `CANCELLED`     |
| notes           | String   | optional patient notes                                      |
| deletedAt       | Date     | soft-delete timestamp                                       |

---

## Security

| Layer           | Implementation                                      |
|-----------------|-----------------------------------------------------|
| Helmet          | Sets secure HTTP headers                            |
| CORS            | Allows all origins (restrict in production)         |
| Rate limiting   | 200 req / 15 min on `/api/auth/*` (express-rate-limit) |
| Password hashing| bcryptjs, cost factor 12                            |
| JWT             | HS256, access 15m + refresh 7d                     |
| Soft deletes    | `deletedAt` timestamp — records are never hard-deleted |

---

## Error Response Format

All errors return JSON:
```json
{ "message": "Human-readable error description" }
```
HTTP status codes follow REST conventions (400 validation, 401 auth, 403 forbidden, 404 not found, 409 conflict, 500 server error).

---

## Deploying to Vercel

1. Install Vercel CLI: `npm i -g vercel`
2. Create `artifacts/api-server/vercel.json`:
```json
{
  "version": 2,
  "builds": [{ "src": "dist/index.mjs", "use": "@vercel/node" }],
  "routes": [{ "src": "/(.*)", "dest": "dist/index.mjs" }]
}
```
3. Build first: `pnpm --filter @workspace/api-server run build`
4. Set environment variables in Vercel dashboard: `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`
5. Deploy: `cd artifacts/api-server && vercel --prod`

> **Alternative:** Deploy to [Railway](https://railway.app) — connect your GitHub repo, set env vars, and it auto-deploys. Works out of the box with the existing build/start scripts.
