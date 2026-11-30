import { adminGuard } from './core/auth/guards/admin.guard';
import { Routes } from '@angular/router';
import { PublicLayout } from './layouts/public-layout/public-layout';
import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { map } from 'rxjs';
import { AuthStore } from './core/auth/services/auth.store';
import { SessionService } from './core/auth/services/session.service';

const restoreSessionGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  if (auth.isAuthenticated()) return true;
  return inject(SessionService).refresh().pipe(
    map(restored => restored || router.createUrlTree(['/login']))
  );
};

const approvalGuard: CanActivateFn = () => {
  const role=inject(AuthStore).role();
  return role==='ADMIN'||role==='APPROVER'||inject(Router).createUrlTree(['/dashboard']);
};

const deliveryGuard: CanActivateFn = () => {
  const role=inject(AuthStore).role();
  return role==='ADMIN'||role==='WAREHOUSE_OFFICER'||inject(Router).createUrlTree(['/dashboard']);
};

export const routes: Routes = [
  { path: 'dashboard', canActivate: [restoreSessionGuard], loadComponent: () => import('./layouts/workspace-layout/workspace-layout').then(m => m.WorkspaceLayout),
    children: [{ path: '', loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard) }, { path: 'employees', canActivate: [adminGuard], loadComponent: () => import('./features/employees/employee-directory').then(m => m.EmployeeDirectory) }, { path: 'suppliers', loadComponent: () => import('./features/suppliers/supplier-directory').then(m => m.SupplierDirectory) }, { path: 'products', loadComponent: () => import('./features/products/product-directory').then(m => m.ProductDirectory) }, { path: 'purchase-orders', loadComponent: () => import('./features/purchase-orders/purchase-order-directory').then(m => m.PurchaseOrderDirectory) }, { path: 'approvals', canActivate: [approvalGuard], data: {approvalQueue:true}, loadComponent: () => import('./features/purchase-orders/purchase-order-directory').then(m => m.PurchaseOrderDirectory) }, { path: 'deliveries', canActivate: [deliveryGuard], loadComponent: () => import('./features/receiving/deliveries').then(m => m.Deliveries) }, { path: 'inventory', loadComponent: () => import('./features/receiving/inventory').then(m => m.Inventory) }, { path: 'reporting', loadComponent: () => import('./features/dashboard/reporting').then(m => m.Reporting) }, { path: 'supplier-catalogues', canActivate: [adminGuard], loadComponent: () => import('./features/suppliers/supplier-catalogue').then(m => m.SupplierCatalogue) }] },
  { path: '', component: PublicLayout, children: [
    { path: 'login', loadComponent: () => import('./features/auth/login/login').then(m => m.Login) },
    { path: '', loadComponent: () => import('./features/home/home').then(m => m.Home) }
  ] },
  { path: '**', redirectTo: '' }
];
