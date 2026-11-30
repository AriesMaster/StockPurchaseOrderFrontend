import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout } from 'rxjs';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { Breadcrumbs } from '../../shared/components/breadcrumbs/breadcrumbs';
import { toApiProblem } from '../../core/api-problem';
import { ReceivingService, Balance, Movement, Page } from './receiving.service';

@Component({
 selector:'app-inventory',imports:[DatePipe,PageHeader,Breadcrumbs],
 templateUrl:'./inventory.html',styleUrls:['../purchase-orders/purchase-order-directory.scss','./receiving.scss']
})
export class Inventory {
 private readonly api=inject(ReceivingService);
 private readonly destroy=inject(DestroyRef);
 readonly page=signal<Page<Balance>|null>(null);
 readonly selected=signal<Balance|null>(null);
 readonly movements=signal<Page<Movement>|null>(null);
 readonly loading=signal(false);
 readonly movementLoading=signal(false);
 readonly error=signal('');
 readonly movementError=signal('');
 readonly search=signal('');
 constructor(){this.load(0);}
 find(value:string){if(this.loading())return;this.search.set(value.trim());this.load(0);}
 load(number:number){
  if(this.loading()||number<0)return;
  this.loading.set(true);this.error.set('');
  this.api.inventory(number,10,this.search()).pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.loading.set(false))).subscribe({
   next:data=>this.page.set(data),error:err=>{this.page.set(null);this.error.set(toApiProblem(err).detail);}
  });
 }
 view(balance:Balance){
  if(this.movementLoading())return;
  this.selected.set(balance);this.movements.set(null);this.loadMovements(0);
 }
 close(){if(!this.movementLoading()){this.selected.set(null);this.movements.set(null);}}
 loadMovements(number:number){
  const sku=this.selected()?.sku;if(!sku||this.movementLoading()||number<0)return;
  this.movementLoading.set(true);this.movementError.set('');
  this.api.movements(sku,number).pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.movementLoading.set(false))).subscribe({
   next:data=>this.movements.set(data),error:err=>{this.movements.set(null);this.movementError.set(toApiProblem(err).detail);}
  });
 }
}
