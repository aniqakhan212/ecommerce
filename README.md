# ShopEasy E-commerce API — Lab 10 (NestJS + TypeORM + PostgreSQL)

Upgraded from the Lab 9 in-memory/file-backed architecture to a full **NestJS + TypeORM + PostgreSQL** backend.

## Setup & Run

1. Create the PostgreSQL database `nest_ecommerce` in pgAdmin 4.
2. Install dependencies, configure `.env`, and start the server:

```bash
npm install
npm run setup:env
npm run start:dev
```

Server starts at `http://localhost:3005`.

## Seeded Demo Accounts
- **Admin:** `admin@shop.com` / `admin123`
- **Customer:** `demo@shop.com` / `secret1`
