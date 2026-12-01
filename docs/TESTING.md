# Testing

How the project is checked. Back to the [README](../README.md).

## In numbers

| What | Result |
| :--- | :--- |
| Backend tests | 1,200 (JUnit, Mockito, AssertJ) |
| Backend coverage | about 91% of lines and 77% of branches (JaCoCo) |
| Frontend tests | 86 (Vitest, React Testing Library) |
| Load test | k6, see below |

Integration tests use a **real PostgreSQL** database started by Testcontainers.

## Race conditions

Separate tests run actions at the same moment to check that the result stays correct:

| Test | What happens at the same time |
| :--- | :--- |
| `SeatReservationConcurrencyTest` | Holding the same seat |
| `BookingConcurrencyTest` | Updating one booking |
| `BookingDoubleConfirmConcurrencyTest` | One user submitting the same booking twice |
| `PaymentCallbackConcurrencyTest` | Duplicate payment callbacks |
| `RefundCreationConcurrencyTest` | Refunding one ticket twice |
| `TicketValidationConcurrencyTest` | Scanning one ticket twice |
| `BonusCardConcurrencyTest` | Adding promotion points to one balance, and applying one ticket refund twice |
| `BonusRefundPointsRetryConcurrencyTest` | Returning the points of one booking twice, also on a retry |

## Load test

2,000 requests from 200 users competed for 10 seats. The result: exactly 10 winners, 1,990 clean "seat is taken" answers (`409`), no server errors and **no double bookings** in the database.

How to run it: [load test guide](../load-test/README.md).

## Frontend

The tests cover helper functions, seat selection, the booking summary, payment states, the refund dialog, the movie form and the error screen.

## Run the checks

```bash
cd backend && ./mvnw clean verify
```

```bash
cd frontend && npm run lint && npm run format:check && npm test && npm run build
```

Docker must be running for the backend tests. The coverage report is saved to `backend/target/site/jacoco/index.html`.

## Continuous integration

On every push and pull request to `master` and `develop`, GitHub Actions:

- builds the backend and runs all its tests;
- lints, format-checks, tests and builds the frontend;
- builds both Docker images.
