# digital-heroes-print

## Backend Prisma setup

The Express backend uses Prisma with Supabase PostgreSQL.

1. Copy `backend/.env.example` to `backend/.env`.
2. Add the Supabase database passwords and hosts to `DATABASE_URL` and `DIRECT_URL`.
3. Run `npm run db:generate`.
4. Use `npm run db:migrate` to create migrations or `npm run db:push` for local schema synchronization.