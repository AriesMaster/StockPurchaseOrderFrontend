import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PurchaseOrderService } from './purchase-order.service';

describe('PurchaseOrderService',()=>{
 let api:PurchaseOrderService;
 let http:HttpTestingController;
 beforeEach(()=>{
  TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});
  api=TestBed.inject(PurchaseOrderService);http=TestBed.inject(HttpTestingController);
 });
 afterEach(()=>http.verify());
 function csrf(){
  const req=http.expectOne('/api/auth/csrf');
  expect(req.request.method).toBe('GET');
  http.expectNone(r=>['POST','PUT','PATCH'].includes(r.method));
  req.flush(null,{status:204,statusText:'No Content'});
 }
 it('filters pending orders',()=>{
  api.list(0,10,'PENDING_APPROVAL').subscribe();
  const req=http.expectOne(r=>r.url==='/api/purchase-orders');
  expect(req.request.params.get('status')).toBe('PENDING_APPROVAL');req.flush({});
 });
 it('submits only after CSRF',()=>{
  api.submit(3).subscribe();csrf();
  const req=http.expectOne('/api/purchase-orders/3/submit');
  expect(req.request.method).toBe('PATCH');expect(req.request.body).toBeNull();req.flush({});
 });
 it('approves only after CSRF',()=>{
  api.approve(3).subscribe();csrf();
  const req=http.expectOne('/api/purchase-orders/3/approve');
  expect(req.request.method).toBe('PATCH');req.flush({});
 });
 it('sends rejection reason',()=>{
  api.reject(3,'Budget exceeded').subscribe();csrf();
  const req=http.expectOne('/api/purchase-orders/3/reject');
  expect(req.request.method).toBe('PATCH');expect(req.request.body).toEqual({reason:'Budget exceeded'});req.flush({});
 });
 it('updates draft after CSRF',()=>{
  const body={supplierId:1,lines:[{sku:'PAINT',orderedQuantity:2}]};
  api.update(3,body).subscribe();csrf();
  const req=http.expectOne('/api/purchase-orders/3');
  expect(req.request.method).toBe('PUT');expect(req.request.body).toEqual(body);req.flush({});
 });
 it('cancels draft after CSRF',()=>{
  api.cancel(3).subscribe();csrf();
  const req=http.expectOne('/api/purchase-orders/3/cancel');expect(req.request.method).toBe('PATCH');req.flush({});
 });
 it('does not decide when CSRF fails',()=>{
  api.approve(3).subscribe({error:err=>expect(err.status).toBe(503)});
  http.expectOne('/api/auth/csrf').flush(null,{status:503,statusText:'Unavailable'});
  http.expectNone(r=>r.method==='PATCH');
 });
});
