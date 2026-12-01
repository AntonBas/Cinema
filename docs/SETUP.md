# Local setup

How to run the project on your computer. Back to the [README](../README.md).

## What you need

- **To run everything:** Docker with Docker Compose.
- **For development without Docker:** also Java 21 and Node.js 22.22.2 or newer (version 22). Older versions cannot run the frontend tests. With nvm, run `nvm use` in `frontend/` to get the version from `.nvmrc`. Maven is not needed, because the project includes `./mvnw`.

## Option 1: Docker (recommended)

**1. Get the code**

```bash
git clone https://github.com/AntonBas/Cinema.git
cd Cinema
```

**2. Create the settings file**

```bash
cp .env.example .env
```

Fill in the values. [.env.example](../.env.example) lists the variables, with notes and links for getting the keys. The same file is used for both options.

**3. Start**

```bash
docker compose up -d
```

| Service | Address |
| :--- | :--- |
| Website | http://localhost:5173 |
| API | http://localhost:8080/api |
| API documentation (Swagger) | http://localhost:8080/swagger-ui.html |

**4. Stop**

```bash
docker compose down
```

After updating an existing setup, rebuild the images and recreate the frontend's `node_modules` volume:

```bash
docker compose up -d --build -V
```

## Option 2: development without Docker for the apps

PostgreSQL and Redis still run in Docker. Set `UPLOAD_DIR=backend/uploads` in `.env`, otherwise posters will not be found.

**Backend** (starts on http://localhost:8080):

```bash
docker compose up -d postgres redis
cd backend
./mvnw spring-boot:run
```

The backend reads `.env` from the repository root. In IntelliJ, set the working directory to the repository root. The `local` profile is active by default.

**Frontend** (starts on http://localhost:5173):

```bash
cd frontend
npm install
npm run dev
```

Vite forwards `/api` requests to the backend. For Google sign-in, copy `frontend/.env.example` to `frontend/.env.local`.

## Test accounts

These accounts are created for local, Docker and CI environments. They are removed in production.

| Email | Password | Role |
| :--- | :--- | :--- |
| admin@test.com | admin | Admin |
| manager@test.com | manager | Content Manager |
| cashier@test.com | cashier | Cashier |
| user@test.com | user | User |

A new database has no movies, halls or sessions. Sign in as admin and add them in the admin panel.

## Testing payments locally

LiqPay needs a public address to send payment results to. Set `NGROK_AUTH_TOKEN` and `PAYMENT_LIQPAY_CALLBACK_URL` in `.env`, then start the tunnel:

```bash
docker compose --profile tunnel up -d ngrok
```

It forwards to port 8080, so it works with both options. Incoming requests are shown at http://localhost:4040.

## Database

Flyway applies the migrations from `backend/src/main/resources/db/migration/` when the backend starts. A few migrations are written in Java.

To start with an empty database, run the two commands below. **The first one deletes your local data.**

```bash
docker compose down -v postgres
```

```bash
docker compose up -d postgres
```
