# StockFlow — Frontend

An Angular workspace for a hardware store to manage supplier catalogues, purchase order approvals, goods receiving, inventory and reporting. A buyer chooses a supplier, adds products from its catalogue and sees the total in rand.

This guide describes the `main` branch, the stable production branch.

[Portfolio case study](https://thabo.netlify.app/stockflow.html) · [Live interactive demo](https://stockflow-management.netlify.app/login) · [Spring Boot API](https://github.com/AriesMaster/StockPurchaseOrderBackend/tree/main)

## Create a purchase order

1. An administrator adds suppliers and products, then opens **Supplier catalogues** to link a product to a supplier and enter its agreed unit price.
2. An administrator or purchasing officer opens **Purchase orders**, selects one active supplier and adds items from its catalogue. Changing supplier clears the current lines.
3. Enter the quantity for each item and choose **Create draft order**. The server saves the product names and supplier prices. For example, 20 boxes at R12.50 each gives a line total of **R250.00**.
4. Open **View details** in the directory to see the saved prices, quantities and total. Every active role can read orders and filter the list by status.

Creating a draft leaves stock unchanged. Administrators and purchasing officers can edit, cancel or submit drafts. A different authorized employee approves or rejects the submission; rejection requires a reason. Administrators and warehouse officers record partial or full receipts against approved orders. The API updates inventory balances and stock movements atomically.

## Workspace routes

| Route | Who can use it | What it does |
|---|---|---|
| `/dashboard` | All active roles | Opens the live role dashboard with relevant metrics, quick actions and recent activity after login or session restoration. |
| `/dashboard/employees` | Administrator | Creates employees and changes roles and account status. |
| `/dashboard/suppliers` | All can read, administrator can edit | Searches suppliers and manages contact details and active status. |
| `/dashboard/products` | All can read, administrator can edit | Searches products by SKU or name and manages prices and active status. |
| `/dashboard/supplier-catalogues` | Administrator | Assigns products to suppliers and maintains each offer’s price and availability. |
| `/dashboard/purchase-orders` | All can read; ADMIN/PURCHASING_OFFICER manage drafts | Create, edit, cancel, submit and inspect orders. |
| `/dashboard/approvals` | ADMIN, APPROVER | Review pending submissions, approve or reject another employee’s order, inspect decision history. |
| `/dashboard/deliveries` | ADMIN, WAREHOUSE_OFFICER | Record partial/full delivery, inspect outstanding quantities and receipt history. |
| `/dashboard/inventory` | All active roles | Search balances and view per-product stock movements. |
| `/dashboard/reporting` | All active roles | Date-filtered order and supplier reports, inventory availability and CSV downloads. |

Spring Security enforces permissions. Angular uses route guards, keeps the access token in memory and restores the session through the API.

## Technology

- Angular 22, standalone components and TypeScript
- SCSS, monochrome design system, responsive layout
- Angular Material and CDK (light theme with monochrome primary and surface overrides configured)
- npm, Angular CLI and Vitest

## Getting started

Install Node.js compatible with Angular 22 and npm, then run:

```bash
git clone https://github.com/AriesMaster/StockPurchaseOrderFrontend.git
cd StockPurchaseOrderFrontend
git switch main
npm ci
npm start
```

Open http://localhost:4200.

```bash
npm run build
npm test -- --watch=false
```

The development server proxies `/api` to the Spring Boot service on port 8080. Start the API before signing in.

## Source structure

```text
src/app/
├── core/                      # Authentication, session handling and API errors
├── features/
│   ├── home/                  # Public landing page
│   ├── auth/login/
│   ├── dashboard/             # Live role dashboards, reporting and CSV serialization
│   ├── employees/
│   ├── suppliers/             # Supplier directory, catalogue editor and HTTP services
│   ├── products/              # Product directory and HTTP service
│   ├── purchase-orders/       # Drafts, approvals, order details and HTTP service
│   └── receiving/             # Deliveries, inventory, movement history and HTTP service
├── layouts/                   # Public shell and employee workspace
└── shared/components/         # Navigation, breadcrumbs, page headers and dialogs
```

## Dashboards, reporting and usability

Dashboard figures come from the reporting API, not placeholders. Each employee role sees relevant metrics and shortcuts. The reports use South African inclusive date ranges; orders are grouped by creation date and current status and received quantities, while receipts are counted by receipt date. Inventory availability is current. Committed, received and outstanding values use saved order prices, not payments. CSV exports quote cells and neutralize formula-like text.

The workspace uses consistent lighter surfaces, meaningful status colours, clear empty states, step-by-step order and supplier guidance, stock availability labels, keyboard focus styles and role-specific help. Approval filters include completed and partially received orders. Login handles a successful authentication followed by failed workspace navigation, allowing the user to retry without submitting credentials again; the original intermittent failure was not diagnosed.

The public homepage describes implemented capabilities and the four roles, retains the dotted monochrome identity, and links to sign-in or the authenticated workspace. Header and footer branding are consistent across public and employee pages. Ordinary employee access remains account-based; optional public demo credentials appear only when enabled by the backend.

## Verification and next work

On 29 November 2026, the reporting milestone passed the production build and 145 Vitest tests; the backend passed 132 tests (277 total at that checkpoint). Local browser verification confirmed all four role workspaces, independent approval, full receiving, inventory reconciliation and reporting totals. Order #4 was fully received and order #5 successfully submitted for review; pending value is excluded from commitments.

Subsequent UI refinement passed [frontend CI](https://github.com/AriesMaster/StockPurchaseOrderFrontend/actions/runs/46258864016) and was visually verified. The homepage, navbar and footer update passed [CI](https://github.com/AriesMaster/StockPurchaseOrderFrontend/actions/runs/46260616819), including added home and workspace shell regression tests. Browser verification of that latest shell is pending. The 277-test figure is the earlier local reporting checkpoint, not the latest CI test count.

Manual rejection, partial delivery, date-filter/CSV download checks and hosted workflows remain outstanding. Receipt retries retain the same key and payload in session storage after uncertain responses; independently entered deliveries are not deduplicated.

Next: architecture and code quality review, security hardening, performance and observability, complete hosted workflow acceptance and stable release verification.

## Cloud deployment

Netlify builds `main` with `npm run build`, publishes `dist/stock-purchase-order-frontend/browser` and proxies `/api/*` to Render before the SPA fallback. On 30 November 2026 Netlify published `main` commit `d046b0a` after successful Angular CI; live application access was confirmed. A complete hosted business-workflow walkthrough remains outstanding. Public demo access is enabled on the shared sample deployment, with four protected role accounts. [Deployment notes](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/main/docs/cloud-deployment.md)

## Documentation

- [Backend repository](https://github.com/AriesMaster/StockPurchaseOrderBackend/tree/main)
- [System design](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/main/docs/system-design.md)
- [API contract](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/main/docs/api-contract.md)
- [Database design and ERD](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/main/docs/database-design.md)
- [Technical specification](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/main/docs/technical-specification.md)
- [Physical DFD](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/main/docs/physical-dfd.md)

See [LICENSE](LICENSE).

## Public portfolio access

When the backend enables demo access, the login page displays four public role credentials and prefill buttons. Shared demo identities cannot be reassigned or deactivated. The sign-in page and employee directory explain why these intentional safeguards exist and direct visitors to create sample employees to test role/status changes. Ordinary employee actions and business workflows retain their normal behavior. See the [demo setup and restore instructions](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/main/docs/public-demo.md).

## Recruiter evidence checkpoint — 29 November 2026

- Latest [Angular CI](https://github.com/AriesMaster/StockPurchaseOrderFrontend/actions/runs/46284427776) passed **150 tests in 24 files** and the production build (31-second workflow, one build artifact). Earlier local screenshot: 148 passing tests across 24 files, before the successful pull; this is an earlier revision.
- Latest local production build after pulling 1ab9f57: initial bundle 317.81 kB raw and 86.18 kB estimated transfer, feature-level lazy chunks, no stylesheet budget warnings in the final output. Component style warning threshold 6 kB; hard limit remains 8 kB. This is a budget adjustment, not a reduction of the stylesheet size.
- Netlify published 1ab9f57; Render b24d6cc is live. The live proxy returns demo enabled, all four reserved accounts are active, and the project owner confirmed all four hosted logins. The deployed employee directory screenshot shows protected demo identities and instructions.
- [Recruiter walkthrough and engineering evidence](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/main/docs/engineering-evidence.md) · [Live demo](https://stockflow-management.netlify.app/login) · [Backend CI](https://github.com/AriesMaster/StockPurchaseOrderBackend/actions/runs/46280402993) (134 passing tests). The latest paired CI checkpoint is 284 tests.

Remaining: application screenshots, complete hosted lifecycle and report acceptance, code quality, architecture, security, performance and observability. Shared demo data is not reset automatically; reserved credentials can be restored without deleting records.

## Production engineering release — 3 December 2026

Both frontend and backend are live on Netlify and Render after reviewed squash merges and passing post-merge CI. Public homepage, mobile login, demo availability and same-origin API proxy checks passed; backend health returned UP. The post-release authenticated browser run timed out; all four demo roles and cross-role access still need individual verification. Earlier owner-confirmed login results are historical, not new regression results.

- [Backend PR #11](https://github.com/AriesMaster/StockPurchaseOrderBackend/pull/11) · [CI](https://github.com/AriesMaster/StockPurchaseOrderBackend/actions/runs/47128304630).
- [Frontend PR #11](https://github.com/AriesMaster/StockPurchaseOrderFrontend/pull/11) · [CI](https://github.com/AriesMaster/StockPurchaseOrderFrontend/actions/runs/47129631168).
- Receipt history: batched paginated header/line query replaces per-receipt reads; theoretical statement count for 100 receipts falls from 203 to 3, not measured latency. Regression coverage includes timestamp ties and multiline receipts.
- Angular: separated directory templates and SCSS, shared styles, latest-request cancellation and four regression cases.
- Remaining: authenticated receipt/history and role verification, catalogue styling dependency, stable API error codes, authorization matrix and demo isolation review. Production business mutation tests were deliberately deferred.

[Live application](https://stockflow-management.netlify.app/) · [Case study](https://thabo.netlify.app/stockflow.html) · [Receipt optimization](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/main/docs/receipt-history-optimization.md) · [Frontend technical debt](https://github.com/AriesMaster/StockPurchaseOrderFrontend/blob/main/docs/technical-debt-review-2026-12-03.md)
