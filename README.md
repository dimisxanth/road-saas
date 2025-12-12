# Backend (Node + Express + Prisma)

## Setup (local)

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

Health check:
- GET http://localhost:3000/api/health

## Notes
- Μην ανεβάζεις `.env` στο GitHub
- Μην ανεβάζεις `prisma/dev.db` ή `prisma/migrations`
