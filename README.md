# StockFlow — Public recruiter demo

This is the dedicated **read-only** recruiter release, not the employee development branch. It uses the actual Angular workspace and a separate Spring Boot/PostgreSQL demo service with fictional orders, suppliers, stock and receipts. No account or password is required. Employees' real access controls remain in the normal feature branch.

## Deployment

Create the isolated backend and database first: [Backend demo deployment guide](https://github.com/AriesMaster/StockPurchaseOrderBackend/blob/release/recruiter-demo/docs/recruiter-demo.md).

Create a separate Netlify site from this release/recruiter-demo branch. Set STOCKFLOW_DEMO_API_ORIGIN to the dedicated Render service HTTPS origin. The build generates the same-origin API proxy and refuses the existing development service URL. Do not set this on the existing employee deployment.

The frontend enters the guest workspace only after GET /api/demo/status returns mode=read-only-demo. It does not create an employee session, obtain a JWT or authenticate with shared credentials. The backend independently denies all business mutations and employee administration. Visitors can inspect orders, approvals, deliveries, inventory and date-filtered reports, including CSV downloads.

Run npm ci, npm run build and npm test -- --watch=false for verification. Local demo testing requires the separate backend configured with the demo profile; do not point it at the development database.

Keep ongoing development on feature/auth-ui. Promote tested release changes deliberately and publish the actual demo URL only after hosted acceptance. Public access is read-only; mutation evidence remains available in source, tests and case study.
