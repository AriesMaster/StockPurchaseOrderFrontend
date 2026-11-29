/** Deliberately public portfolio-only credentials, never private passwords. */
export const DEMO_PASSWORD = 'StockFlowDemo2026!';
export const DEMO_ACCOUNTS = [
 { label: 'Administrator', email: 'admin@stockflow-demo.example' },
 { label: 'Purchasing Officer', email: 'buyer@stockflow-demo.example' },
 { label: 'Approver', email: 'approver@stockflow-demo.example' },
 { label: 'Warehouse Officer', email: 'warehouse@stockflow-demo.example' },
] as const;
export function isDemoAccount(email:string):boolean {
 return DEMO_ACCOUNTS.some(account=>account.email===email);
}
