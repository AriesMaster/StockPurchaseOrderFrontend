import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface StatusCount {status:string;count:number;}
export interface Activity {type:string;orderId:number;supplierName:string;occurredAt:string;employeeId:number|null;}
export interface DashboardData {
 orders:number;drafts:number;approvals:number;approved:number;rejected:number;deliveries:number;partial:number;completed:number;
 inventory:number;unitsOnHand:number;outOfStock:number;receipts:number;employees:number|null;committedValue:number;
 statuses:StatusCount[];activity:Activity[];
}
export interface SupplierTotal {supplierId:number;supplierName:string;orders:number;committedValue:number;receivedValue:number;outstandingValue:number;}
export interface ProcurementData {from:string;to:string;orders:number;deliveries:number;outstandingUnits:number;committedValue:number;receivedValue:number;outstandingValue:number;receiptsInPeriod:number;statuses:StatusCount[];suppliers:SupplierTotal[];}
@Injectable({providedIn:'root'})
export class ReportingService {
 private readonly http=inject(HttpClient);
 dashboard(){return this.http.get<DashboardData>('/api/reporting/dashboard');}
 procurement(from:string,to:string){return this.http.get<ProcurementData>('/api/reporting/procurement',{params:{from,to}});}
}

// Quote every cell and neutralize formula-like text before exporting to spreadsheets.
export function csvCell(value:string|number):string {
 let raw=String(value);
 if(typeof value==='string'&&/^[\s\uFEFF]*[=+\-@\t\r\n]|^[\t\r\n]/.test(raw))raw="'"+raw;
 return '"'+raw.replaceAll('"','""')+'"';
}
export function procurementCsv(data:ProcurementData):string {
 const rows:(string|number)[][]=[
  ['From','To','Supplier ID','Supplier','Orders','Committed value (ZAR)','Received value (ZAR)','Outstanding value (ZAR)'],
  ...data.suppliers.map(s=>[data.from,data.to,s.supplierId,s.supplierName,s.orders,s.committedValue,s.receivedValue,s.outstandingValue])
 ];
 return rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
export function statusCsv(data:ProcurementData):string {
 return [['From','To','Status','Orders'],...data.statuses.map(s=>[data.from,data.to,s.status,s.count])].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
