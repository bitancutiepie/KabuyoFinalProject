# Project Development Diary

## Project Overview

KaBuyo is a full-stack automotive marketplace for used cars in Batangas, Philippines. Buyers can browse and filter a vehicle catalog, compare cars side by side, reserve a vehicle with a refundable deposit, book test drives, and submit consignments. Staff manage inventory, moderate reviews, and monitor sales and operations through an analytics dashboard. The project was built as a WebDev final project on the Business Analytics track.

## Daily Development Log

### October 11, 2026

**Development Activities**
- Set up the initial project structure and repository.
- Built the landing page with a full-screen background video loader and smooth fade transition.
- Established the base frontend layout and styling.

**Outcome**
- The project had a working landing page and a clean starting point for further development.

**Contributors**
- KaBuyo team

### November 2, 2026

**Development Activities**
- Organized the frontend into a structured `public/` folder layout.
- Implemented page layouts based on Figma designs.
- Added project guidelines for AI assistants and contributors (AGENTS, CLAUDE, copilot instructions).

**Outcome**
- The frontend structure became more organized and easier to maintain.

**Contributors**
- KaBuyo team

### November 8, 2026

**Development Activities**
- Added a filter sidebar to the Buy Cars page with live results.
- Split filter CSS and JavaScript into per-page files and fixed default filter behavior.
- Introduced a Git helper workflow to make branching and collaboration easier for teammates.
- Added setup documentation for the Git helper.

**Outcome**
- Vehicle browsing became interactive and easier to use, and the team had a clearer Git workflow.

**Contributors**
- KaBuyo team, leannkirstenn

### November 11, 2026

**Development Activities**
- Set up the Express backend with a cars API and a shared team contract.
- Implemented authentication with cookie-based sessions, including sign up and sign in.
- Added real 48-hour reservation holds with deposits and receipts.
- Built consignment submissions with server-side commission calculation and file uploads.
- Added inquiries, test drive bookings, and moderated reviews.
- Created an admin operations console with live analytics and work queues.
- Added navigation links to the My Reservations page across all pages.
- Built the sell page with a photo checklist and review dossier, and the buy cars page with filters and a compare drawer.

**Outcome**
- The core marketplace features became functional end to end, connecting the frontend to the backend.

**Contributors**
- KaBuyo team

### November 13, 2026

**Development Activities**
- Introduced a paper design system and reworked the landing page.
- Applied an editorial motion overhaul, luxury brand logo popovers, and a codebase craft audit.

**Outcome**
- The visual identity of the site became more polished and consistent.

**Contributors**
- KaBuyo team

### November 14, 2026

**Development Activities**
- Extracted a shared glassmorphism core from the landing page and applied it to the cars, car details, and compare pages.
- Fixed layout issues on the compare board, including column cropping and blur bleeding.
- Removed dead links and non-functional UI elements.
- Fixed dashboard data, compare fallbacks, review authentication, and OR/CR document persistence.
- Updated the landing page art direction and unboxed the sell call-to-action phone mockup.

**Outcome**
- The glassmorphism design system was established and applied across multiple pages, improving visual consistency.

**Contributors**
- KaBuyo team

### November 15, 2026

**Development Activities**
- Extended glassmorphism styling to the sell, contact, and admin pages.
- Modernized the admin dashboard with live KPI metrics and monochrome charts.
- Improved interaction feedback, focus accessibility, skeleton loading, and keyboard navigation.
- Restored 1:1 visual fidelity with the original vanilla design after a React migration experiment.
- Updated documentation, including README, AGENTS, DESIGN, and BACKEND_PROGRESS.
- Added a demo seed script and screenshot slots.

**Outcome**
- The interface reached a consistent, accessible, and polished state, and documentation was brought up to date.

**Contributors**
- KaBuyo team

### November 16, 2026

**Development Activities**
- Added production deployment configuration, including Docker, Render blueprint, trust proxy, and asset caching.
- Implemented a hexagonal architecture slice for reservations, with domain logic, ports, MySQL and memory adapters, and unit tests.
- Added a Postgres adapter and verified that reservation holds remain atomic across databases.
- Reorganized the entire codebase into feature-based modules under `src/`.
- Ran full test suites, including unit, integration, and end-to-end smoke tests.
- Updated architecture documentation and diagrams.

**Outcome**
- The application became deployable, better structured, and verified across multiple database providers.

**Contributors**
- KaBuyo team

## Major Development Milestones

- **Initial project setup** — Repository created with landing page and base structure (October 11).
- **Frontend development** — Catalog filters, sell page, and navigation (November 8–11).
- **Backend development** — Express API, authentication, reservations, consignments, inquiries, reviews, and admin console (November 11).
- **Database integration** — MySQL/TiDB schema, seed data, analytics views, and CRUD operations (November 11).
- **Core feature implementation** — 48-hour reservation holds, test drives, consignments, and moderated reviews (November 11).
- **Authentication and user management** — Cookie-based sessions with role-based access (November 11).
- **UI/UX improvements** — Paper design system, glassmorphism 2.0, motion, and accessibility enhancements (November 13–15).
- **Testing and debugging** — Unit tests, integration tests, and end-to-end smoke tests (November 16).
- **Deployment and architecture improvements** — Docker, Render configuration, hexagonal architecture, and Postgres support (November 16).

## Documentation Limitations

- Individual contributions were not tracked separately in Git, so daily entries are attributed to the KaBuyo team as a whole rather than to specific members.
- Some commits bundle multiple unrelated changes, making it difficult to separate exact daily activities.
- A React frontend migration was attempted and later reverted; the final project uses the vanilla frontend.
- Days without commits were skipped, as no verifiable activity was recorded.
- The exact start and end times of work could not be determined from commit timestamps alone.