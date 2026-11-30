import { Component, inject } from '@angular/core';
import { DemoAvailabilityService } from './core/auth/services/demo-availability.service';
import { RouterOutlet } from '@angular/router';
@Component({selector:'app-root',imports:[RouterOutlet],templateUrl:'./app.html',styleUrl:'./app.scss'})
export class App { constructor(){ inject(DemoAvailabilityService).start(); } }
