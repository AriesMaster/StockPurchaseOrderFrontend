import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach,beforeEach,describe,expect,it } from 'vitest';
import { ReceivingService } from './receiving.service';

describe('ReceivingService',()=>{
 let api:ReceivingService;let http:HttpTestingController;
 beforeEach(()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});api=TestBed.inject(ReceivingService);http=TestBed.inject(HttpTestingController);});
 afterEach(()=>http.verify());
 it('sends receipt key and quantities only after CSRF',()=>{
  const body={idempotencyKey:'stable-key',lines:[{sku:'PAINT',quantity:2}]};
  api.receive(4,body).subscribe();
  http.expectNone(r=>r.method==='POST');
  http.expectOne('/api/auth/csrf').flush(null,{status:204,statusText:'No Content'});
  const req=http.expectOne('/api/purchase-orders/4/receipts');expect(req.request.method).toBe('POST');expect(req.request.body).toEqual(body);req.flush({});
 });
 it('does not record a receipt if CSRF fails',()=>{
  api.receive(4,{idempotencyKey:'key',lines:[{sku:'PAINT',quantity:2}]}).subscribe({error:err=>expect(err.status).toBe(503)});
  http.expectOne('/api/auth/csrf').flush(null,{status:503,statusText:'Unavailable'});http.expectNone(r=>r.method==='POST');
 });
 it('paginates receipt history',()=>{
  api.history(4,1).subscribe();const req=http.expectOne(r=>r.url==='/api/purchase-orders/4/receipts');expect(req.request.params.get('page')).toBe('1');req.flush({});
 });
 it('searches inventory',()=>{
  api.inventory(0,10,'PAINT').subscribe();const req=http.expectOne(r=>r.url==='/api/inventory');expect(req.request.params.get('search')).toBe('PAINT');req.flush({});
 });
 it('loads product movement history',()=>{
  api.movements('PAINT',1).subscribe();const req=http.expectOne(r=>r.url==='/api/inventory/PAINT/movements');expect(req.request.params.get('page')).toBe('1');req.flush({});
 });
});
