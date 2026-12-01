# Cinema Management System

A cinema ticket booking website. Visitors pick seats, pay online and get tickets with QR codes. Staff manage movies and schedules and check tickets at the entrance.

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.2.0-green)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue)
![React](https://img.shields.io/badge/React-19-61DAFB)
![CI](https://github.com/AntonBas/Cinema/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/License-MIT-yellow.svg)

**[Live demo](https://bas-cinema.vercel.app)**: sign in with Google or register with email to try a booking. It runs on free hosting, so the first request may take up to a minute. Access to staff roles is available on request.

## Watch the demo

[![Cinema System Demo](https://img.youtube.com/vi/yTqxdIm_VAo/maxresdefault.jpg)](https://www.youtube.com/watch?v=yTqxdIm_VAo)

![Booking demo](docs/images/bookingprocess.gif)

## Features

**For visitors**

- **Movies and schedule:** current and upcoming movies, a calendar and search by title.
- **Booking:** a seat map, different ticket types, bonus point discounts and card payment with LiqPay.
- **Tickets:** QR codes in the account and by email.
- **Refunds:** the amount is shown before you confirm, and it depends on the time left before the session.
- **Account:** email or Google sign-in, ticket history and bonus points.

**For staff**

- **Content:** movies, cast, halls with a visual seat editor, schedule and promotions.
- **Entrance:** a cashier scans the ticket's QR code and validates it.
- **Administration:** users and roles, ticket types, bonus rules, bookings, refunds and a history of changes.

All features are described in [Features](docs/FEATURES.md).

## What makes it interesting

The project focuses on situations where a booking system can easily go wrong.

- **No double booking.** When many people try to take the same seat at once, only one gets it. In a load test, 200 users competed for 10 seats: each seat had exactly one winner.
- **Repeated payment messages are safe.** The payment provider may send the same result twice, but tickets are issued only once.
- **Refunds do not get lost.** A refund is saved before the payment provider is called. If the answer is unclear, the system checks it again later.
- **It recovers by itself.** Background jobs release unpaid seats and finish interrupted payments and refunds, also after a restart.

The technical details, such as database locks and the refund steps, are in [Architecture](docs/ARCHITECTURE.md).

## Tech stack

| Part | Technology |
| :--- | :--- |
| Backend | Java 21, Spring Boot, Spring Security, Spring Data JPA |
| Database and cache | PostgreSQL 15 (Flyway migrations), Redis 7 |
| Frontend | React 19, TypeScript, Vite, CSS Modules |
| Integrations | LiqPay (payments), Google sign-in, Brevo (email), Cloudinary (images) |
| Tests | JUnit, Testcontainers, Vitest, React Testing Library, k6 |
| DevOps | Docker, GitHub Actions, Render, Vercel, Neon, Upstash |

## How it works

```mermaid
flowchart LR
    Browser[React app] -->|REST API| API[Spring Boot]
    API --> DB[(PostgreSQL)]
    API --> Redis[(Redis)]
    API <--> LiqPay[LiqPay]
    API --> Brevo[Email]
    Jobs[Background jobs] --> DB
    Jobs --> LiqPay
```

It is one backend application, organised by feature (booking, payment, refund and so on), with a separate React frontend.

## Testing

- **1,200 backend tests**, with about 91% line coverage. Integration tests use a real PostgreSQL database.
- **Race condition tests** for booking, payments, refunds, ticket scanning and bonus points.
- **86 frontend tests.**
- **Load test:** 2,000 seat requests, no double bookings.

More in [Testing](docs/TESTING.md).

## Quick start

You need Docker.

```bash
git clone https://github.com/AntonBas/Cinema.git
cd Cinema
cp .env.example .env
```

Fill in the values in `.env`, then start the project:

```bash
docker compose up -d
```

The website opens at http://localhost:5173. A new database has no movies yet. Test accounts and development without Docker are described in [Local setup](docs/SETUP.md).

## Documentation

| Document | What is inside |
| :--- | :--- |
| [Features](docs/FEATURES.md) | What visitors and each staff role can do, with screen recordings |
| [Architecture](docs/ARCHITECTURE.md) | Code structure, seat booking, payments, refunds, security, trade-offs |
| [Testing](docs/TESTING.md) | Test results, race condition tests, how to run the checks |
| [Local setup](docs/SETUP.md) | Docker and development setup, test accounts, database |
| [Cloud deployment](docs/DEPLOY.md) | How the live demo is hosted and configured |
| [Load testing](load-test/README.md) | The k6 seat race test |
| [Security policy](SECURITY.md) | How to report a vulnerability |

## License

[MIT](LICENSE)
