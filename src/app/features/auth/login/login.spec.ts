import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { describe, it, expect, vi } from 'vitest';
import { Login } from './login';
import { AuthStore } from '../../../core/auth/services/auth.store';

describe('Login navigation recovery',()=>{
 it('keeps the authenticated session and retries navigation without another login',async()=>{
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]});
  const fixture=TestBed.createComponent(Login),component=fixture.componentInstance;
  const router=TestBed.inject(Router),http=TestBed.inject(HttpTestingController);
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
});
