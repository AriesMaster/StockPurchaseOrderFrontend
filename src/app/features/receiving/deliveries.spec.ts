import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach,describe,expect,it } from 'vitest';
import { AuthStore } from '../../core/auth/services/auth.store';
import { PurchaseOrder } from '../purchase-orders/models/purchase-order.models';
import { Deliveries } from './deliveries';

describe('Goods receiving workspace',()=>{
 const order:PurchaseOrder={id:4,supplierId:1,supplierName:'Hardware',status:'APPROVED',createdAt:'2026-01-01T00:00:00Z',lines:[{sku:'PAINT',productName:'Paint',orderedQuantity:5,receivedQuantity:0,outstandingQuantity:5,unitPrice:10,lineTotal:50}],total:50,submittedBy:2,submittedAt:null,decidedBy:3,decidedAt:null,rejectionReason:null};
 let http:HttpTestingController;
 const page={content:[],number:0,size:10,totalElements:0,totalPages:0};
 function setup(){
  TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});
  TestBed.inject(AuthStore).setSession({accessToken:'test',user:{id:1,email:'warehouse@example.test',role:'WAREHOUSE_OFFICER'}});
  http=TestBed.inject(HttpTestingController);
  const component=TestBed.createComponent(Deliveries).componentInstance;
  http.expectOne(r=>r.url==='/api/purchase-orders'&&r.params.get('status')==='APPROVED').flush(page);
  component.order.set(order);
  return component;
 }
 afterEach(()=>{http?.verify();sessionStorage.removeItem('stockflow:receipt:1:4');});
 it('validates whole units against outstanding quantity',()=>{
  const component=setup();expect(component.valid()).toBe(false);
  component.changeQuantity('PAINT',6);expect(component.valid()).toBe(false);
  component.changeQuantity('PAINT',1.5);expect(component.valid()).toBe(false);
  component.fillOutstanding();expect(component.quantities()['PAINT']).toBe(5);expect(component.valid()).toBe(true);
 });
 it('retries an uncertain receipt with the same key and payload',()=>{
  const component=setup();component.changeQuantity('PAINT',2);component.begin();component.receive();
  http.expectOne('/api/auth/csrf').flush(null,{status:204,statusText:'No Content'});
  const first=http.expectOne('/api/purchase-orders/4/receipts');const request=first.request.body;
  first.flush(null,{status:503,statusText:'Unavailable'});
  expect(component.pending()).toEqual(request);
  component.changeQuantity('PAINT',3);expect(component.quantities()['PAINT']).toBe(2);
  component.receive();http.expectOne('/api/auth/csrf').flush(null,{status:204,statusText:'No Content'});
  const second=http.expectOne('/api/purchase-orders/4/receipts');expect(second.request.body).toEqual(request);
  second.flush({id:5,orderStatusAfter:'PARTIALLY_RECEIVED'});
  http.expectOne('/api/purchase-orders/4').flush({...order,status:'PARTIALLY_RECEIVED',lines:[{...order.lines[0],receivedQuantity:2,outstandingQuantity:3}]});
  http.expectOne(r=>r.url==='/api/purchase-orders/4/receipts'&&r.method==='GET').flush(page);
  http.expectOne(r=>r.url==='/api/purchase-orders').flush(page);
  expect(component.pending()).toBeNull();expect(component.order()?.status).toBe('PARTIALLY_RECEIVED');
 });
});
