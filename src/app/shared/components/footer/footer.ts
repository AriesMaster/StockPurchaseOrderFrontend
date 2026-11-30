import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../../core/auth/services/auth.store';

@Component({selector:'app-footer', imports:[RouterLink], templateUrl:'./footer.html', styleUrl:'./footer.scss'})
export class Footer { readonly auth = inject(AuthStore); protected readonly year = new Date().getFullYear(); }
