# Event Ticket Booking System

A full-stack application to discover upcoming events, book tickets and manage event inventory. Built for the Incubyte TDD kata with a Node.js and Express REST API, MongoDB, optional Redis, and a React single-page application.

## Live demo

| Service | URL |
|---|---|
| DEMO URL (Render) | https://event-booking-system-2v50.onrender.com |
| API health check | https://event-booking-system-2v50.onrender.com/api/health |

If the API has been idle, the first request may be slow.

### Demo accounts

| Role | Email | Password | What you can test |
|---|---|---|---|
| Admin | `admin@example.com` | `ChangeMe123!` | Add, edit and delete events, add seats |
| User | `test@test.com` | `Test@123` | Search, book tickets, view and cancel bookings |

These accounts exist only for reviewing this demo.

## Contents
- [Features](#features)
- [Business rules](#business-rules)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Run locally](#run-locally)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Rate limiting and caching](#rate-limiting-and-caching)
- [Testing and test report](#testing-and-test-report)
- [My AI Usage](#my-ai-usage)

## Features

**All signed-in users**

- Register, log in and log out. The session is restored when the page reloads.
- Browse upcoming events, six at a time, with **Load more events**.
- Search and filter by name, venue, category, date range and price range.
- Book one or more tickets and see the total price before confirming.
- View booking history and cancel eligible bookings.

**Administrators**

- Create, edit and delete events.
- Add seats to an event.

Admin controls appear on the events page only for the `admin` role, and the API enforces the same permission.

## Business rules

| Rule | How it works |
|---|---|
| Unique event code | Codes are stored in uppercase. A duplicate on create or update is rejected. |
| Ticket count | Must be a whole number, at least 1 and no more than the seats available. |
| No overselling | Seats are reserved with an atomic database update. |
| No past events | Events that have already started cannot be booked, and the Book button is disabled. |
| Booking record | Stores the user, event, tickets, total price, booking time and status. |
| Price at booking | The total uses the ticket price at the time of booking. |
| Cancellation | Only the owner can cancel, only before the event starts, and only once. The seats are returned. |
| Deleted events | A booking keeps an event snapshot, so booking history stays readable. |
| Roles | Public registration always creates a regular user. Admins are created by a seed command. |

## Tech stack

| Area | Technologies |
|---|---|
| Backend | Node.js, Express 5, MongoDB, Mongoose, JWT, Zod |
| Frontend | React 19, Vite, Redux Toolkit, React Router, Axios, Tailwind CSS v4 |
| Caching and rate limiting | Redis (optional at runtime) |
| Testing | Jest, Supertest, MongoDB Memory Server, React Testing Library |
| Code quality | ESLint |

## Architecture

```text
React pages and components
  -> feature hooks
  -> Redux Toolkit slices and thunks
  -> API modules (Axios)
  -> Express routes and middleware
  -> controllers and services
  -> Mongoose models -> MongoDB
                        Redis (optional cache and rate-limit store)
```

### Backend layers

| Layer | Responsibility |
|---|---|
| Routes | Map URLs to handlers |
| Middleware | Authentication, roles and other request checks |
| Controllers | Handle the request and response |
| Services | Business logic |
| Models | Mongoose schemas |

MongoDB is the source of truth. Redis only speeds up reads and stores rate-limit counters.

### Frontend structure

The frontend is component based and organised by feature. Each feature keeps its own API calls, components, hooks, pages and Redux slice.

```text
frontend/src/
├── main.jsx        Entry point
├── app/            Providers, routes, layout, store, interceptors, global styles
├── features/
│   ├── auth/       api, components, hooks, pages, auth.slice.js
│   ├── event/      api, components, hooks, pages, event.slice.js, categories.js
│   └── booking/    api, components, hooks, pages, booking.slice.js
├── shared/         HTTP client, reusable UI components, format and error helpers
└── test/           Test-only mocks
```

| Path | Page | Access |
|---|---|---|
| `/login` | Login | Guests |
| `/register` | Registration | Guests |
| `/` | Events, search, booking and admin controls | Signed-in users |
| `/my-bookings` | Booking history and cancellation | Signed-in users |

Unknown paths redirect to `/`. A `401` response (other than from login) clears the session. A temporary failure while restoring the session shows a retry screen and keeps the token.

## Run locally

### Requirements

- Node.js 22 or newer, with npm
- MongoDB, local or hosted
- Redis (optional; the app works without it)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

Set these values in `backend/.env`:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/event-booking
JWT_SECRET=replace-with-a-long-random-string
CLIENT_URL=http://localhost:5173
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe123!
```

Create the admin account and start the API:

```bash
npm run seed:admin
npm run dev
```

The API runs on `http://localhost:5000`.

### 2. Frontend

In a second terminal, from the repository root:

```bash
cd frontend
npm install
cp .env.example .env.local  # PowerShell: Copy-Item .env.example .env.local
```

Point the frontend at your local API in `frontend/.env.local`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev
```

Open the address Vite prints, normally `http://localhost:5173`.

### 3. Try it

- Log in as the admin to create a few events.
- Register a regular user (for example `test@test.com` / `Test@123`) to search, book and cancel.

## Configuration

Backend settings live in `backend/.env`. Never commit real credentials or production connection strings.

| Variable | Purpose | Default |
|---|---|---|
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | API port | `5000` |
| `MONGO_URI` | MongoDB connection URI (`MONGODB_URI` also works) | required |
| `JWT_SECRET` | Secret used to sign tokens | required |
| `JWT_EXPIRES_IN` | Token lifetime | `1d` |
| `CLIENT_URL` | Allowed browser origin for CORS | none |
| `REDIS_URL` | Redis connection URI | optional |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Used when `REDIS_URL` is not set | port `6379` |
| `RATE_LIMIT_LOGIN` | Failed logins per IP per 15 minutes | `10` |
| `RATE_LIMIT_REGISTER` | Registrations per IP per hour | `10` |
| `RATE_LIMIT_SEARCH` | Searches per IP per minute | `30` |
| `RATE_LIMIT_GENERAL` | API requests per IP per minute | `100` |
| `TRUST_PROXY` | Number of trusted proxy hops in deployment | `off` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used by `npm run seed:admin` | required for seeding |

The frontend has one setting, `VITE_API_URL`, which defaults to `/api`.

## API reference

Requests and responses use JSON. Event and booking endpoints need authentication (`Authorization: Bearer <token>` or the HTTP-only cookie).

### Auth

| Method and path | Access | Body | Success |
|---|---|---|---|
| `POST /api/auth/register` | Public | `name`, `email`, `password` | `201` user and token |
| `POST /api/auth/login` | Public | `email`, `password` | `200` user and token |
| `GET /api/auth/me` | Signed in | none | `200` current user |
| `POST /api/auth/logout` | Public | none | `200` cookie cleared |

### Events

| Method and path | Access | Input | Success |
|---|---|---|---|
| `GET /api/events` | Signed in | Query: `page`, `limit` | `200` upcoming events |
| `GET /api/events/search` | Signed in | Query: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`, `page`, `limit` | `200` matching events |
| `POST /api/events` | Admin | `eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`, `seatsAvailable` | `201` created event |
| `PUT /api/events/:id` | Admin | Any event detail except seats | `200` updated event |
| `DELETE /api/events/:id` | Admin | none | `200` deleted ID |
| `POST /api/events/:id/add-seats` | Admin | `{ "seats": 50 }` | `200` updated event |

Categories are `concert`, `conference`, `sports` and `theatre`. Search also accepts `dateFrom` and `dateTo`. Lists are sorted by start time and paginated (page `1`, limit `10`, maximum `100`), with `total`, `page`, `limit` and `totalPages` returned.

### Bookings

| Method and path | Access | Body | Success |
|---|---|---|---|
| `POST /api/events/:id/book` | Signed in | `{ "tickets": 2 }` | `201` booking |
| `GET /api/bookings/me` | Signed in | none | `200` your bookings |
| `POST /api/bookings/:id/cancel` | Booking owner | none | `200` cancelled booking |

### Health

`GET /health` returns plain text. `GET /api/health` returns `{ "success": true }`.

### Errors

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request"
  }
}
```

Validation errors may include an `errors` array.

| Status | Meaning |
|---|---|
| `400` | Invalid input |
| `401` | Missing or invalid authentication |
| `403` | Not enough permission |
| `404` | Resource not found |
| `409` | Business rule conflict |
| `429` | Rate limit reached |

## Rate limiting and caching

- A general limit applies to `/api` routes, with extra limits on login, registration and search. Successful logins do not count towards the login limit.
- Rate-limit counters are kept in Redis when available, otherwise in memory.
- Event list and search responses are cached for 60 seconds when Redis is configured. Event changes clear the cache.
- User details and missing-user lookups are cached for up to 60 seconds, so a role or account change can take that long to apply.
- If Redis is unavailable, the app keeps working from MongoDB.

Per-IP limits do not stop a distributed attack. A public production system would also need a CDN or web application firewall.

## Testing and test report

Backend tests use an in-memory MongoDB server, so no database is needed. Frontend tests run in jsdom.

```bash
# in backend/
npm run test:coverage -- --runInBand
npm run lint

# in frontend/
npm test -- --coverage --runInBand
npm run lint
npm run build
```

### Test report

**TODO:** run the coverage commands and record the real results.

| Project | Suites | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
| Backend | TODO | TODO | TODO | TODO | TODO | TODO |
| Frontend | TODO | TODO | TODO | TODO | TODO | TODO |

Measured on: **TODO**

## My AI Usage

### Tools used

| Tool | Used for |
|---|---|
| Claude (Anthropic) | Planning, writing detailed build prompts, Jest tests and code review |
| **TODO:** coding assistant name | **TODO:** what it generated or changed |
| Google Stitch | **TODO:** confirm it was used for UI designs, or remove this row |

### How I used them

- **Planning:** I split the brief into module-by-module tasks and kept project context files so the AI stayed within the agreed scope.
- **Backend:** I wrote the authentication controllers for register, login and current user, then asked AI for Jest tests and a review.
- **Frontend:** I set the rules for architecture, stack and visual design, and used AI to turn them into a detailed build prompt.
- **Hardening:** I planned business-rule tests, rate limiting and caching with AI to protect the database from request flooding.

### Development process

The first version was written before the Git repository was created, and much of it before its tests. The early commits therefore do not show a Red-Green-Refactor history. **TODO:** name the later features or fixes that were built test-first.

### Reflection

**TODO:** write 3 or 4 sentences in your own words: where AI saved time, what you had to correct, and what you would do differently.

The AI chat histories are in the [`prompts/`](prompts/) folder.
