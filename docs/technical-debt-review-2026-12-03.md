# StockFlow technical debt review — 2026-12-03

Scope: targeted static review of frontend main 3072395a1cccec0cafe2428a71255ff263c84d14 and backend main ecf2df9845da703340e36139d3dec430457dd6ac. Not a penetration test. No production changes.

| ID | Priority | Evidence | Remediation / acceptance |
|---|---|---|---|
| SF-01 | Medium | employee-directory.ts, product-directory.ts, supplier-directory.ts, supplier-catalogue.ts embed large templates and styles | Extract to component HTML and SCSS; preserve markup and style order. Implemented in this branch; CI and browser checks required. |
| SF-02 | Medium | Product and supplier directory SCSS repeated layout, form, table and feedback rules | Share identical rules using component-scoped SCSS mixins, preserve exact rule order. Implemented; validate mobile and desktop. |
| SF-03 | Medium | Product/supplier directory load methods subscribe independently; older responses can overwrite a newer search | Cancel stale list requests via switchMap or equivalent; test out-of-order responses and loading state. Open. |
| SF-04 | Medium | supplier-catalogue reuses a purchase-order feature stylesheet | Move genuinely common styles to shared layer after visual regression coverage. Open. |
| SF-05 | Medium | ReceivingService.history maps each receipt ID to two queries in getReceipt | Batch header and line reads; preserve stable ordering and pagination; assert bounded query count. Open. |
| SF-06 | Medium | GlobalExceptionHandler provides domain codes but ResponseStatusException has no stable code | Define consistent error contract and safe unexpected-error mapping; cover validation, conflicts, 401/403 and 500. Open. |
| SF-07 | Medium | SecurityConfig centralizes long method/path role matrix and modifies CSRF filter matcher after building chain | Add endpoint authorization matrix tests and verify CSRF behavior on all unsafe verbs; avoid changing policy casually. Open. |
| SF-08 | Medium | Public demo roles and session refresh | Verify demo isolation, mutation limits, refresh/revoke behavior and rate limiting in deployment. Open verification, not confirmed vulnerability. |

Strengths: backend uses domain/DTO/service/repository separation; Argon2 password hashing, deny-by-default authorization, CSRF protection and session-aware JWT decoder; ReceivingService uses transactions, stable lock order and idempotency keys. Frontend interceptor restricts bearer attachment to trusted API paths. Preserve these behaviors.

Merge gates: existing CI build/tests; mobile and desktop visual checks of all four affected routes; search, paging, role permissions and demo login smoke checks. No tests executed locally for this review.

## Directory read cancellation (second commit)

SF-03 partially addressed: product and supplier list loads were already serialized by loading guards, so a stale response was not reproduced in the reviewed code. The UX discarded new searches while an old request was pending. Search, clear, filter, page size and refresh now allow superseding reads; each directory explicitly unsubscribes the previous RxJS list subscription before starting the replacement. Existing timeout/destruction cleanup and write-action guards remain. Four new regression cases verify cancellation, obsolete errors, latest results and status-filter changes. Employee, purchase-order, catalogue and other read flows are not changed. Browser regression and CI verification pending.
