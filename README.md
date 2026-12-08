# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301 (Set B, CHARUSAT)

## 1. Project Overview & Tech Stack
MediSlot is a full-stack MERN clinic appointment booking application where patients can register, browse available doctors, book fixed time slots (in-person or video with a 20% fee discount), filter appointments, and cancel bookings. Doctors can log in to manage doctor availability and advance appointment consultation statuses.

- **Frontend:** React 18, Vite, React Router v6, Axios, Plain CSS
- **Backend:** Node.js, Express.js (CommonJS), JWT (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `events` (`EventEmitter`), `dotenv`, `cors`
- **Database:** Local MongoDB with Mongoose ODM, inspected via MongoDB Compass

---

## 2. Database Setup (MongoDB Community + MongoDB Compass)
1. Install **MongoDB Community Server** and **MongoDB Compass** locally.
2. Start the MongoDB service (`mongod`) on default port `27017`.
3. Open **MongoDB Compass** and connect using:
   ```
   mongodb://127.0.0.1:27017
   ```
4. The application connects to database **`medislot`** (`mongodb://127.0.0.1:27017/medislot`) and creates collections `users`, `doctors`, and `appointments`.

---

## 3. Run Steps

### Backend
```bash
cd backend
npm install
cp .env.example .env    # On Windows PowerShell: copy .env.example .env
npm run seed
npm start
```
> Backend runs at `http://localhost:5000`. Seed prints demo login credentials for both patient and doctor accounts.

### Frontend
```bash
cd frontend
npm install
cp .env.example .env    # On Windows PowerShell: copy .env.example .env
npm run dev
```
> Frontend runs at `http://localhost:5173`.

---

## 4. API Endpoints (`/api/v1`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a new patient (role forced to `patient`, password hashed with bcrypt 10 rounds) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1-hour JWT + user profile (without password) |
| `GET` | `/api/v1/doctors` | Public | List all doctors with fees; cached 60s via `node-cache` (`X-Cache: HIT/MISS`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor (`authGuard` + `authorize('doctor')`) | Toggle doctor `isAvailable` and invalidate `doctors` cache key |
| `POST` | `/api/v1/appointments` | Patient (`authGuard` + `authorize('patient')` + `validateAppointment`) | Book an appointment slot, compute fee on server, emit `appointment-booked` event |
| `GET` | `/api/v1/appointments/my` | Patient (`authGuard` + `authorize('patient')`) | Fetch logged-in patient's appointments sorted newest first with doctor details |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner (`authGuard`) | Cancel a `booked` appointment (owner-only check, 403 otherwise) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor (`authGuard` + `authorize('doctor')`) | Advance status forward by 1 step (`booked -> checked-in -> in-consultation -> completed`) |

---

## 5. Richardson Maturity Model
**Level 2 (HTTP Verbs & Status Codes)**

MediSlot uses resource-based URIs (`/api/v1/doctors`, `/api/v1/appointments/:id/cancel`), proper HTTP methods (`GET`, `POST`, `PATCH`), and accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not include hypermedia HATEOAS `_links` in responses, so it is Level 2 rather than Level 3.

---

## 6. Lazy Loading & Bundle Size Measurement

### Steps to Verify
1. **Before lazy loading:** In `frontend/src/App.jsx`, temporarily replace `React.lazy(() => import('./pages/DoctorPanel'))` with a normal static import (`import DoctorPanel from './pages/DoctorPanel';`) and run `npm run build` inside `frontend/`. Record the main JS bundle size below.
2. **After lazy loading:** Restore `const DoctorPanel = React.lazy(() => import('./pages/DoctorPanel'));` with `<Suspense fallback={<p>Loading Doctor Panel...</p>}>` and run `npm run build` again. Verify the Vite build output emits a separate `DoctorPanel-*.js` chunk.
3. **Slow 3G check:** Run `npm run dev` (or `npm run preview`), open Chrome DevTools -> **Network** -> set throttling to **Slow 3G**, log in as a doctor, and navigate to `/doctor`. Confirm the `DoctorPanel` chunk is fetched only when `/doctor` opens and `"Loading Doctor Panel..."` appears briefly while loading.

| Build Mode | Main Bundle Size (kB) | Separate `DoctorPanel` Chunk Size (kB) |
|---|---|---|
| Before Lazy Loading (Normal Import) | `___ kB` | `N/A` |
| After Lazy Loading (`React.lazy`) | `___ kB` | `___ kB` |

---

## 7. Cache Timing Comparison (Postman)
Run `GET http://localhost:5000/api/v1/doctors` in Postman. After a `PATCH /api/v1/doctors/:id` (or cache TTL expiry), the first `GET` returns `X-Cache: MISS`, and subsequent `GET` requests return `X-Cache: HIT`.

| Trial | `X-Cache: MISS` Time (ms) | `X-Cache: HIT` Time (ms) |
|---|---|---|
| 1 | `___ ms` | `___ ms` |
| 2 | `___ ms` | `___ ms` |
| 3 | `___ ms` | `___ ms` |
| **Average** | **`___ ms`** | **`___ ms`** |

**Interpretation:** ________________________________________________________________________

---

## 8. Scaling Analysis (3 Load-Balanced Instances)
In a stateless horizontal architecture with 3 load-balanced Express instances behind a reverse proxy, an in-memory `node-cache` becomes per-instance and goes stale when `PATCH /doctors/:id` invalidates the cache on only one server, so caching must move to a shared **Redis** store. Similarly, an in-process `EventEmitter` fires reminders only inside the handling instance and loses pending 2-second jobs if that process crashes, requiring a durable external message queue like **RabbitMQ** or **BullMQ**. Finally, the check-then-insert slot-clash query is vulnerable to race conditions across concurrent instances, so uniqueness must be enforced atomically in MongoDB using a unique partial index on `{ doctorId, date, timeSlot }` where `status !== 'cancelled'` (or a multi-document transaction).

---

## 9. PDF Report Screenshot Checklist
- [ ] `MyAppointmentsPage` showing appointment cards, colored status badges, `VIDEO` tag, and working client-side filters
- [ ] Postman `POST /api/v1/appointments` returning `201 Created` with server-computed fee and `appointmentNo`
- [ ] Postman `POST /api/v1/appointments` for the same doctor + date + slot returning `409 Conflict`
- [ ] Frontend `npm run build` output showing the separate `DoctorPanel` chunk + Chrome DevTools Network tab on **Slow 3G** loading it only when `/doctor` opens
- [ ] Postman response headers for `GET /api/v1/doctors` showing `X-Cache: MISS` and `X-Cache: HIT`
- [ ] Backend terminal console logs showing `POST /api/v1/appointments 201` logged **before** `[REMINDER] done`
- [ ] Saved `Appointment` document viewed inside **MongoDB Compass** (`medislot.appointments`)
- [ ] Mapped database error response in Postman (e.g., `400 Bad Request` for an invalid MongoDB ObjectId)
