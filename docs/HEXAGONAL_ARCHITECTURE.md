# Hexagonal Architecture (KaBuyo)

KaBuyo now follows Hexagonal Architecture (Ports and Adapters) inside `src/`.
The frontend (`public/`) and database schema (`db/`) are untouched.

## Target layout

```
src/
├── modules/
│   ├── users/          identity, registration, sign-in
│   ├── cars/           public catalog + details
│   ├── reservations/   48-hour hold (the reference module)
│   ├── engagement/     inquiries, test drives, reviews
│   ├── consignments/   sell-your-car submissions
│   ├── analytics/      BA dashboard queries
│   ├── admin/          back-office inventory + work queues
│   └── health/         liveness probe
├── shared/
│   ├── domain/         money, errors, commission (pure)
│   ├── presentation/   display labels
│   └── infrastructure/ config, db pools, http, audit, ids
├── bootstrap/
│   └── dependency-injection/   composition root
├── app.js
└── server.js
```

Each module:

```
modules/<name>/
├── domain/              pure rules (only where they exist)
├── application/
│   ├── ports/           repository interfaces
│   └── use-cases/       orchestration
└── adapters/
    ├── inbound/http/    Express routes (thin)
    └── outbound/persistence/{mysql,postgres,memory}/
```

## Dependency rule

Domain → nothing. Application → domain + ports. Adapters → application + ports.
Infrastructure → everything, but only at the composition root.
`tests/unit/architecture-boundaries.test.js` enforces this in CI.

## Database adapter separation

Reservations is the proof of the seam: one use case (`reserve-car`) runs unchanged
against `mysql`, `postgres` and `memory` adapters, selected by `DB_DRIVER` in
`src/bootstrap/dependency-injection/container.js`. `SELECT ... FOR UPDATE` is
atomic on both MySQL/TiDB and Postgres/TiDB, verified by `pg-probe.js` and
`postgres-integration.test.js`.

Other modules ship a MySQL adapter today; their ports define the contract a
Postgres (or any other) adapter must satisfy.

## Request flow (POST /api/reservations)

1. inbound adapter `reservations.routes.js` validates input
2. use case `reserve-car.js` orchestrates
3. port `reservation-repository.js` is the contract
4. outbound adapter `mysql/reservation-repository.js` runs the SQL transaction
5. domain `claim.js` / `policy.js` / `money.js` hold the rules

## Remaining work

- Route the live `/api/reservations` endpoint through `reserveCar` (currently the
  legacy `create` path still runs in production; the use case is ready).
- Extract cars, inquiries, consignments, admin onto use cases (ports exist).
- Promote the monorepo layout (`apps/*`, `packages/domain`) once branches land.
- Add Postgres adapters for the remaining modules.
