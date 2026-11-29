import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { App } from './app';
describe('App',()=>{it('creates the application shell',async()=>{await TestBed.configureTestingModule({imports:[App],providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]}).compileComponents();expect(TestBed.createComponent(App).componentInstance).toBeTruthy();const http=TestBed.inject(HttpTestingController);http.expectOne('/api/demo/status').flush({enabled:true});http.verify();});});