<!-- portfolio-language-guide -->
# hotel-management-system

**English** · [Deutsch](#deutsch) · [Français](#français)

Hotel operations covering rooms, guests, bookings and payments. · TypeScript

<details>
<summary>Deutsch</summary>

## Deutsch

Hotelverwaltung mit Zimmern, Gästen, Buchungen und Zahlungen. · TypeScript

</details>

<details>
<summary>Français</summary>

## Français

Gestion hôtelière des chambres, clients, réservations et paiements. · TypeScript

</details>

---

# Hotel Management System

A full-stack hotel operations application organized around guests, rooms, bookings, payments, staff, and dashboard reporting.

## Application areas

- Hotel dashboard with booking and room summaries
- Guest and room management screens
- Booking and payment workflows
- Staff management
- Express API handlers with request validation

## Technology

- React, TypeScript, Vite, and Wouter
- Node.js and Express
- PostgreSQL with Drizzle ORM
- Zod for request and data validation

## Run locally

Requirements: Node.js, npm, and a PostgreSQL database.

```bash
git clone https://github.com/AhmedAmineBejaoui/hotel-management-system.git
cd hotel-management-system
npm ci
```

Create a local `.env` file from `.env.example`, then set your own database connection and session secret:

```bash
cp .env.example .env
```

Apply the database schema and start the development server:

```bash
npm run db:push
npm run dev
```

Build the client application with:

```bash
npm run build
```

Keep real credentials in your local environment or secret store. Do not commit populated `.env` files. Use an explicit PostgreSQL username and database, an independently generated session secret of at least 32 characters, and a trusted TLS certificate for a remote session database. Run `node --test tests/*.test.mjs` with Node.js 22.18+ to check the security regressions without a database.

## Repository layout

- `client/` — dashboard pages and shared UI
- `server/` — authentication, API routes, and data handlers
- `shared/` — database schema and shared types

This is a portfolio application. Review its implementation and configuration before using it with real hotel or guest data.

## Security regression checks

Run `node --test tests/security-config.test.mjs tests/api-log-privacy.test.mjs` on Node.js 24. These focused tests exercise configuration and authentication guard behavior without credentials, a database, or dependency installation.

All hotel business API routers require an authenticated session. Registration is still open and the application has no role- or property-level authorization; this alone does not make the application safe for real hotel records. The focused checks are not a complete application build or database integration test.
