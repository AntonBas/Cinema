# Cloud deployment

The live demo runs on free plans. Back to the [README](../README.md).

## Services

| Part | Service |
| :--- | :--- |
| Frontend | Vercel (root directory: `frontend`) |
| Backend | Render web service with Docker (root directory: `backend`) |
| Database | Neon (PostgreSQL) |
| Cache | Upstash (Redis with TLS) |
| Movie posters | Cloudinary. Render clears its disk on every deploy, so production does not store files there |
| Email | Brevo |

## Settings

- **Render:** set `SPRING_PROFILES_ACTIVE=prod`, the "prod only" variables from [.env.example](../.env.example), and the variables required everywhere: `JWT_SECRET`, `BREVO_API_KEY`, `EMAIL_FROM`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, the `LIQPAY_*` keys and `FRONTEND_URL`.
- **Vercel:** in production the two parts use different domains. Requests to `/api` are forwarded to the backend by the rewrite in `frontend/vercel.json`, so change its destination if your backend has another address. Also set `VITE_API_URL` to the backend address: Google sign-in uses it.

## Steps after both services exist

1. In Google Cloud Console, add `<Render URL>/login/oauth2/code/google` to the authorized redirect URIs.
2. Set `PAYMENT_LIQPAY_CALLBACK_URL` to `<Render URL>/api/liqpay/callback` and `PAYMENT_LIQPAY_RESULT_URL` to `<Vercel URL>/booking/success`. Use `LIQPAY_SANDBOX_MODE=false` only for real payments.
3. Set `CORS_ALLOWED_ORIGINS` on Render to the exact Vercel address. Use commas for several addresses. Wildcards are rejected, because a pattern on the shared `vercel.app` domain would also match other people's projects.
4. Set `FRONTEND_URL` on Render to the same address. It is used after Google sign-in and in all email links.

## Free plan limits

Render's free web service [goes to sleep after 15 minutes without incoming traffic](https://render.com/docs/free), so the next request can take up to a minute. Regular requests to `/actuator/health`, for example from UptimeRobot, can keep it awake within the plan's limits.
