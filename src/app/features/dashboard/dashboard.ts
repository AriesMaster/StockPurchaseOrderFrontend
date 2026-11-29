import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout } from 'rxjs';
import { AuthStore } from '../../core/auth/services/auth.store';
import { InfoTooltip } from '../../shared/components/info-tooltip/info-tooltip';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { Breadcrumbs } from '../../shared/components/breadcrumbs/breadcrumbs';
import { toApiProblem } from '../../core/api-problem';
import { DashboardData, ReportingService } from './reporting.service';

type MetricKey=Exclude<keyof DashboardData,'statuses'|'activity'>;
interface Metric{key:MetricKey;label:string;description:string;money?:boolean;}
const metric=(key:MetricKey,label:string,description:string,money=false):Metric=>({key,label,description,money});
const metrics={
 employees:metric('employees','Employees','All employee accounts, including disabled accounts.'),
 orders:metric('orders','Purchase orders','All purchase orders across every status.'),
 approvals:metric('approvals','Pending approvals','Submitted orders waiting for a decision.'),
 inventory:metric('inventory','Active products','Active catalogue products, including products with no stock.'),
 deliveries:metric('deliveries','Outstanding deliveries','Approved and partially received orders.'),
 drafts:metric('drafts','Draft orders','Orders not yet submitted.'),
 approved:metric('approved','Awaiting first delivery','Approved orders that have not received any goods yet.'),
 rejected:metric('rejected','Rejected orders','Orders declined by an authorized reviewer.'),
 partial:metric('partial','Partially received','Orders with some goods still outstanding.'),
 completed:metric('completed','Completed orders','Orders with all quantities received.'),
 units:metric('unitsOnHand','Units on hand','Total current inventory units across products.'),
 empty:metric('outOfStock','Out of stock','Active products with zero units on hand.'),
 receipts:metric('receipts','Recorded receipts','Number of delivery receipts recorded.'),
 value:metric('committedValue','Committed order value','Approved, partially received and completed order value. Not cash paid.',true)
};
@Component({
 selector:'app-dashboard',
 imports:[InfoTooltip,PageHeader,Breadcrumbs,CurrencyPipe,DatePipe,DecimalPipe,RouterLink],
 templateUrl:'./dashboard.html',
 styleUrl:'./reporting.scss'
})
export class Dashboard {
 readonly auth=inject(AuthStore);
 private readonly api=inject(ReportingService);
 private readonly destroy=inject(DestroyRef);
 readonly data=signal<DashboardData|null>(null);
 readonly loading=signal(false);
 readonly error=signal('');
 readonly heading=computed(()=>{
  switch(this.auth.role()){
   case 'DEMO_VIEWER':return 'Recruiter demo overview';
   case 'ADMIN':return 'Administration overview';
   case 'PURCHASING_OFFICER':return 'Purchasing overview';
   case 'APPROVER':return 'Approvals overview';
   case 'WAREHOUSE_OFFICER':return 'Warehouse overview';
   default:return 'Workspace overview';
  }
 });
 readonly introduction=computed(()=>{
  switch(this.auth.role()){
   case 'DEMO_VIEWER':return 'Explore sample procurement and inventory data. No changes can be made.';
   case 'ADMIN':return 'Welcome back. Oversee procurement and inventory.';
   case 'PURCHASING_OFFICER':return 'Welcome back. Track purchase orders and supplier commitments.';
   case 'APPROVER':return 'Welcome back. Review pending orders and decisions.';
   case 'WAREHOUSE_OFFICER':return 'Welcome back. Track incoming deliveries and stock levels.';
   default:return 'Welcome back. Explore your workspace.';
  }
 });
 readonly quickActions=computed(()=>{
  switch(this.auth.role()){
   case 'DEMO_VIEWER':return [{title:'Explore purchase orders',description:'Review sample orders at different lifecycle stages.',path:'purchase-orders'},{title:'Inspect deliveries',description:'View partial and full receipt history.',path:'deliveries'},{title:'View reports',description:'Explore live SQL aggregates and CSV export.',path:'reporting'}];
   case 'ADMIN':return [{title:'Manage employees',description:'Control who can access the system.',path:'employees'},{title:'Review orders',description:'Approve or reject submitted orders.',path:'approvals'},{title:'Receive deliveries',description:'Record goods arriving from suppliers.',path:'deliveries'}];
   case 'PURCHASING_OFFICER':return [{title:'Prepare purchase orders',description:'Choose suppliers, add products and submit for review.',path:'purchase-orders'},{title:'Browse suppliers',description:'Find supplier contact details.',path:'suppliers'}];
   case 'APPROVER':return [{title:'Review pending orders',description:'Approve or reject orders submitted by another employee.',path:'approvals'},{title:'View order history',description:'Check the current status of any order.',path:'purchase-orders'}];
   case 'WAREHOUSE_OFFICER':return [{title:'Receive deliveries',description:'Record the actual quantities that arrived.',path:'deliveries'},{title:'Check inventory',description:'See available stock and receipt history.',path:'inventory'}];
   default:return [];
  }
 });
 readonly visibleMetrics=computed(()=>{
  switch(this.auth.role()){
   case 'DEMO_VIEWER':return [metrics.orders,metrics.approvals,metrics.deliveries,metrics.completed,metrics.inventory,metrics.value,metrics.units,metrics.empty];
   case 'ADMIN':return [metrics.employees,metrics.orders,metrics.approvals,metrics.inventory,metrics.deliveries,metrics.value,metrics.units,metrics.empty];
   case 'PURCHASING_OFFICER':return [metrics.drafts,metrics.orders,metrics.deliveries,metrics.approvals,metrics.value];
   case 'APPROVER':return [metrics.approvals,metrics.orders,metrics.approved,metrics.rejected];
   case 'WAREHOUSE_OFFICER':return [metrics.deliveries,metrics.inventory,metrics.partial,metrics.completed,metrics.receipts,metrics.units,metrics.empty];
   default:return [];
  }
 });
 constructor(){this.load();}
 load(){
  if(this.loading())return;
  this.loading.set(true);this.error.set('');
  this.api.dashboard().pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.loading.set(false))).subscribe({
   next:data=>this.data.set(data),error:err=>{this.data.set(null);this.error.set(toApiProblem(err).detail);}
  });
 }
 label(value:string){return value.toLowerCase().replaceAll('_',' ');}
 activityLabel(type:string){return ({SUBMITTED:'Order submitted',APPROVED:'Order approved',REJECTED:'Order rejected',RECEIVED:'Delivery recorded'} as Record<string,string>)[type]??this.label(type);}
}
