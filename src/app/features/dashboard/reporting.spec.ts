import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController,provideHttpClientTesting } from '@angular/common/http/testing';
import { describe,it,expect,afterEach } from 'vitest';
import { Reporting } from './reporting';
import { ProcurementData,procurementCsv,statusCsv,csvCell } from './reporting.service';

const report:ProcurementData={from:'2026-11-01',to:'2026-11-29',orders:2,deliveries:1,outstandingUnits:3,committedValue:50,receivedValue:20,outstandingValue:30,receiptsInPeriod:1,statuses:[{status:'PARTIALLY_RECEIVED',count:1}],suppliers:[{supplierId:1,supplierName:'=SUM(1,2)',orders:2,committedValue:50,receivedValue:20,outstandingValue:30}]};
describe('Reporting workspace',()=>{
 let http:HttpTestingController;
 function setup(){
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]});
  http=TestBed.inject(HttpTestingController);
  const fixture=TestBed.createComponent(Reporting);
  http.expectOne(r=>r.url==='/api/reporting/procurement').flush(report);
  http.expectOne('/api/reporting/dashboard').flush({inventory:30,outOfStock:29,unitsOnHand:2});
  return fixture;
 }
 afterEach(()=>http?.verify());
 it('filters reports by date and renders totals',()=>{
  const fixture=setup(),component=fixture.componentInstance;
  component.from.set('2026-11-01');component.to.set('2026-11-29');component.load();
  const req=http.expectOne(r=>r.url==='/api/reporting/procurement');
  expect(req.request.params.get('from')).toBe('2026-11-01');expect(req.request.params.get('to')).toBe('2026-11-29');
  req.flush(report);fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Outstanding order value');expect(fixture.nativeElement.textContent).toContain('R30.00');
 });
 it('rejects reversed and oversized date ranges without a request',()=>{
  const component=setup().componentInstance;component.from.set('2026-11-30');component.to.set('2026-11-29');component.load();expect(component.error()).toContain('valid date range');
  component.from.set('2024-01-01');component.load();http.expectNone(r=>r.url==='/api/reporting/procurement');
 });
});
describe('CSV export serialization',()=>{
 it('escapes quotes and neutralizes spreadsheet formulas',()=>{
  expect(csvCell('A "quoted" name')).toBe('"A ""quoted"" name"');
  expect(csvCell('=2+2')).toBe('"\'=2+2"');
  expect(csvCell('  @SUM(1)')).toBe('"\'  @SUM(1)"');
  expect(procurementCsv(report)).toContain('"\'=SUM(1,2)"');
  expect(statusCsv(report)).toContain('"PARTIALLY_RECEIVED","1"');
 });
});
