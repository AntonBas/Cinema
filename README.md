# Cinema Management System

Full-stack cinema booking platform: seat reservation, LiqPay payments, refunds, and a bonus loyalty program, built to survive real backend failure modes — race conditions, unreliable payment callbacks, crashes mid-transaction. **Java 21 / Spring Boot 4 / PostgreSQL / Redis / React 19 + TypeScript.** Two-stage seat locking, idempotent payment callbacks, self-healing schedulers, full refund state machine, RBAC across 4 roles, 1,100+ backend tests (~91% line coverage) including dedicated concurrency suites, Vitest frontend tests and a k6 load test.

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.1.1-green)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue)
![React](https://img.shields.io/badge/React-19-61DAFB)
![CI](https://github.com/AntonBas/Cinema/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/License-MIT-yellow.svg)

**[Live demo](https://bas-cinema.vercel.app)** — hosted on free tiers, so the first request may take up to a minute while the backend wakes up. Sign in with Google to try a booking. Admin / Content Manager / Cashier access is available on request; the admin panel is also shown in the demo videos.

**[Full Documentation](docs/DOCS.md)** — complete feature descriptions, technical details, and project structure.

---

## Watch the demo

[![Cinema System Demo](https://img.youtube.com/vi/yTqxdIm_VAo/maxresdefault.jpg)](https://www.youtube.com/watch?v=yTqxdIm_VAo)

![Booking Demo](docs/images/bookingprocess.gif)

---

## Features

### User

- Registration with email verification, JWT auth, Google OAuth2, password recovery
- Browse Now Showing / Coming Soon / Last Chance movies, custom availability calendar, session search
- **Booking:** seat selection with live availability, ticket-type pricing, bonus-point redemption, LiqPay payment, QR-coded tickets, tickets email
- **Refunds:** time-based refund preview (100% / 85% / 50%) before confirming, automatic bonus rollback and seat release
- Profile management, ticket history (Active / Used / Refunded / Expired), bonus balance & transaction history

### Admin / Content Manager / Cashier

- Full CRUD for movies, genres, cast, halls (auto-generated seat layouts, interactive editor), schedule (conflict validation), promotions, ticket types
- User management: role changes, birth-date verification, block/unblock, per-user activity history
- Bookings and refunds lookup (payment details, LiqPay order IDs, refunds stuck in processing)
- Configurable bonus rules (welcome, birthday, booking spend, payment accrual); promotions award claimable bonus points
- **Audit log** of every admin change, with a per-entity history view
- **Cashier:** scanning a ticket's QR code opens its lookup/validation page at the door

Full feature breakdown for every role: [docs/DOCS.md#features](docs/DOCS.md#features)

---

## Tech Stack

**Backend** — Java 21, Spring Boot 4.1.1, Spring Security, Spring Data JPA, Hibernate 7, PostgreSQL 15, Flyway, Redis 7 (Spring Cache, rate-limit buckets), JWT + Google OAuth2, MapStruct, OpenAPI (Swagger UI), Bucket4j (Redis-backed rate limiting), ZXing (QR codes), Brevo (transactional email)

**Testing** — JUnit 5, Mockito, AssertJ, Testcontainers, JaCoCo, k6, Vitest, React Testing Library

**Frontend** — React 19 + TypeScript, Vite, React Router, Axios, CSS Modules, ESLint + Prettier

**DevOps** — Docker / Docker Compose, GitHub Actions CI, Render + Vercel + Neon + Upstash + Cloudinary deployment

---

## Architecture

**Package by Feature + Layer:** each business domain (`booking/`, `payment/`, `refund/`, `bonus/`, `movie/`, `cinema/`, `user/`, `ticket/`, `promotion/`, `audit/`) is a self-contained package with its own entity, repository, service, mapper, controllers and `dto/` (secondary subjects get their own sub-package, e.g. `movie/{genre,person}`, `cinema/hall`, `user/{auth,admin}`; each keeps its entity, repository, service, mapper, controllers and `dto/` together), instead of one global layer shared by the whole app. `notification/`, `integration/`, and `common/` are shared infrastructure packages (mail sending, file/QR handling, stateless utilities) — they never own a business decision, only get called by the domain that does. `config/` and `exception/` stay global across every domain.

```mermaid
flowchart TD
    A[React Frontend] --> B[Spring Boot API]

    B --> BK["booking/"]
    B --> PM["payment/"]
    B --> RF["refund/"]
    B --> BN["bonus/"]
    B --> MV["movie/ · cinema/ · ticket/ · user/ · ..."]

    BK --> DB[(PostgreSQL)]
    PM --> DB
    RF --> DB
    BN --> DB
    MV --> DB

    PM --> P[LiqPay API]
    P --> CB[Callback Handler]
    CB --> PM
    RF --> P

    S["Schedulers (per domain)"] --> DB
```

`payment/` and `refund/` depend on each other one way only (`refund → payment → booking`, never back), which keeps each domain safe to reason about on its own.

### Key engineering decisions

- **Two-stage seat locking:** 5-min temporary hold on selection, created under a row lock (`SELECT ... FOR UPDATE`), then a 20-min reservation window before payment. `@Version` optimistic locking everywhere else, where conflicts are rare. No global locks — only individual seats, only temporarily.
- **Idempotent payment callbacks:** conditional updates (`UPDATE ... WHERE status IN ('PENDING', 'PROCESSING')`) make duplicate LiqPay callbacks safe to ignore; `PaymentScheduler` reconciles payments stuck mid-flow.
- **Refund state machine:** `PROCESSING → PROCESSED/REJECTED`, with the `PROCESSING` row committed *before* the gateway call so a crash never loses a refund record; `RefundScheduler` reconciles anything still stuck.
- **Database-level guarantee:** a partial unique index on `seat_reservations (session_id, seat_id) WHERE status IN ('PENDING', 'CONFIRMED')` is the last line of defense — even a bug in the application cannot create a double booking.
- **Deadlock avoidance:** when a booking contains several seats, they are locked in a fixed order (sorted by seat id), so two users booking overlapping seats can never wait on each other in a cycle.
- **Tickets email after commit:** the email with QR codes is sent only after the payment transaction commits (never for tickets that were rolled back), and a scheduler retries any booking whose email has not gone out yet.
- **Scheduler-based self-healing:** one scheduler per domain releases expired locks, cancels unpaid bookings, reconciles stuck refunds/payments, and recovers all of it from PostgreSQL state on restart — no in-memory state to lose.
- **Runs in 512 MB:** the backend is deployed on Render's free tier; the JVM is tuned to fit (`MaxRAMPercentage=40`, Serial GC, `TieredStopAtLevel=1`, smaller thread stacks, `MALLOC_ARENA_MAX=2`).

Full write-up of trade-offs and what was learned building this: [docs/DOCS.md](docs/DOCS.md#known-trade-offs)

---

## Security Highlights

- **Concurrency correctness:** pessimistic row-level locks prevent double booking under concurrent requests for the same seat; verified with concurrency tests where exactly one of the racing requests succeeds.
- **Idempotency everywhere it matters:** payment callbacks, refund success/failure application, and bonus-point refunds are all safe to retry or receive duplicates without double-processing.
- **Financial safety:** refund amount/percentage/bonus math has a single source of truth (`RefundCalculator`) shared by preview and execution, so they can never disagree; refund execution runs in its own transaction, committed before the external gateway call, so a mid-request crash can't leave a charge with no record.
- **RBAC** across 4 roles (Admin, Content Manager, Cashier, User) enforced at both API and UI level, plus per-endpoint rate limiting against brute-force/abuse.

---

## Testing

- **1,200 backend tests** across **164 test classes**, run against real PostgreSQL via **Testcontainers** (no mocked DB in integration tests)
- **~91% line / 76% branch coverage** (JaCoCo) — report generated by `./mvnw verify` at `backend/target/site/jacoco/index.html` and uploaded as a CI artifact
- Dedicated **concurrency test suites** per domain: `SeatReservationConcurrencyTest`, `BookingConcurrencyTest`, `BookingDoubleConfirmConcurrencyTest`, `PaymentCallbackConcurrencyTest`, `RefundCreationConcurrencyTest`, `BonusCardConcurrencyTest`, `BonusRefundPointsRetryConcurrencyTest`, `TicketValidationConcurrencyTest`
- Failure scenarios verified directly: concurrent holds on the same seat (exactly one wins), duplicate concurrent LiqPay success callbacks (payment reaches `SUCCESS` and tickets are issued exactly once), expired reservations auto-released by the scheduler, refunds stuck in `PROCESSING` reconciled
- **k6 load test:** 2,000 concurrent hold requests from 200 users racing for 10 seats → exactly 10 winners, 1,990 clean `409`s, 0 server errors, **0 double bookings** verified in the database — see [load-test/](load-test/README.md)
- **Frontend:** 85 Vitest + React Testing Library tests for utilities, the booking flow (seat selection, booking timer, price and bonus display from backend values), payment states, the movie form and the error boundary
- Runs on every push/PR to `master`/`develop` via GitHub Actions (`.github/workflows/ci.yml`)

```bash
cd backend && ./mvnw test
cd frontend && npm run test
```

---

## Getting Started

```bash
git clone https://github.com/AntonBas/Cinema.git
cd Cinema
cp .env.example .env   # fill in JWT_SECRET, LiqPay sandbox keys, Brevo and Google OAuth credentials
docker compose up -d
```

| Service     | URL                                   |
| ----------- | -------------------------------------- |
| Frontend    | http://localhost:5173                 |
| Backend API | http://localhost:8080/api             |
| Swagger     | http://localhost:8080/swagger-ui.html |

Seeded test accounts (admin / content manager / cashier / user), local non-Docker setup, and database reset instructions: [docs/DOCS.md#getting-started](docs/DOCS.md#getting-started)

Cloud deployment (Render + Vercel + Neon + Upstash + Cloudinary, free tier): [docs/DOCS.md#cloud-deployment-free-tier](docs/DOCS.md#cloud-deployment-free-tier)

---

## License

[MIT](LICENSE)
