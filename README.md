# digital-heroes-print

## Backend Prisma setup

The Express backend uses Prisma with Supabase PostgreSQL.

1. Copy `backend/.env.example` to `backend/.env`.
2. Add the Supabase database passwords and hosts to `DATABASE_URL` and `DIRECT_URL`.
3. Run `npm run db:generate`.
4. Use `npm run db:migrate` to create migrations or `npm run db:push` for local schema synchronization.

## Email OTP authentication

Registration and password login both require a one-time email code before a session is created. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` in `backend/.env`, then apply the Prisma migration and regenerate the Prisma client.

The auth API starts registration with `POST /api/v1/auth/register` and login with `POST /api/v1/auth/login`. Verify a code through `/api/v1/auth/register/verify-otp` or `/api/v1/auth/login/verify-otp`, sending `email` and `otp` in the JSON body. Pending codes can be resent with `POST /api/v1/auth/otp/resend`, using `email` and `purpose` (`register` or `login`).