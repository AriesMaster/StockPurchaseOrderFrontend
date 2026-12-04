# Technical debt register

Initial source audit: 2026-11-30. Priorities are provisional. No runtime defect is established by these observations.

## SF-F01 — Dense TypeScript formatting
- Status: Open; confirmed readability concern. Priority: Medium.
- Evidence: [purchase-order-directory.ts](../src/app/features/purchase-orders/purchase-order-directory.ts) contains compressed expressions and inconsistent spacing in component state and workflow logic.
- Impact: Harder to review approval and purchasing behavior.
- Proposed action: Apply consistent formatting; review component responsibility boundaries separately before extracting logic.
- Acceptance: No UI, role behavior or API contract changes; frontend build and Vitest regression tests pass.

## Review backlog (unverified)
Review component decomposition, accessibility, error handling and test coverage. Record evidence before assigning additional debt IDs.

## Workflow
Record evidence, priority, owner (unassigned until planned), status, acceptance criteria and resolving PR. Close only after regression verification.
