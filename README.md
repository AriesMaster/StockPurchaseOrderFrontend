# StockFlow — Frontend

An Angular workspace for a hardware store to manage supplier catalogues, purchase order approvals, goods receiving and inventory. A buyer chooses a supplier, adds products from its catalogue and sees the total in rand.

This guide describes the `feature/auth-ui` branch.

[Portfolio case study](https://thabo.netlify.app/stockflow.html) · [Development preview](https://stockflow-management.netlify.app/) · [Spring Boot API](https://github.com/AriesMaster/StockPurchaseOrderBackend/tree/feature/auth-persistence)

## Create a purchase order

1. An administrator adds suppliers and products, then opens **Supplier catalogues** to link a product to a supplier and enter its agreed unit price.
2. An administrator or purchasing officer opens **Purchase orders**, selects one active supplier and adds items from its catalogue. Changing supplier clears the current lines.
3. Enter the quantity for each item and choose **Create draft order**. The server saves the product names and supplier prices. For example, 20 boxes at R12.50 each gives a line total of **R250.00**.
4. Open **View details** in the directory to see the saved prices, quantities and total. Every active role can read orders and filter the list by status.

Creating a draft leaves stock unchanged. Administrators and purchasing officers can edit, cancel or submit drafts. A different authorized employee approves or rejects the submission; rejection requires a reason. Administrators and warehouse officers record partial or full receipts against approved orders. The API updates inventory balances and stock movements atomically.

## Workspace routes

| Route | Who can use it | What it does |
|---|---|---|
| `/dashboard` | All active roles | Opens the role dashboard after login or session restoration. |
| `/dashboard/employees` | Administrator | Creates employees and changes roles and account status. |
| `/dashboard/suppliers` | All can read, administrator can edit | Searches suppliers and manages contact details and active status. |
| `/dashboard/products` | All can read, administrator can edit | Searches products by SKU or name and manages prices and active status. |
| `/dashboard/supplier-catalogues` | Administrator | Assigns products to suppliers and maintains each offer’s price and availability. |
| `/dashboard/purchase-orders` | All can read; ADMIN/PURCHASING_OFFICER manage drafts | Create, edit, cancel, submit and inspect orders. |
| `/dashboard/approvals` | ADMIN, APPROVER | Review pending submissions, approve or reject another employee’s order, inspect decision history. |
| `/dashboard/deliveries` | ADMIN, WAREHOUSE_OFFICER | Record partial/full delivery, inspect outstanding quantities and receipt history. |
| `/dashboard/inventory` | All active roles | Search balances and view per-product stock movements. |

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
git switch feature/auth-ui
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
│   ├── dashboard/
│   ├── employees/
│   ├── suppliers/             # Supplier directory, catalogue editor and HTTP services
│   ├── products/              # Product directory and HTTP service
│   ├── purchase-orders/       # Drafts, approvals, order details and HTTP service
│   └── receiving/             # Deliveries, inventory, movement history and HTTP service
├── layouts/                   # Public shell and employee workspace
└── shared/components/         # Navigation, breadcrumbs, page headers and dialogs
```

## Verification and next work

On 28 November 2026 the production build succeeded and **141 Vitest tests passed across 20 files** at [e3ad3a5](https://github.com/AriesMaster/StockPurchaseOrderFrontend/commit/e3ad3a5501da897c082cb220a3a171ce21466fe5). The matching backend passed 130 tests. Tests cover approval permissions and rejection reasons, receipt quantity validation, CSRF and reusing the original idempotency key after an uncertain response.

Local browser verification confirmed draft editing/cancellation, supplier-aware draft creation, submission, approval by a distinct employee, approval filtering, delivery queue and inventory reads. Manual rejection and receipt posting/stock reconciliation remain pending. Receipt retries keep the same request in session storage while confirmation is uncertain; this does not deduplicate independently entered deliveries.

Next: reporting, live dashboard metrics and final local/hosted workflow verification. Dashboard metrics are still placeholders.

## Cloud deployment

Netlify builds `feature/auth-ui` with `npm run build`, publishes `dist/stock-purchase-order-frontend/browser` and proxies `/api/*` to Render before the SPA fallback. The preview health and proxied CSRF checks were recorded on 26 November. The latest approval, receiving and inventory workflows still need a hosted browser walkthrough. Public demo isolation is pending. [Deployment notes](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/feature/auth-persistence/docs/cloud-deployment.md)

## Documentation

- [Backend repository](https://github.com/AriesMaster/StockPurchaseOrderBackend/tree/feature/auth-persistence)
- [System design](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/feature/auth-persistence/docs/system-design.md)
- [API contract](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/feature/auth-persistence/docs/api-contract.md)
- [Database design and ERD](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/feature/auth-persistence/docs/database-design.md)
- [Technical specification](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/feature/auth-persistence/docs/technical-specification.md)
- [Physical DFD](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/feature/auth-persistence/docs/physical-dfd.md)

See [LICENSE](LICENSE).
