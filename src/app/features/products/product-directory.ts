import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout, Observable, Subscription } from 'rxjs';
import { AuthStore } from '../../core/auth/services/auth.store';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { Breadcrumbs } from '../../shared/components/breadcrumbs/breadcrumbs';
import { ConfirmationDialog, ConfirmationData } from '../../shared/components/confirmation-dialog/confirmation-dialog';
import { ProductService } from './services/product.service';
import { Product, ProductPage } from './models/product.models';

@Component({
 selector: 'app-product-directory',
 imports: [ReactiveFormsModule, MatDialogModule, CurrencyPipe, PageHeader, Breadcrumbs],
 templateUrl: './product-directory.html',
 styleUrl: './product-directory.scss'
})
export class ProductDirectory {
 readonly auth=inject(AuthStore);
 private readonly api=inject(ProductService);
 private readonly fb=inject(FormBuilder);
 private readonly destroy=inject(DestroyRef);
 private readonly dialog=inject(MatDialog);
 readonly page=signal<ProductPage|null>(null);
 readonly loading=signal(false);
 readonly saving=signal(false);
 readonly error=signal('');
 readonly notice=signal('');
 readonly formOpen=signal(false);
 readonly editing=signal<Product|null>(null);
 readonly query=this.fb.nonNullable.control('',Validators.maxLength(150));
 readonly pageSize=signal(10);
 readonly statusFilter=signal<'all'|'active'|'inactive'>('all');
 private appliedStatus: boolean | undefined;
 changePageSize(value:string){
  if(this.saving())return;
  const size=Number(value);
  if(![10,20,50].includes(size))return;
  this.pageSize.set(size);this.load(0);
 }
 changeStatusFilter(value:string){
  if(this.saving() || !['all','active','inactive'].includes(value))return;
  this.statusFilter.set(value as 'all'|'active'|'inactive');
  this.appliedStatus=value==='all'?undefined:value==='active';this.load(0);
 }
 clearFilters(){
  if(this.saving())return;
  this.query.reset();this.statusFilter.set('all');this.appliedStatus=undefined;this.search();
 }
 private appliedSearch='';
 private listRequest?: Subscription;
 readonly form=this.fb.nonNullable.group({
  sku:['',[Validators.required,Validators.maxLength(80),Validators.pattern(/^[A-Za-z0-9][A-Za-z0-9._-]*$/)]],
  name:['',[Validators.required,Validators.maxLength(150),Validators.pattern(/.*\S.*/s)]],
  unitPrice:['',[Validators.required,Validators.pattern(/^\d{1,10}(\.\d{1,2})?$/)]]
 });
 constructor(){this.load(0);}
 busy(){return this.loading() || this.saving();}
 search(){if(this.saving() || this.query.invalid)return;this.appliedSearch=this.query.value.trim();this.load(0);}
 load(number:number){
  if(number<0)return;
  // Cancel the previous read before setting loading for the replacement.
  this.listRequest?.unsubscribe();
  this.loading.set(true);this.error.set('');
  this.listRequest = (this.appliedStatus===undefined ? this.api.list(number,this.pageSize(),this.appliedSearch) : this.api.list(number,this.pageSize(),this.appliedSearch,this.appliedStatus)).pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.loading.set(false))).subscribe({
   next:data=>this.page.set(data),error:()=>{this.page.set(null);this.error.set('Unable to load products. Please retry.');}
  });
 }
 openForm(product:Product|null){
  if(this.auth.role()!=='ADMIN'||this.busy()||this.formOpen())return;
  this.editing.set(product);this.error.set('');this.notice.set('');
  this.form.reset({sku:product?.sku??'',name:product?.name??'',unitPrice:product?product.unitPrice.toFixed(2):''});
  if(product)this.form.controls.sku.disable();else this.form.controls.sku.enable();
  this.formOpen.set(true);
 }
 save(){
  if(this.auth.role()!=='ADMIN'||this.busy()||!this.formOpen())return;
  this.form.markAllAsTouched();if(this.form.invalid)return;
  const raw=this.form.getRawValue();
  const request={name:raw.name.trim(),unitPrice:Number(raw.unitPrice)};
  const product=this.editing();
  this.mutate(product?this.api.update(product.sku,request):this.api.create({...request,sku:raw.sku}),product?'Product updated.':'Product created.',true,!product);
 }
 requestStatus(product:Product){
  if(this.auth.role()!=='ADMIN'||this.busy()||this.formOpen())return;
  const action=product.active?'Deactivate':'Reactivate';
  this.dialog.open<ConfirmationDialog,ConfirmationData,boolean>(ConfirmationDialog,{data:{title:action+' product?',description:action+' '+product.name+'? The product record will be retained.',confirmLabel:action},width:'440px',maxWidth:'92vw',autoFocus:'first-tabbable',restoreFocus:true}).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(ok=>{
   if(ok===true && this.auth.role()==='ADMIN'&&!this.busy()&&!this.formOpen())this.mutate(this.api.changeStatus(product.sku,!product.active),product.active?'Product deactivated.':'Product reactivated.',false);
  });
 }
 private mutate(request:Observable<Product>,message:string,close:boolean,creating=false){
  this.saving.set(true);this.error.set('');this.notice.set('');
  request.pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.saving.set(false))).subscribe({
   next:()=>{if(close){this.formOpen.set(false);this.form.reset();}this.notice.set(message);this.load(close?0:this.page()?.number??0);},
   error:(err:unknown)=>this.error.set(err instanceof HttpErrorResponse && err.status===409
    ? (creating?'A product with this SKU already exists.':'Product changed concurrently. Close the editor and refresh before retrying.')
    : 'Unable to confirm product change. Refresh before retrying.')
  });
 }
}
