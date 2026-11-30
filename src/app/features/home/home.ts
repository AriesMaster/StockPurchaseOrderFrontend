import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth/services/auth.store';

@Component({selector:'app-home', imports:[RouterLink], templateUrl:'./home.html', styleUrl:'./home.scss'})
export class Home {
  readonly auth = inject(AuthStore);
}
