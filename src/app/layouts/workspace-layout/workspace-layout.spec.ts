import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { describe,it,expect } from 'vitest';
import { WorkspaceLayout } from './workspace-layout';
import { AuthStore } from '../../core/auth/services/auth.store';

describe('Workspace shell',()=>{
 it('shows account identity and keeps administration links restricted',()=>{
  TestBed.configureTestingModule({providers:[provideRouter([]),provideHttpClient()]});
  const auth=TestBed.inject(AuthStore);
  auth.setSession({accessToken:'test',user:{id:3,email:'warehouse@example.test',role:'WAREHOUSE_OFFICER'}});
  const fixture=TestBed.createComponent(WorkspaceLayout);fixture.detectChanges();
  const root:HTMLElement=fixture.nativeElement;
  expect(root.querySelector('header')?.textContent).toContain('Warehouse Officer');
  expect(root.querySelector('nav a[href="/dashboard/deliveries"]')).not.toBeNull();
  expect(root.querySelector('nav a[href="/dashboard/employees"]')).toBeNull();
  expect(root.querySelector('footer')?.textContent).toContain('Portfolio project');
  expect(root.querySelector('footer')?.textContent).not.toContain('Development preview');
  auth.enterDemo();fixture.detectChanges();
  expect(root.querySelector('header')?.textContent).toContain('Demo visitor');
  expect(root.textContent).toContain('All records are fictional');
  expect(root.querySelector('nav a[href="/dashboard/employees"]')).toBeNull();
  expect(auth.accessToken()).toBeNull();
 });
});
