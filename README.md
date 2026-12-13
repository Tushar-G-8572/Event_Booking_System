# Event Ticket Booking System

A full-stack application for discovering upcoming events, booking tickets, and managing event inventory. It includes a React web interface and an authenticated REST API backed by MongoDB.

## What you can do

- Create an account, sign in, and sign out.
- Browse upcoming events, search and filter by name, venue, category, dates, and price.
- View six events initially and reveal the next six with **Load more events**.
- Book one or more tickets and see the total price before confirming.
- Review booking history and cancel eligible bookings.
- Use an administrator account to create, edit, and delete events or add seats.

### Typical user flow

1. Register or sign in.
2. Browse events or use the filters to find one.
3. Select **Book tickets**, choose a quantity, and confirm.
4. Open **My bookings** to review the booking or cancel it before the event starts.

### Typical administrator flow

1. Sign in with an administrator account.
2. On the Events page, create an event or use the event-card controls to edit it, add seats, or delete it.
3. New and updated events appear in the upcoming event list.

## Technology

| Area | Technologies |
|---|---|
| Backend | Node.js, Express 5, MongoDB, Mongoose, JWT, Zod |
| Frontend | React 19, Vite, Redux Toolkit, React Router, Tailwind CSS |
| Caching and rate limiting | Redis (optional at runtime) |
| Tests | Jest, Supertest, MongoDB Memory Server, React Testing Library |
| Code quality | ESLint |

## Architecture

The backend separates HTTP routes, middleware, controllers, business services, and Mongoose models. MongoDB is the source of truth; Redis is an optional cache and rate-limit store.

The frontend is organized by feature. Pages and components call feature hooks, hooks dispatch Redux Toolkit actions, and API modules make HTTP requests. The Vite development server proxies `/api` requests to the backend.

```text
Browser
  -> React pages and components
  -> feature hooks and Redux state
  -> API modules
  -> Express routes and middleware
  -> controllers and services
  -> MongoDB
       Redis is optional for caching and rate-limit storage
```

## Requirements

- Node.js 22 or newer and npm.
- MongoDB, running locally or available through a MongoDB connection URI.
- Redis is optional. The application continues without it.

## Run locally

### 1. Configure and start the backend

Start MongoDB first. In a PowerShell terminal:

```powershell
Set-Location backend
npm install
Copy-Item .env.example .env
```

Edit `.env` and set `MONGO_URI`, a strong `JWT_SECRET`, and administrator credentials. Set `PORT=4000` for local development: the current Vite proxy forwards API requests to port 4000, while the backend sample environment file defaults to port 5000.

Create the administrator account, then start the API:

```powershell
npm run seed:admin
npm run dev
```

Keep this terminal open. The API listens on `http://localhost:4000`; its health checks are `GET /health` and `GET /api/health`.

### 2. Start the frontend

In a second terminal:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open the local address printed by Vite (normally `http://localhost:5173`). Register a user account to browse events. Use the administrator credentials configured for the seed step to access event-management controls.

The frontend's HTTP client currently uses `/api` directly. `VITE_API_URL` is present in the sample frontend environment, but it does not currently override that client setting. In production, configure the web host or reverse proxy to route `/api` requests to the backend.

### macOS or Linux

Use `cd backend` / `cd frontend` and `cp .env.example .env` in place of the PowerShell directory and copy commands. The remaining npm commands are the same.

## Configuration

Backend settings belong in `backend/.env`. Do not commit credentials or production connection strings.

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Runtime environment; defaults to `development`. |
| `PORT` | Backend HTTP port; defaults to `5000`. Use `4000` for the current local Vite proxy configuration. |
| `MONGO_URI` | MongoDB connection URI; required. `MONGODB_URI` is also accepted as a fallback. |
| `JWT_SECRET` | Secret used to sign tokens; set a unique, strong value. |
| `JWT_EXPIRES_IN` | Token lifetime; defaults to `1d`. |
| `CLIENT_URL` | Allowed browser origin for CORS; use `http://localhost:5173` locally. |
| `REDIS_URL` | Optional Redis connection URI. |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Optional Redis connection settings when `REDIS_URL` is not used. The port defaults to `6379`. |
| `RATE_LIMIT_LOGIN` | Failed login attempts per IP per 15 minutes; defaults to `10`. |
| `RATE_LIMIT_REGISTER` | Registration requests per IP per hour; defaults to `10`. |
| `RATE_LIMIT_SEARCH` | Search requests per IP per minute; defaults to `30`. |
| `RATE_LIMIT_GENERAL` | API requests per IP per minute; defaults to `100`. |
| `TRUST_PROXY` | `off` by default. Set to a positive proxy-hop count only when deployed behind a trusted proxy. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Credentials and display name used by the administrator seed command. |

The frontend sample environment sets `VITE_API_URL=/api`; local development uses the Vite proxy described above.

## API

All business API endpoints are mounted under `/api`; the standalone `GET /health` check is outside that prefix. Event and booking operations require authentication unless noted. Administrator event-management endpoints require the `admin` role. Requests and responses use JSON except `GET /health`, which returns plain text.

| Method and path | Access | Input | Success |
|---|---|---|---|
| `POST /api/auth/register` | Public | `{ "name", "email", "password" }` | `201`; user details and token; sets an HTTP-only cookie. |
| `POST /api/auth/login` | Public | `{ "email", "password" }` | `200`; user details and token; sets an HTTP-only cookie. |
| `POST /api/auth/logout` | Public | None | `200`; clears the token cookie. |
| `GET /api/auth/me` | Authenticated | None | `200`; current user details. |
| `GET /api/events` | Authenticated | Query: `page`, `limit` | `200`; upcoming events and pagination metadata. |
| `GET /api/events/search` | Authenticated | Query: `name`, `venue`, `category`, `from`/`to` (also `dateFrom`/`dateTo`), `minPrice`, `maxPrice`, `page`, `limit` | `200`; matching upcoming events and pagination metadata. |
| `POST /api/events` | Admin | `{ "eventCode", "name", "venue", "category", "dateTime", "ticketPrice", "seatsAvailable" }` | `201`; created event. |
| `PUT /api/events/:id` | Admin | Partial event details: `eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice` | `200`; updated event. Seat counts are changed through the add-seats endpoint. |
| `DELETE /api/events/:id` | Admin | None | `200`; deleted event ID. |
| `POST /api/events/:id/add-seats` | Admin | `{ "seats": 1 }` | `200`; updated event. |
| `POST /api/events/:id/book` | Authenticated | `{ "tickets": 1 }` | `201`; booking details. |
| `GET /api/bookings/me` | Authenticated | None | `200`; the caller's bookings and count. |
| `POST /api/bookings/:id/cancel` | Booking owner | None | `200`; cancelled booking. |
| `GET /health` | Public | None | `200`; plain-text health response. |
| `GET /api/health` | Public | None | `200`; `{ "success": true }`. |

Event list and search API pagination defaults to page `1` and limit `10`; the API allows a maximum limit of `100`. Responses include `events` and `pagination` with `total`, `page`, `limit`, and `totalPages`. The web interface reveals the fetched results six at a time.

### Event and booking rules

- Event codes are stored uppercase and must be unique.
- Public registration always creates a regular user; administrator privileges are assigned through the seed command.
- Categories are `concert`, `conference`, `sports`, and `theatre`.
- Events must have a future date and time to be created or updated.
- Only upcoming events appear in list and search results, ordered by start time.
- Ticket quantities must be whole numbers of at least one. Seat reservations use an atomic update to prevent overselling.
- Booking totals use the ticket price at booking time.
- Only the booking owner can cancel, and only before the event starts. Successful cancellation returns the seats once.
- A booking keeps an event snapshot so booking history remains available if its event is deleted.

### Errors

Standard API errors use this shape:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request"
  }
}
```

Validation errors may also include an `errors` array. Common statuses include `400` for invalid input, `401` for missing or invalid authentication, `403` for insufficient permissions, `404` for missing resources, `409` for business-rule conflicts, and `429` for rate limits.

## Rate limiting and caching

The API applies the general limit to `/api` routes and additional limits to login, registration, and event search. Defaults are listed in the configuration table. Successful logins do not count toward the failed-login limit. When Redis is available, rate-limit counters use Redis; otherwise they use in-process memory. These per-IP limits are not a substitute for an edge firewall or CDN/WAF when defending a public production deployment.

Event list and search responses are cached for 60 seconds when Redis is configured. Event mutations invalidate the cached event data. Authenticated user details and missing-user lookups are also cached for up to 60 seconds; changes to a user's role or account may take that long to be reflected. Redis is optional; the application continues to use MongoDB when Redis is unavailable.

## Tests and checks

Run commands from the relevant package directory.

Backend:

```bash
npm test -- --runInBand
npm run test:coverage -- --runInBand
npm run lint
```

Frontend:

```bash
npm test -- --runInBand
npm test -- --coverage --runInBand
npm run lint
npm run build
```

Backend tests use MongoDB Memory Server and do not require a real database. Frontend tests run in Jest with jsdom and React Testing Library. Coverage commands print measured results; run them against the current checkout when recording assessment results.

