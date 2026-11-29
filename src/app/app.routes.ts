import { adminGuard } from './core/auth/guards/admin.guard';
import { Routes } from '@angular/router';
import { PublicLayout } from './layouts/public-layout/public-layout';
import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { map, catchError, of, timeout } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { AuthStore } from './core/auth/services/auth.store';


// This dedicated release must never fall back to an employee API.
const restoreSessionGuard: CanActivateFn = () => {
  const auth=inject(AuthStore), router=inject(Router);
  return inject(HttpClient).get<{mode:string}>('/api/demo/status').pipe(
    timeout(60000),
    map(result=>{
      if(result.mode!=='read-only-demo')throw new Error('Wrong API environment');
      auth.enterDemo();return true;
    }),
    catchError(()=>{auth.clear();auth.demoError.set('The public demo is temporarily unavailable. Please try again.');return of(router.createUrlTree(['/']));})
  );
};

const approvalGuard: CanActivateFn = () => {
  const role=inject(AuthStore).role();
  return role==='ADMIN'||role==='APPROVER'||role==='DEMO_VIEWER'||inject(Router).createUrlTree(['/dashboard']);
};

const deliveryGuard: CanActivateFn = () => {
  const role=inject(AuthStore).role();
  return role==='ADMIN'||role==='WAREHOUSE_OFFICER'||role==='DEMO_VIEWER'||inject(Router).createUrlTree(['/dashboard']);
};

export const routes: Routes = [
  { path: 'dashboard', canActivate: [restoreSessionGuard], loadComponent: () => import('./layouts/workspace-layout/workspace-layout').then(m => m.WorkspaceLayout),
    children: [{ path: '', loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard) }, { path: 'employees', canActivate: [adminGuard], loadComponent: () => import('./features/employees/employee-directory').then(m => m.EmployeeDirectory) }, { path: 'suppliers', loadComponent: () => import('./features/suppliers/supplier-directory').then(m => m.SupplierDirectory) }, { path: 'products', loadComponent: () => import('./features/products/product-directory').then(m => m.ProductDirectory) }, { path: 'purchase-orders', loadComponent: () => import('./features/purchase-orders/purchase-order-directory').then(m => m.PurchaseOrderDirectory) }, { path: 'approvals', canActivate: [approvalGuard], data: {approvalQueue:true}, loadComponent: () => import('./features/purchase-orders/purchase-order-directory').then(m => m.PurchaseOrderDirectory) }, { path: 'deliveries', canActivate: [deliveryGuard], loadComponent: () => import('./features/receiving/deliveries').then(m => m.Deliveries) }, { path: 'inventory', loadComponent: () => import('./features/receiving/inventory').then(m => m.Inventory) }, { path: 'reporting', loadComponent: () => import('./features/dashboard/reporting').then(m => m.Reporting) }, { path: 'supplier-catalogues', canActivate: [adminGuard], loadComponent: () => import('./features/suppliers/supplier-catalogue').then(m => m.SupplierCatalogue) }] },
  { path: '', component: PublicLayout, children: [
    { path: 'login', redirectTo: '/dashboard', pathMatch:'full' },
    { path: '', loadComponent: () => import('./features/home/home').then(m => m.Home) }
  ] },
  { path: '**', redirectTo: '' }
];
