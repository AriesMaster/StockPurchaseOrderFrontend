import { Component, signal, computed, inject, DestroyRef, InjectionToken } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { switchMap, finalize, timeout, throwError } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DemoAvailabilityService, DEMO_STARTUP_WINDOW_MS, retryDemoRequest } from '../../../core/auth/services/demo-availability.service';
import { AuthStore } from '../../../core/auth/services/auth.store';
import { AuthResponse } from '../../../core/auth/models/auth.models';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, isDemoAccount } from '../../../core/auth/models/demo-accounts';

/** Only the deliberately public portfolio host can show demo details before status resolves. */
export const PUBLIC_DEMO_HOST = new InjectionToken<boolean>('Public StockFlow demo host', {
  providedIn: 'root',
  factory: () => inject(DOCUMENT).location?.hostname === 'stockflow-management.netlify.app',
});

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly pending = signal(false);
  readonly navigating = signal(false);
  readonly signedIn = signal(false);
  readonly showPassword = signal(false);
  readonly message = signal('');
  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  private readonly demo = inject(DemoAvailabilityService);
  private readonly publicDemoHost = inject(PUBLIC_DEMO_HOST);
  readonly demoEnabled = computed(() => this.demo.state() === 'ready' ||
    (this.publicDemoHost && this.demo.state() !== 'disabled'));
  readonly demoState=computed(()=>this.demo.state()==='idle'?'loading':this.demo.state());
  readonly demoElapsedSeconds=this.demo.elapsedSeconds;
  readonly demoAccounts=DEMO_ACCOUNTS;
  readonly demoPassword=DEMO_PASSWORD;

  constructor(){
    if(this.demo.state()==='idle') this.demo.start();
  }

  retryDemo(): void {
    if(this.demo.state()==='error') this.demo.start();
  }

  fillDemo(email:string):void {
    if(!this.demoEnabled()||this.pending()||this.signedIn())return;
    this.form.setValue({email,password:this.demoPassword});
    this.message.set('');
  }

  async openWorkspace(): Promise<void> {
    if (!this.signedIn() || this.navigating()) return;
    this.navigating.set(true);
    this.message.set('');
    try {
      const opened = await this.router.navigate(['/dashboard']);
      if (!opened && !this.destroyRef.destroyed) this.message.set('You signed in, but the workspace did not open. Try Continue to workspace.');
    } catch {
      if (!this.destroyRef.destroyed) this.message.set('You signed in, but the workspace could not load. Try Continue to workspace.');
    } finally {
      if (!this.destroyRef.destroyed) this.navigating.set(false);
    }
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.pending() || this.navigating() || this.signedIn() || this.form.invalid) return;
    this.pending.set(true);
    this.message.set('');
    const credentials = this.form.getRawValue();
    const demoSignIn = this.publicDemoHost && isDemoAccount(credentials.email);
    const csrf = this.http.get<void>('/api/auth/csrf');
    // Join the existing warm-up. Retry only safe preflight GETs if the server sleeps again.
    // The entire demo preflight has one deadline, including availability and CSRF.
    const preflight = demoSignIn ? this.demo.whenResolved().pipe(
      switchMap(result => result === 'ready'
        ? retryDemoRequest(csrf)
        : throwError(() => new HttpErrorResponse({status:503}))),
      timeout(DEMO_STARTUP_WINDOW_MS)
    ) : csrf.pipe(timeout(30000));
    preflight.pipe(
      switchMap(() => this.http.post<AuthResponse>('/api/auth/login', credentials).pipe(timeout(30000))),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.pending.set(false); this.form.controls.password.reset(); }),
    ).subscribe({
      next: response => {
        this.auth.setSession(response);
        this.signedIn.set(true);
        void this.openWorkspace();
      },
      error: (error: HttpErrorResponse) => {
        this.message.set(demoSignIn && this.demo.state() === 'disabled' ? 'Demo sign-in is currently disabled.' :
          error.status === 401 ? 'Invalid email or password.' :
          error.status === 403 ? 'Security verification failed. Please try again.' :
          demoSignIn ? 'The demo server could not complete sign-in. Select your account and try again.' :
          'Unable to sign in right now. Please try again.');
      },
    });
  }
}
