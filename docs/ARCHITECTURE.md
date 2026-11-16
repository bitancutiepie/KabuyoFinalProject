# Architecture

> Visual version: [`docs/diagrams/architecture-delta.html`](diagrams/architecture-delta.html)
> — before/after topology, a layer stack and a changes ledger, ready to project.

KaBuyo is a single-origin Express application with a vanilla HTML/CSS/JS front
end. The backend is organised as **ports and adapters** (hexagonal), applied
incrementally: the reservation feature — the only part with non-trivial
business rules — is the reference slice, and the rest of the API is being
migrated onto the same shape.

The goal is not folder names. It is one property:

> Business rules can be executed and tested without Express, without MySQL and
> without `process.env`.

`npm run test:unit` proves it: 23 assertions covering deposit math, the claim
rule, hold expiry, input validation and adapter conformance run with no
database running.

## Layers

```
                ┌────────────────────────────────────────────┐
   HTTP  ──────▶│ adapters/http (routes, validators)          │
                ├────────────────────────────────────────────┤
                │ application/use-cases (reserve-car)         │
                ├────────────────────────────────────────────┤
                │ application/ports (interfaces the app owns) │
                ├────────────────────────────────────────────┤
                │ domain (money, policy, claim)  ← no deps    │
                └────────────────────────────────────────────┘
                                   ▲
                adapters/persistence/mysql  ── implements the ports
                adapters/persistence/memory ── implements the ports (tests)
```

The dependency rule points **inwards**: `domain` requires nothing from the
project; `application` may require `domain`; adapters may require both; nothing
in `domain` or `application` may require `express`, `mysql2`, `config/db` or
`config/env`.

| Layer | Path | Rule |
| --- | --- | --- |
| Domain | `src/shared/domain/`, `src/modules/*/domain/` | Pure functions and values. No I/O, no clock, no env. |
| Application | `src/modules/*/application/` | Use cases + port contracts. Orchestration only. |
| Adapters | `src/modules/*/adapters/` | Everything that touches the outside world: SQL, disk, HTTP. |
| Infrastructure | `src/shared/infrastructure/`, `src/bootstrap/` | Composition root, config, connection pool. |
| Shared presentation | `src/shared/presentation/` | Display labels and formatting. |

## Reference slice: reserving a car

| Concern | Where | Notes |
| --- | --- | --- |
| Deposit arithmetic (2%) | `domain/money.js` → `depositFor` | Used live by `models/reservation.model.js` and `utils/commission.js`. |
| Hold window (48 h) | `domain/reservation/policy.js` | Numbers injected from `config.business`, never hardcoded. |
| Who may claim a car | `domain/reservation/claim.js` → `canClaim` | Used live by the MySQL model; pure, so it is unit-tested. |
| Atomicity contract | `application/ports/reservation-repository.js` | Documented as part of the port, not as a MySQL detail. |
| Use case | `application/use-cases/reserve-car.js` | Depends on the port only. |
| Postgres adapter | `adapters/persistence/postgres/reservation-repository.js` | Same port, `pg` driver, env-selected via `DB_DRIVER=postgres`. Proven against TiDB PG. |
| In-memory adapter | `adapters/persistence/memory/reservation-repository.js` | Lets the use case be tested with no database. |
| Wiring | `infrastructure/composition.js` | The only file that names a concrete adapter. |

Two invariants are deliberately *not* abstracted away, because they are
guarantees of the database, not of the domain:

1. `SELECT … FOR UPDATE` on the car row serialises concurrent claims.
2. `uq_reservations_active_car` on `active_key` (1 while live, `NULL` after
   closing) makes a second live hold impossible even if the code were wrong.

The port states this as a requirement of `placeHold`, so any future adapter
must uphold it.

## Swapping the database

Replacing MySQL means writing one adapter and changing one line in
`infrastructure/composition.js`:

```js
const repository = process.env.DB_DRIVER === 'postgres'
  ? createPostgresReservationRepository(pgPool)
  : createMysqlReservationRepository();
```

The domain rules, the use case and every unit test stay untouched — that is
the claim, and `tests/unit/port-contract.test.js` is what keeps adapters
honest.

Measured cost of extending that to the whole schema (not yet done):

| MySQL construct | Count | Postgres equivalent |
| --- | --- | --- |
| `AUTO_INCREMENT` + `ENGINE=InnoDB` | 11 tables | `GENERATED … AS IDENTITY` |
| `CURRENT_TIMESTAMP` defaults | 23 | `now()` |
| Analytics views | 5 | portable as written |
| `?` placeholders | every query | `$1, $2, …` — the bulk of the work |
| `result.insertId` | 4 sites | `RETURNING id` |
| `NOW()`, `DATE_ADD(… INTERVAL ? HOUR)` | 3 sites | `now()`, `now() + interval` |

There are **no** `ON DUPLICATE KEY`, `JSON_*`, `GROUP_CONCAT`, `IFNULL` or
`GET_LOCK` usages, and the `active_key` uniqueness trick behaves identically in
Postgres (both engines ignore `NULL`s in a unique index), so invariant 2
survives the port unchanged.

## Conventions

- New business rules go in `domain/` as exported pure functions, with a unit
  test in `tests/unit/`.
- New persistence code goes in `adapters/persistence/<engine>/` and implements
  a port; it must not import `express` or produce HTTP status codes.
- `server/app.js` stays the exported Express app so `scripts/smoke.js` and CI
  keep working.
- `npm run check` must stay green; `npm run test:unit` must stay green.

## Status

Done: reservation slice (domain, port, three adapters — mysql, postgres, memory —
use case, tests), deployment topology (`docs/DEPLOY.md`), and the MySQL → Postgres
swap demo (phase 3).

Next, in order: route the live `/api/reservations` endpoint through
`reserveCar`, extract the remaining features (cars, inquiries, consignments,
admin) onto ports, add the Postgres adapter for reservations, and promote the
monorepo layout (`apps/api`, `apps/web`, `packages/domain`) once the branches
in flight have landed.
