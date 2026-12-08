import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { describe, it, expect, vi } from 'vitest';
import { DemoAvailabilityService } from '../../../core/auth/services/demo-availability.service';
import { Login, PUBLIC_DEMO_HOST } from './login';
import { AuthStore } from '../../../core/auth/services/auth.store';

describe('Login navigation recovery',()=>{
 it('shows and fills public demo accounts before the status request completes, including on connection failure',()=>{
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting(),{provide:PUBLIC_DEMO_HOST,useValue:true}]});
  const fixture=TestBed.createComponent(Login),http=TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelectorAll('.demo-account')).toHaveLength(4);
  fixture.componentInstance.fillDemo('buyer@stockflow-demo.example');
  expect(fixture.componentInstance.form.controls.email.value).toBe('buyer@stockflow-demo.example');
  http.expectOne('/api/demo/status').flush(null,{status:403,statusText:'Forbidden'});
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelectorAll('.demo-account')).toHaveLength(4);
  expect(fixture.nativeElement.textContent).toContain('Retry connection');
  fixture.componentInstance.retryDemo();
  http.expectOne('/api/demo/status').flush({enabled:false});
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('.demo-accounts')).toBeNull();
  http.verify();
 });
 it('waits through a 195-second demo cold start and submits login only once',async()=>{
  vi.useFakeTimers();
  try {
   TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting(),{provide:PUBLIC_DEMO_HOST,useValue:true}]});
   const fixture=TestBed.createComponent(Login),http=TestBed.inject(HttpTestingController);
   fixture.componentInstance.fillDemo('buyer@stockflow-demo.example');
   fixture.componentInstance.submit();
   fixture.componentInstance.submit();
   for(let i=0;i<39;i++){
    http.expectOne('/api/demo/status').flush(null,{status:503,statusText:'Unavailable'});
    http.expectNone('/api/auth/csrf');
    http.expectNone('/api/auth/login');
    await vi.advanceTimersByTimeAsync(5000);
   }
   expect(fixture.componentInstance.pending()).toBe(true);
   expect(fixture.componentInstance.demoElapsedSeconds()).toBe(195);
   http.expectOne('/api/demo/status').flush({enabled:true});
   http.expectOne('/api/auth/csrf').flush(null,{status:204,statusText:'No Content'});
   http.expectOne('/api/auth/login').flush(null,{status:401,statusText:'Unauthorized'});
   expect(fixture.componentInstance.pending()).toBe(false);
   http.expectNone('/api/auth/login');http.verify();fixture.destroy();
  } finally { vi.useRealTimers(); }
 });
 it('retries a transient CSRF GET without repeating the login POST',async()=>{
  vi.useFakeTimers();
  try {
   TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting(),{provide:PUBLIC_DEMO_HOST,useValue:true}]});
   const fixture=TestBed.createComponent(Login),http=TestBed.inject(HttpTestingController);
   http.expectOne('/api/demo/status').flush({enabled:true});
   fixture.componentInstance.fillDemo('buyer@stockflow-demo.example');
   fixture.componentInstance.submit();
   http.expectOne('/api/auth/csrf').flush(null,{status:504,statusText:'Gateway Timeout'});
   http.expectNone('/api/auth/login');
   await vi.advanceTimersByTimeAsync(5000);
   http.expectOne('/api/auth/csrf').flush(null,{status:204,statusText:'No Content'});
   http.expectOne('/api/auth/login').flush(null,{status:503,statusText:'Unavailable'});
   await vi.advanceTimersByTimeAsync(5000);
   http.expectNone('/api/auth/login');
   expect(fixture.componentInstance.pending()).toBe(false);
   http.verify();fixture.destroy();
  } finally { vi.useRealTimers(); }
 });
 it('stops polling and releases the sign-in button at the four-minute deadline',async()=>{
  vi.useFakeTimers();
  try {
   TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting(),{provide:PUBLIC_DEMO_HOST,useValue:true}]});
   const fixture=TestBed.createComponent(Login),http=TestBed.inject(HttpTestingController);
   fixture.componentInstance.fillDemo('buyer@stockflow-demo.example');
   fixture.componentInstance.submit();
   for(let i=0;i<48;i++){
    http.expectOne('/api/demo/status').flush(null,{status:503,statusText:'Unavailable'});
    await vi.advanceTimersByTimeAsync(5000);
   }
   expect(fixture.componentInstance.demoState()).toBe('error');
   expect(fixture.componentInstance.pending()).toBe(false);
   http.expectNone('/api/auth/csrf');http.expectNone('/api/auth/login');
   await vi.advanceTimersByTimeAsync(10000);
   http.expectNone('/api/demo/status');http.verify();fixture.destroy();
  } finally { vi.useRealTimers(); }
 });
 it('does not send a demo login after availability reports disabled',()=>{
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting(),{provide:PUBLIC_DEMO_HOST,useValue:true}]});
  const fixture=TestBed.createComponent(Login),http=TestBed.inject(HttpTestingController);
  fixture.componentInstance.fillDemo('buyer@stockflow-demo.example');
  fixture.componentInstance.submit();
  http.expectOne('/api/demo/status').flush({enabled:false});
  expect(fixture.componentInstance.pending()).toBe(false);
  expect(fixture.componentInstance.message()).toContain('disabled');
  http.expectNone('/api/auth/csrf');http.expectNone('/api/auth/login');http.verify();
 });
 it('shows loading, retries temporary failures and reveals accounts after recovery',async()=>{
  vi.useFakeTimers();
  try {
   TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]});
   const fixture=TestBed.createComponent(Login),http=TestBed.inject(HttpTestingController);
   fixture.detectChanges();
   expect(fixture.nativeElement.textContent).toContain('Starting the StockFlow demo server');
   expect(fixture.nativeElement.querySelectorAll('.demo-account')).toHaveLength(0);
   http.expectOne('/api/demo/status').flush(null,{status:503,statusText:'Unavailable'});
   await vi.advanceTimersByTimeAsync(5000);
   expect(fixture.componentInstance.demoElapsedSeconds()).toBe(5);
   http.expectOne('/api/demo/status').flush({enabled:true});
   fixture.detectChanges();
   expect(fixture.nativeElement.querySelectorAll('.demo-account')).toHaveLength(4);
   http.verify();
   fixture.destroy();
  } finally { vi.useRealTimers(); }
 });
 it('reuses a homepage warm-up request instead of starting another',()=>{
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]});
  TestBed.inject(DemoAvailabilityService).start();
  const fixture=TestBed.createComponent(Login),http=TestBed.inject(HttpTestingController);
  http.expectOne('/api/demo/status').flush({enabled:true});
  expect(fixture.componentInstance.demoEnabled()).toBe(true);
  http.verify();
 });
 it('allows manual retry after a non-transient failure and respects disabled status',()=>{
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]});
  const fixture=TestBed.createComponent(Login),http=TestBed.inject(HttpTestingController);
  http.expectOne('/api/demo/status').flush(null,{status:403,statusText:'Forbidden'});
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Retry connection');
  fixture.componentInstance.retryDemo();
  http.expectOne('/api/demo/status').flush({enabled:false});
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('.demo-accounts')).toBeNull();
  http.verify();
 });
 it('keeps the authenticated session and retries navigation without another login',async()=>{
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]});
  const fixture=TestBed.createComponent(Login),component=fixture.componentInstance;
  const router=TestBed.inject(Router),http=TestBed.inject(HttpTestingController);
  http.expectOne('/api/demo/status').flush({enabled:false});
  const navigate=vi.spyOn(router,'navigate').mockRejectedValueOnce(new Error('Failed to load workspace')).mockResolvedValueOnce(true);
  component.form.setValue({email:'approver@example.test',password:'test-only-password'});
  component.submit();
  http.expectOne('/api/auth/csrf').flush(null,{status:204,statusText:'No Content'});
  http.expectOne('/api/auth/login').flush({accessToken:'test',user:{id:4,email:'approver@example.test',role:'APPROVER'}});
  await Promise.resolve();await Promise.resolve();
  expect(TestBed.inject(AuthStore).isAuthenticated()).toBe(true);
  expect(component.message()).toContain('workspace could not load');
  expect(component.form.controls.password.value).toBe('');
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Continue to workspace');
  await component.openWorkspace();
  expect(navigate).toHaveBeenCalledTimes(2);
  http.expectNone('/api/auth/login');
  http.verify();
 });
 it('shows public credentials only when the backend enables them and fills the normal sign-in form',()=>{
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]});
  const fixture=TestBed.createComponent(Login),http=TestBed.inject(HttpTestingController);
  http.expectOne('/api/demo/status').flush({enabled:true});fixture.detectChanges();
  expect(fixture.nativeElement.querySelectorAll('.demo-account')).toHaveLength(4);
  expect(fixture.nativeElement.querySelector('.login-shell.has-demo > .login-card')).not.toBeNull();
  expect(fixture.nativeElement.querySelector('.login-shell.has-demo > .demo-accounts')).not.toBeNull();
  expect(fixture.nativeElement.querySelector('#demo-heading').textContent).toContain('Demo login details for recruiters');
  expect(fixture.nativeElement.textContent).toContain('cannot be deactivated or reassigned');
  expect(fixture.nativeElement.textContent).toContain('create a sample employee');
  fixture.componentInstance.fillDemo('buyer@stockflow-demo.example');
  expect(fixture.componentInstance.form.getRawValue()).toEqual({email:'buyer@stockflow-demo.example',password:'StockFlowDemo2026!'});
  http.expectNone('/api/auth/login');http.verify();
 });
});
