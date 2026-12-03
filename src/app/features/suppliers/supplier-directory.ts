import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout, Observable, Subscription } from 'rxjs';
import { AuthStore } from '../../core/auth/services/auth.store';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { Breadcrumbs } from '../../shared/components/breadcrumbs/breadcrumbs';
import { ConfirmationDialog, ConfirmationData } from '../../shared/components/confirmation-dialog/confirmation-dialog';
import { SupplierService } from './services/supplier.service';
import { Supplier, SupplierPage } from './models/supplier.models';
@Component({
 selector:'app-supplier-directory',
 imports:[ReactiveFormsModule,MatDialogModule,PageHeader,Breadcrumbs],
 templateUrl: './supplier-directory.html',
 styleUrl: './supplier-directory.scss'
})
export class SupplierDirectory {
 readonly auth=inject(AuthStore);
 private readonly api=inject(SupplierService);
 private readonly fb=inject(FormBuilder);
 private readonly destroy=inject(DestroyRef);
 private readonly dialog=inject(MatDialog);
 readonly page=signal<SupplierPage|null>(null);
 readonly loading=signal(false);
 readonly saving=signal(false);
 readonly error=signal('');
 readonly notice=signal('');
 readonly formOpen=signal(false);
 readonly editing=signal<Supplier|null>(null);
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
 name:['',[Validators.required,Validators.maxLength(150),Validators.pattern(/.*\S.*/s)]],
 contactName:['',Validators.maxLength(150)],email:['',[Validators.email,Validators.maxLength(254)]],
 phone:['',Validators.maxLength(30)],address:['',Validators.maxLength(500)]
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
 next:data=>this.page.set(data),error:()=>{this.page.set(null);this.error.set('Unable to load suppliers. Please retry.');}
 });
 }
 openForm(s:Supplier|null){
 if(this.auth.role()!=='ADMIN'||this.busy())return;
 this.editing.set(s);this.error.set('');this.notice.set('');
 this.form.reset({name:s?.name??'',contactName:s?.contactName??'',email:s?.email??'',phone:s?.phone??'',address:s?.address??''});
 this.formOpen.set(true);
 }
 save(){
 if(this.auth.role()!=='ADMIN'||this.busy()||!this.formOpen())return;
 this.form.markAllAsTouched();if(this.form.invalid)return;
 const raw=this.form.getRawValue();
 const request={name:raw.name.trim(),contactName:raw.contactName.trim(),email:raw.email.trim(),phone:raw.phone.trim(),address:raw.address.trim()};
 const s=this.editing();
 this.mutate(s?this.api.update(s.id,request):this.api.create(request),s?'Supplier updated.':'Supplier created.',true);
 }
 requestStatus(s:Supplier){
 if(this.auth.role()!=='ADMIN'||this.busy()||this.formOpen())return;
 const action=s.active?'Deactivate':'Reactivate';
 this.dialog.open<ConfirmationDialog,ConfirmationData,boolean>(ConfirmationDialog,{data:{title:action+' supplier?',description:action+' '+s.name+'? The supplier record will be retained.',confirmLabel:action},width:'440px',maxWidth:'92vw',autoFocus:'first-tabbable',restoreFocus:true}).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(ok=>{
 if(ok===true && this.auth.role()==='ADMIN'&&!this.busy())this.mutate(this.api.changeStatus(s.id,!s.active),s.active?'Supplier deactivated.':'Supplier reactivated.',false);
 });
 }
 private mutate(request:Observable<Supplier>,message:string,close:boolean){
 this.saving.set(true);this.error.set('');this.notice.set('');
 request.pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.saving.set(false))).subscribe({
 next:()=>{if(close){this.formOpen.set(false);this.form.reset();}this.notice.set(message);this.load(close?0:this.page()?.number??0);},
 error:()=>this.error.set('Unable to confirm supplier change. Refresh before retrying.')
 });
 }
}
