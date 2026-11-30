import { Component, signal, inject } from '@angular/core';
import { AuthStore } from '../../../core/auth/services/auth.store';
import { RouterLink } from '@angular/router';
@Component({selector:'app-navbar', imports:[RouterLink], templateUrl:'./navbar.html', styleUrl:'./navbar.scss'})
export class Navbar { readonly auth = inject(AuthStore); protected readonly open = signal(false); }
