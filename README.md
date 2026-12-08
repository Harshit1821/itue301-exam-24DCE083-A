# MediSlot Clinic Appointment Booking System (ITUE301 — Set B)

A full-stack clinic appointment booking and tracking platform built with **React (Vite)**, **Express.js**, **MongoDB (Mongoose)**, **JWT**, **bcrypt**, **node-cache**, and **Node.js EventEmitter**.

---

## Project Structure

```text
├── backend/
│   ├── config/cache.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
└── README.md
```

---

## MongoDB Setup Steps

1. Install and start MongoDB Community Server locally (default port `27017`) or create a MongoDB Atlas cluster.
2. Copy `.env.example` values into `backend/.env`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_super_secret_jwt_key_change_this
   ```
3. Copy `VITE_API_URL=http://localhost:5000` into `frontend/.env`.
4. Seed initial doctors (including one unavailable doctor) and demo accounts:
   ```bash
   cd backend
   npm run seed
   ```
   - Demo Patient: `patient@medislot.com` / `Patient@123`
   - Demo Doctor: `doctor@medislot.com` / `Doctor@123`

---

## Run Instructions

### Backend
```bash
cd backend
npm install
npm start        # or: node server.js
```
The API server runs at `http://localhost:5000` under base path `/api/v1`.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server runs at `http://localhost:5173`. To verify production chunks:
```bash
npm run build
```

---

## Task 2: Lazy Loading Bundle Size Measurement

Measured with `npm run build` (`vite build`) before and after lazy-loading `DoctorPanel` with `React.lazy` + `Suspense`:

| Build Configuration | Main JS Bundle Size | DoctorPanel Chunk |
| --- | --- | --- |
| Before lazy loading (eager import) | `182.04 kB` (`58.49 kB` gzip) | None (bundled into `index-*.js`) |
| After lazy loading (`React.lazy + Suspense`) | `180.37 kB` (`58.47 kB` gzip) | `3.09 kB` (`1.27 kB` gzip) — `DoctorPanel-*.js` |

---

## Task 3: Richardson Maturity Model Level

This API reaches **Richardson Maturity Model Level 2**. It organizes endpoints around distinct resource nouns (`/api/v1/doctors`, `/api/v1/appointments`), uses standard HTTP methods (`GET`, `POST`, `PATCH`) according to their semantics, and returns accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

---

## Task 5(b): `GET /api/v1/doctors` Cache Response-Time Evidence

Measured across 3 cache-invalidation cycles (`MISS` from MongoDB vs `HIT` from `node-cache`):

| Request # | Cache MISS (ms) | Cache HIT (ms) |
| --- | --- | --- |
| 1 | `15.23 ms` (server: `11.27 ms`) | `3.79 ms` (server: `1.44 ms`) |
| 2 | `8.69 ms` (server: `4.76 ms`) | `3.46 ms` (server: `0.91 ms`) |
| 3 | `4.69 ms` (server: `3.08 ms`) | `2.42 ms` (server: `0.77 ms`) |
| **Average** | **`9.54 ms` (server: `6.37 ms`)** | **`3.23 ms` (server: `1.04 ms`)** |

Cache `HIT` responses are roughly 3x faster end-to-end (and over 6x faster inside Express) because `node-cache` serves the pre-queried doctor list directly from process memory instead of executing a MongoDB query and document serialization on every request.

---

## Task 5(d): Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running 3 instances behind a load balancer breaks all three in-memory mechanisms: each instance maintains an isolated `node-cache` (causing stale reads after `PATCH /doctors/:id` invalidates only one instance), an in-process `EventEmitter` fires reminders only inside the instance handling the request (losing events if that instance restarts and preventing dedicated worker scaling), and the application-level `findOne` slot-clash check has a race condition when two patients simultaneously book the same slot on different instances. To make the API truly **stateless**, replace `node-cache` with a shared **Redis** cache, replace the local `EventEmitter` with a durable message queue/broker (e.g., **Redis Streams / BullMQ / RabbitMQ**) consumed by separate worker processes, and enforce atomic slot uniqueness in MongoDB using a **unique partial index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }` (or MongoDB transactions). Stateless application instances keep no local session, cache, or queue state so any instance can serve any request identically and scale horizontally.
