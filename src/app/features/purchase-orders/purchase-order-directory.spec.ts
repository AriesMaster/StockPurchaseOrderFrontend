import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthStore } from '../../core/auth/services/auth.store';
import { Role } from '../../core/auth/models/auth.models';
import { PurchaseOrderDirectory } from './purchase-order-directory';
import { PurchaseOrder } from './models/purchase-order.models';

describe('Purchase order approval workspace',()=>{
 const pending:PurchaseOrder={id:3,supplierId:1,supplierName:'Hardware',status:'PENDING_APPROVAL',createdAt:'2026-01-01T00:00:00Z',lines:[],total:100,submittedBy:2,submittedAt:'2026-01-01T00:00:00Z',decidedBy:null,decidedAt:null,rejectionReason:null};
 let http:HttpTestingController;
 function setup(role:Role,id:number,queue=false){
  TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),{provide:ActivatedRoute,useValue:{snapshot:{data:{approvalQueue:queue}}}}]});
  TestBed.inject(AuthStore).setSession({accessToken:'test',user:{id,email:'employee@example.test',role}});
  http=TestBed.inject(HttpTestingController);
  const fixture=TestBed.createComponent(PurchaseOrderDirectory);
  const req=http.expectOne(r=>r.url==='/api/purchase-orders');
  expect(req.request.params.get('status')).toBe(queue?'PENDING_APPROVAL':null);
  req.flush({content:[pending],number:0,size:10,totalElements:1,totalPages:1});
  fixture.componentInstance.detail.set(pending);
  return fixture.componentInstance;
 }
 afterEach(()=>http?.verify());
 it('opens the pending queue without draft creation actions',()=>{
  const component=setup('APPROVER',1,true);
  expect(component.canCreate()).toBe(false);
  expect(component.canDecideOrder(pending)).toBe(true);
  expect(component.statuses).toContain('RECEIVED');
  expect(component.statuses).toContain('PARTIALLY_RECEIVED');
  expect(component.canDecideOrder({...pending,status:'RECEIVED'})).toBe(false);
 });
 it('prevents an administrator from deciding their own submission',()=>{
  const component=setup('ADMIN',2,true);
  expect(component.canDecideOrder(pending)).toBe(false);
  component.beginAction(pending,'approve');
  expect(component.confirmingAction()).toBeNull();
 });
 it('prevents a purchasing officer from deciding orders',()=>{
  const component=setup('PURCHASING_OFFICER',1);
  expect(component.canDecideOrder(pending)).toBe(false);
 });
 it('requires a nonblank rejection reason and refreshes the queue after rejection',()=>{
  const component=setup('APPROVER',1,true);
  component.beginAction(pending,'reject');component.rejectionReason.set('  ');component.confirmAction(pending);
  http.expectNone('/api/auth/csrf');
  component.rejectionReason.set(' Budget exceeded ');component.confirmAction(pending);
  http.expectOne('/api/auth/csrf').flush(null,{status:204,statusText:'No Content'});
  const req=http.expectOne('/api/purchase-orders/3/reject');
  expect(req.request.body).toEqual({reason:'Budget exceeded'});
  req.flush({...pending,status:'REJECTED',decidedBy:1,rejectionReason:'Budget exceeded'});
  http.expectOne(r=>r.url==='/api/purchase-orders'&&r.params.get('status')==='PENDING_APPROVAL').flush({content:[],number:0,size:10,totalElements:0,totalPages:0});
  expect(component.detail()?.status).toBe('REJECTED');
  expect(component.confirmingAction()).toBeNull();
 });
});
