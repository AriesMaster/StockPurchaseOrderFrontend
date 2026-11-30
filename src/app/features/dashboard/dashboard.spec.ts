import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe,it,expect,afterEach } from 'vitest';
import { Dashboard } from './dashboard';
import { AuthStore } from '../../core/auth/services/auth.store';
import { Role } from '../../core/auth/models/auth.models';
import { DashboardData } from './reporting.service';

export const dashboardFixture:DashboardData={orders:4,drafts:1,approvals:1,approved:1,rejected:1,deliveries:1,partial:0,completed:0,inventory:30,unitsOnHand:0,outOfStock:30,receipts:0,employees:5,committedValue:65,statuses:[{status:'APPROVED',count:1}],activity:[{type:'APPROVED',orderId:4,supplierName:'Timber',occurredAt:'2026-11-28T12:00:00Z',employeeId:4}]};

describe('Role-specific dashboard',()=>{
 let http:HttpTestingController;
 function setup(role:Role){
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]});
  TestBed.inject(AuthStore).setSession({accessToken:'test-only',user:{id:1,email:'employee@example.test',role}});
  http=TestBed.inject(HttpTestingController);return TestBed.createComponent(Dashboard);
 }
 afterEach(()=>http.verify());
 const cases:{role:Role;heading:string;metrics:string[]}[]=[
  {role:'ADMIN',heading:'Administration overview',metrics:['Employees','Purchase orders','Pending approvals','Active products','Outstanding deliveries','Committed order value','Units on hand','Out of stock']},
  {role:'PURCHASING_OFFICER',heading:'Purchasing overview',metrics:['Draft orders','Purchase orders','Outstanding deliveries','Pending approvals','Committed order value']},
  {role:'APPROVER',heading:'Approvals overview',metrics:['Pending approvals','Purchase orders','Awaiting first delivery','Rejected orders']},
  {role:'WAREHOUSE_OFFICER',heading:'Warehouse overview',metrics:['Outstanding deliveries','Active products','Partially received','Completed orders','Recorded receipts','Units on hand','Out of stock']}
 ];
 for(const entry of cases)it('shows live metrics for '+entry.role,()=>{
  const fixture=setup(entry.role);
  http.expectOne('/api/reporting/dashboard').flush({...dashboardFixture,employees:entry.role==='ADMIN'?5:null});
  fixture.detectChanges();const root:HTMLElement=fixture.nativeElement;
  expect(root.querySelector('h1')?.textContent).toBe(entry.heading);
  expect(Array.from(root.querySelectorAll('article h2')).map(h=>h.textContent?.trim())).toEqual(entry.metrics);
  expect(root.querySelectorAll('app-info-tooltip').length).toBe(entry.metrics.length);
  expect(root.textContent).toContain('Order approved');
  expect(root.textContent).toContain('Employee #4');
  expect(root.querySelectorAll('.action-link').length).toBeGreaterThan(0);
  expect(root.querySelector('.bar')?.getAttribute('data-status')).toBe('APPROVED');
  expect(root.textContent).not.toContain('Data not available yet');
 });
 it('shows an error instead of fabricated zeros and retries',()=>{
  const fixture=setup('ADMIN');http.expectOne('/api/reporting/dashboard').flush({detail:'Unavailable'},{status:503,statusText:'Unavailable'});
  fixture.detectChanges();expect(fixture.componentInstance.data()).toBeNull();expect(fixture.nativeElement.textContent).toContain('Unavailable');
  fixture.componentInstance.load();http.expectOne('/api/reporting/dashboard').flush(dashboardFixture);
  expect(fixture.componentInstance.data()?.orders).toBe(4);
 });
});
