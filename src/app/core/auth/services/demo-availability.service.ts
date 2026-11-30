import { Injectable, inject, signal, DestroyRef } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timeout, retry, timer, throwError, TimeoutError, Subscription } from 'rxjs';

@Injectable({providedIn:'root'})
export class DemoAvailabilityService {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  readonly state = signal<'idle'|'loading'|'ready'|'disabled'|'error'>('idle');
  readonly elapsedSeconds = signal(0);
  private clock?: Subscription;

  start(): void {
    if (this.state() !== 'idle' && this.state() !== 'error') return;
    this.state.set('loading');
    this.elapsedSeconds.set(0);
    const started = Date.now();
    this.clock = timer(1000,1000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() =>
      this.elapsedSeconds.set(Math.floor((Date.now()-started)/1000)));
    this.http.get<{enabled:boolean}>('/api/demo/status').pipe(
      timeout(15000),
      retry({count:5,delay:error=>{
        const transient = error instanceof TimeoutError ||
          (error instanceof HttpErrorResponse && (error.status===0 || error.status===408 || error.status===429 || error.status>=500));
        return transient ? timer(5000) : throwError(()=>error);
      }}),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: result => { this.clock?.unsubscribe(); this.state.set(result.enabled===true?'ready':'disabled'); },
      error: () => { this.clock?.unsubscribe(); this.state.set('error'); }
    });
  }
}
