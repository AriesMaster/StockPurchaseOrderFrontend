import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { switchMap } from 'rxjs';
import { PurchaseOrderStatus } from '../purchase-orders/models/purchase-order.models';

export interface Page<T>{content:T[];number:number;size:number;totalElements:number;totalPages:number;}
export interface ReceiptRequest {idempotencyKey:string;lines:{sku:string;quantity:number}[];}
export interface Receipt {id:number;purchaseOrderId:number;recordedBy:number|null;recordedAt:string;orderStatusAfter:PurchaseOrderStatus;lines:{sku:string;quantity:number;outstandingQuantityAfter:number}[];}
export interface Balance {sku:string;productName:string;active:boolean;quantityOnHand:number;}
export interface Movement {id:number;receiptId:number;purchaseOrderId:number;quantityChange:number;recordedAt:string;recordedBy:number|null;}
@Injectable({providedIn:'root'})
export class ReceivingService {
 private readonly http=inject(HttpClient);
 receive(orderId:number,body:ReceiptRequest){
  return this.http.get<void>('/api/auth/csrf').pipe(switchMap(()=>this.http.post<Receipt>('/api/purchase-orders/'+orderId+'/receipts',body)));
 }
 history(orderId:number,page=0,size=10){
  return this.http.get<Page<Receipt>>('/api/purchase-orders/'+orderId+'/receipts',{params:{page,size}});
 }
 inventory(page=0,size=10,search=''){
  return this.http.get<Page<Balance>>('/api/inventory',{params:{page,size,search}});
 }
 movements(sku:string,page=0,size=10){
  return this.http.get<Page<Movement>>('/api/inventory/'+encodeURIComponent(sku)+'/movements',{params:{page,size}});
 }
}
