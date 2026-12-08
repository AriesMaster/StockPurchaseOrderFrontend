import { Injectable, inject, signal, DestroyRef } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, of, map, catchError, tap, shareReplay, timeout, retry, timer, throwError, TimeoutError, Subscription } from 'rxjs';

export const DEMO_STARTUP_WINDOW_MS = 240_000;
type DemoResult = 'ready'|'disabled'|'error';

/** Retry only safe GET requests within an overall deadline, not sign-in POSTs. */
export function retryDemoRequest<T>(request: Observable<T>): Observable<T> {
  return request.pipe(
    timeout(15_000),
    retry({delay:error=>{
      const transient = error instanceof TimeoutError ||
        (error instanceof HttpErrorResponse && (error.status===0 || error.status===408 || error.status===429 || error.status>=500));
      return transient ? timer(5_000) : throwError(()=>error);
    }}),
    timeout(DEMO_STARTUP_WINDOW_MS)
  );
}

@Injectable({providedIn:'root'})
export class DemoAvailabilityService {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  readonly state = signal<'idle'|'loading'|DemoResult>('idle');
  readonly elapsedSeconds = signal(0);
  private clock?: Subscription;
  private attempt?: Observable<DemoResult>;

  start(): void {
    if (this.state() !== 'idle' && this.state() !== 'error') return;
    this.state.set('loading');
    this.elapsedSeconds.set(0);
    const started = Date.now();
    this.clock = timer(1000,1000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() =>
      this.elapsedSeconds.set(Math.floor((Date.now()-started)/1000)));
    this.attempt = retryDemoRequest(this.http.get<{enabled:boolean}>('/api/demo/status')).pipe(
      map((result): DemoResult => result.enabled===true?'ready':'disabled'),
      catchError(() => of('error' as const)),
      tap(result => { this.clock?.unsubscribe(); this.state.set(result); }),
      takeUntilDestroyed(this.destroyRef),
      shareReplay({bufferSize:1,refCount:false})
    );
    this.attempt.subscribe();
  }

  /** Join the existing homepage/login warm-up rather than issuing a duplicate probe. */
  whenResolved(): Observable<DemoResult> {
    const state = this.state();
    if (state === 'ready' || state === 'disabled') return of(state);
    this.start();
    return this.attempt!;
  }
}
