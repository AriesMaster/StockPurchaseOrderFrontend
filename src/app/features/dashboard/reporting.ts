import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout } from 'rxjs';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { Breadcrumbs } from '../../shared/components/breadcrumbs/breadcrumbs';
import { toApiProblem } from '../../core/api-problem';
import { DashboardData, ProcurementData, ReportingService, procurementCsv, statusCsv } from './reporting.service';

function businessToday():string {
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Johannesburg',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 return ['year','month','day'].map(type=>parts.find(p=>p.type===type)!.value).join('-');
}
function initialFrom():string {const d=new Date(businessToday()+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-29);return d.toISOString().slice(0,10);}
@Component({
 selector:'app-reporting',
 imports:[PageHeader,Breadcrumbs,CurrencyPipe,DecimalPipe,RouterLink],
 templateUrl:'./reporting.html',styleUrl:'./reporting.scss'
})
export class Reporting {
 private readonly api=inject(ReportingService);
 private readonly destroy=inject(DestroyRef);
 readonly from=signal(initialFrom());
 readonly to=signal(businessToday());
 readonly data=signal<ProcurementData|null>(null);
 readonly inventory=signal<DashboardData|null>(null);
 readonly loading=signal(false);
 readonly inventoryLoading=signal(false);
 readonly error=signal('');
 readonly inventoryError=signal('');
 constructor(){this.load();this.loadInventory();}
 label(value:string){return value.toLowerCase().replaceAll('_',' ');}
 load(){
  if(this.loading())return;
  const from=this.from(),to=this.to(),days=(Date.parse(to)-Date.parse(from))/86400000;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||!Number.isFinite(days)||days<0||days>365||from<'2000-01-01'||to>'2100-12-31'){
   this.error.set('Choose a valid date range of at most 366 days.');return;
  }
  this.loading.set(true);this.error.set('');this.data.set(null);
  this.api.procurement(from,to).pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.loading.set(false))).subscribe({
   next:data=>this.data.set(data),error:err=>this.error.set(toApiProblem(err).detail)
  });
 }
 loadInventory(){
  if(this.inventoryLoading())return;
  this.inventoryLoading.set(true);this.inventoryError.set('');
  this.api.dashboard().pipe(timeout(30000),takeUntilDestroyed(this.destroy),finalize(()=>this.inventoryLoading.set(false))).subscribe({
   next:data=>this.inventory.set(data),error:err=>{this.inventory.set(null);this.inventoryError.set(toApiProblem(err).detail);}
  });
 }
 export(type:'supplier'|'status'){
  const data=this.data();if(!data||this.loading())return;
  const csv=type==='supplier'?procurementCsv(data):statusCsv(data);
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='stockflow-'+type+'-'+data.from+'-'+data.to+'.csv';
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
}
