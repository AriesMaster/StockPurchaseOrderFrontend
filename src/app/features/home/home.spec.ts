import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect } from 'vitest';
import { Home } from './home';
import { AuthStore } from '../../core/auth/services/auth.store';

describe('StockFlow home',()=>{
 it('describes implemented capabilities and links to the public demo',()=>{
  TestBed.configureTestingModule({providers:[provideRouter([])]});
  const fixture=TestBed.createComponent(Home);fixture.detectChanges();
  const root:HTMLElement=fixture.nativeElement;
  expect(root.querySelectorAll('#features article')).toHaveLength(6);
  expect(root.querySelectorAll('#roles article')).toHaveLength(4);
  expect(root.textContent).not.toContain('Planned business workflow');
  expect(root.querySelector('.actions a')?.getAttribute('href')).toBe('/dashboard');
  TestBed.inject(AuthStore).setSession({accessToken:'test',user:{id:1,email:'test@example.test',role:'ADMIN'}});
  fixture.detectChanges();
  expect(root.querySelector('.actions a')?.getAttribute('href')).toBe('/dashboard');
 });
});
