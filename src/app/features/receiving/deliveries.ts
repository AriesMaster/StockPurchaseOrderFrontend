import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout } from 'rxjs';
import { PurchaseOrderService } from '../purchase-orders/services/purchase-order.service';
import { PurchaseOrder, PurchaseOrderPage, PurchaseOrderStatus } from '../purchase-orders/models/purchase-order.models';
import { AuthStore } from '../../core/auth/services/auth.store';
import { toApiProblem } from '../../core/api-problem';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { Breadcrumbs } from '../../shared/components/breadcrumbs/breadcrumbs';
import { ReceivingService, Receipt, ReceiptRequest, Page } from './receiving.service';

@Component({
 selector:'app-deliveries',imports:[DatePipe,PageHeader,Breadcrumbs],
 templateUrl:'./deliveries.html',styleUrls:['../purchase-orders/purchase-order-directory.scss','./receiving.scss']
})
export class Deliveries {
 private readonly auth=inject(AuthStore);
 private readonly orders=inject(PurchaseOrderService);
 private readonly api=inject(ReceivingService);
 private readonly destroy=inject(DestroyRef);
 readonly statuses:PurchaseOrderStatus[]=['APPROVED','PARTIALLY_RECEIVED','RECEIVED'];
 readonly status=signal<PurchaseOrderStatus>('APPROVED');
 readonly page=signal<PurchaseOrderPage|null>(null);
 readonly order=signal<PurchaseOrder|null>(null);
 readonly history=signal<Page<Receipt>|null>(null);
 readonly quantities=signal<Record<string,number>>({});
 readonly pending=signal<ReceiptRequest|null>(null);
 readonly loading=signal(false);
 readonly detailLoading=signal(false);
 readonly historyLoading=signal(false);
 readonly saving=signal(false);
 readonly confirming=signal(false);
 readonly error=signal('');
 readonly historyError=signal('');
 readonly notice=signal('');
 readonly isDemo=this.auth.isDemo;
 readonly canReceive=computed(()=>['ADMIN','WAREHOUSE_OFFICER'].some(r=>r===this.auth.role())&&['APPROVED','PARTIALLY_RECEIVED'].some(s=>s===this.order()?.status));
 readonly valid=computed(()=>{
  const order=this.order(),q=this.quantities();
  return !!order&&this.canReceive()&&order.lines.some(line=>(q[line.sku]??0)>0)&&order.lines.every(line=>{
   const value=q[line.sku]??0;return Number.isInteger(value)&&value>=0&&value<=line.outstandingQuantity;
  });
 });
 constructor(){this.load(0);}
 label(value:string){return value.toLowerCase().replaceAll('_',' ');}
 load(page:number){
  if(this.loading()||page<0)return;
  this.loading.set(true);
  this.orders.list(page,10,this.status()).pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.loading.set(false))).subscribe({
   next:data=>this.page.set(data),error:err=>{this.page.set(null);this.error.set(toApiProblem(err).detail);}
  });
 }
 filter(value:string){
  if(this.loading()||this.saving())return;
  const selected=this.statuses.find(s=>s===value);if(!selected)return;
  this.status.set(selected);this.load(0);
 }
 private storageKey(id:number){return 'stockflow:receipt:'+this.auth.user()?.id+':'+id;}
 private restore(id:number):ReceiptRequest|null{
  try{const raw=sessionStorage.getItem(this.storageKey(id));return raw?JSON.parse(raw) as ReceiptRequest:null;}catch{return null;}
 }
 private remember(id:number,request:ReceiptRequest|null){
  try{if(request)sessionStorage.setItem(this.storageKey(id),JSON.stringify(request));else sessionStorage.removeItem(this.storageKey(id));}catch{/* In-memory retry still available. */}
 }
 view(id:number){
  if(this.saving()||this.detailLoading()||this.historyLoading())return;
  this.error.set('');this.notice.set('');this.order.set(null);this.history.set(null);this.confirming.set(false);this.pending.set(null);this.quantities.set({});
  this.fetchOrder(id,true);
 }
 private fetchOrder(id:number,restore:boolean){
  this.detailLoading.set(true);
  this.orders.get(id).pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.detailLoading.set(false))).subscribe({
   next:order=>{
    this.order.set(order);
    if(restore&&!this.isDemo()){const pending=this.restore(id);this.pending.set(pending);if(pending)this.quantities.set(Object.fromEntries(pending.lines.map(l=>[l.sku,l.quantity])));}
    this.loadHistory(0);
   },error:err=>this.error.set(toApiProblem(err).detail)
  });
 }
 close(){
  if(this.saving()||this.detailLoading()||this.historyLoading())return;
  this.order.set(null);this.history.set(null);this.pending.set(null);this.confirming.set(false);this.error.set('');
 }
 loadHistory(page:number){
  const id=this.order()?.id;if(id===undefined||this.historyLoading()||page<0)return;
  this.historyLoading.set(true);this.historyError.set('');
  this.api.history(id,page).pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.historyLoading.set(false))).subscribe({
   next:value=>this.history.set(value),error:err=>{this.history.set(null);this.historyError.set(toApiProblem(err).detail);}
  });
 }
 changeQuantity(sku:string,value:number){
  if(this.saving()||this.pending()||this.confirming())return;
  this.quantities.update(q=>({...q,[sku]:value}));
 }
 fillOutstanding(){
  if(this.saving()||this.pending()||this.confirming()||!this.canReceive())return;
  this.quantities.set(Object.fromEntries(this.order()!.lines.map(line=>[line.sku,line.outstandingQuantity])));
 }
 begin(){if(this.valid()&&!this.saving()&&!this.pending())this.confirming.set(true);}
 receive(){
  const order=this.order();
  if(!order||this.saving()||this.detailLoading()||this.historyLoading()||!['ADMIN','WAREHOUSE_OFFICER'].some(r=>r===this.auth.role()))return;
  if(!this.pending()&&(!this.confirming()||!this.valid()))return;
  const request=this.pending()??{idempotencyKey:crypto.randomUUID(),lines:order.lines.filter(l=>(this.quantities()[l.sku]??0)>0).map(l=>({sku:l.sku,quantity:this.quantities()[l.sku]}))};
  this.pending.set(request);this.remember(order.id,request);
  this.saving.set(true);this.error.set('');this.notice.set('');
  this.api.receive(order.id,request).pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.saving.set(false))).subscribe({
   next:receipt=>{
    this.remember(order.id,null);this.pending.set(null);this.quantities.set({});this.confirming.set(false);
    // Disable further receiving until the authoritative order is reloaded.
    this.order.set(null);this.history.set(null);
    this.notice.set('Receipt #'+receipt.id+' recorded. Stock balances updated.');
    this.fetchOrder(order.id,false);this.load(0);
   },
   error:err=>{
    const problem=toApiProblem(err);
    if([400,403,404,409,422].includes(problem.status)){
     this.remember(order.id,null);this.pending.set(null);this.confirming.set(false);this.order.set(null);this.history.set(null);
     this.error.set(problem.detail+' Review the latest outstanding quantities before submitting again.');
     this.fetchOrder(order.id,false);
    }else{
     this.confirming.set(false);
     this.error.set('Receipt outcome could not be confirmed. Retry the same saved receipt to avoid duplicate stock changes.');
    }
   }
  });
 }
}
