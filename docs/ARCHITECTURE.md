# Architecture

How the system is built and why. Back to the [README](../README.md).

## Contents

- [Overview](#overview)
- [Project structure](#project-structure)
- [Seat booking](#seat-booking)
- [Payments](#payments)
- [Refunds](#refunds)
- [Background jobs](#background-jobs)
- [Security](#security)
- [Running on a free server](#running-on-a-free-server)
- [Known trade-offs](#known-trade-offs)

---

## Overview

```mermaid
flowchart LR
    Browser[React app] -->|REST API| API[Spring Boot]
    API --> DB[(PostgreSQL)]
    API --> Redis[(Redis: cache and rate limits)]
    API <-->|payments and refunds| LiqPay[LiqPay]
    API -->|email| Brevo[Brevo]
    API -->|posters in production| Cloudinary[Cloudinary]
    Jobs[Background jobs] --> DB
    Jobs --> LiqPay
```

It is a single backend application with a separate React frontend.

## Project structure

```
backend/    Spring Boot API
frontend/   React app
docs/       Documentation
load-test/  k6 load test
```

### Backend

The code is grouped **by feature**: everything about one business area lives in one package, such as its entities, repositories, services, mappers and controllers. Requests and responses are in `dto/`, most packages also have an `exception/` folder, and smaller topics get sub-packages.

All paths are under `backend/src/main/java/ua/lviv/bas/cinema/`.

| Package | Responsibility | Sub-packages |
| :--- | :--- | :--- |
| `movie/` | Movies and cast | `genre/`, `person/`, `poster/` |
| `cinema/` | Sessions and halls | `hall/` |
| `user/` | Accounts and sign-in | `auth/`, `admin/` |
| `booking/` | Bookings and seat holds | `reservation/`, `admin/` |
| `payment/` | Payments and LiqPay | `gateway/` |
| `refund/` | Refund rules and processing | `item/`, `admin/` |
| `bonus/` | Loyalty points | `rules/` |
| `ticket/` | Tickets and QR codes | `type/`, `email/` |
| `promotion/` | Promotions | |
| `audit/` | History of changes | |

Shared code:

- `config/` and `exception/` are used by every package.
- `notification/` (email), `integration/` (file storage) and `common/` (small helpers) are technical services. Business decisions stay in the feature that calls them.
- `migration/` contains the database migrations written in Java.

Booking and payment code never depends on refund code: refunds build on top of them. Booking and payment do know about each other, because a payment belongs to a booking.

### Frontend

`frontend/src/features/<domain>/` follows the same areas, each with its own `api/`, `types/`, `hooks/`, `components/`, `pages/` and `admin/`. Shared building blocks live in `components/`, `hooks/common/`, `context/` and `utils/`.

---

## Seat booking

The main rule: **one seat can never be sold twice for the same session.**

1. **5-minute hold.** When a user selects a seat, the seat row is locked in the database (`SELECT ... FOR UPDATE`) while a `PENDING` reservation is created. Others immediately see the seat as taken.
2. **20-minute reservation.** After the user confirms the booking, the seats stay reserved while they pay. An unpaid booking is released automatically.
3. **Last line of defence.** A unique index on `seat_reservations (session_id, seat_id)` for `PENDING` and `CONFIRMED` rows means the database rejects a double booking even if the application has a bug.

- When one booking has several seats, they are always locked in the same order (by seat id), so two users cannot block each other forever (deadlock).
- Other data that rarely conflicts, such as bookings and bonus cards, uses optimistic locking (`@Version`).

## Payments

- The user pays on the LiqPay page. LiqPay then sends a **callback** to the backend with the result.
- The signature is checked first. For a successful payment the amount must be present and match, and the currency, when sent, must be UAH.
- LiqPay may send the same callback more than once. The status is changed with a conditional update (`WHERE status IN ('PENDING', 'PROCESSING')`), so repeated callbacks do nothing and tickets are issued exactly once.
- If a callback is lost, background jobs ask LiqPay for the status: before an unpaid payment expires, and for payments stuck in processing.
- If the money arrives after the booking has expired, it is refunded automatically.
- The tickets email is sent only after the payment is saved. If sending fails, it is retried.

## Refunds

A refund must never get lost, even if the server crashes in the middle.

1. The refund is saved as `PROCESSING` in its own transaction **before** LiqPay is called.
2. If LiqPay confirms it, the refund becomes `PROCESSED`, the ticket and bonus points are updated, and the seat is released. If LiqPay rejects it, it becomes `REJECTED`.
3. If the answer is unclear, for example after a timeout, the refund stays `PROCESSING`. A background job checks it with LiqPay again.

- The preview and the real refund use the same calculation (`RefundCalculator`). The amount depends on the time left at that moment, so it can drop if a time limit passes between the preview and the confirmation.
- A ticket cannot be used at the entrance while its refund is `PROCESSING`.
- Bonus points are returned only if they were really taken from the balance.

## Background jobs

The state needed for recovery is stored in PostgreSQL, so the jobs continue their work after a restart.

| Area | What the jobs do |
| :--- | :--- |
| Seats and bookings | Release expired holds, close unpaid bookings and bookings of cancelled sessions |
| Payments | Check unfinished payments, finish interrupted ones, retry automatic refunds |
| Refunds | Check refunds stuck in `PROCESSING`, refund tickets of cancelled sessions |
| Tickets | Mark unused tickets as expired after the session, retry unsent ticket emails |
| Movies and sessions | Update statuses |
| Users and bonuses | Give birthday bonuses, delete old email tokens and unconfirmed accounts |

## Security

- Passwords are hashed with BCrypt.
- Sign-in uses a JWT stored in an `HttpOnly` cookie, so page scripts cannot read it. Changing the password ends old sessions.
- Requests that change data must carry a custom header, which protects against cross-site request forgery. The only exception is the LiqPay callback, which is protected by its signature.
- Tokens from emails are stored only as SHA-256 hashes.
- Access is checked by role on the server, not just hidden in the interface.
- Sensitive and frequently used endpoints have request limits.
- Only listed frontend addresses may call the API from a browser (CORS).

To report a vulnerability, see the [security policy](../SECURITY.md).

## Running on a free server

The backend runs on Render's free plan with **512 MB of memory**. The Java settings in `backend/Dockerfile` are tuned for it: a smaller heap share, a simple garbage collector, lighter compilation and smaller thread stacks.

---

## Known trade-offs

These are deliberate choices.

### Inserts are not batched

Entities with numeric ids use `GenerationType.IDENTITY`, so Hibernate must send each `INSERT` separately to get the new id. Batching works only for updates and deletes. Moving to sequences would touch almost every entity and several migrations. A booking has at most 10 seats, so the effect is small. This is worth revisiting only if profiling shows a real problem, for example with bulk imports.

### A seat is locked across sessions

The hold locks the physical seat row. Two bookings for the same seat in **different** sessions therefore wait for each other, although they do not conflict. Locking by session and seat would need a lock on a row that does not exist yet, for example a PostgreSQL advisory lock. That is a bigger change to the most important guarantee than the current load justifies. This affects speed only: the unique index still prevents double booking.
