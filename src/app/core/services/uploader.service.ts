import { Injectable, inject, OnDestroy, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject, from, of, EMPTY, throwError, merge } from 'rxjs';
import {
  switchMap, catchError, tap, retry, finalize,
  takeUntil, filter, concatMap, delay,
} from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { PresignedUrlResponse } from '../models/api-responses.model';
import { RetryQueueService } from './retry-queue.service';
import { UploadStateService } from './upload-state.service';

@Injectable({ providedIn: 'root' })
export class UploaderService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly retryQueue = inject(RetryQueueService);
  private readonly uploadState = inject(UploadStateService);
  private readonly zone = inject(NgZone);

  private readonly destroy$ = new Subject<void>();

  /** In-memory queue of presigned upload URLs */
  private presignedUrls: string[] = [];
  private currentAttemptId: string | null = null;
  private isFetchingUrls = false;

  constructor() {
    // Listen for network recovery — drain retry queue automatically
    this.zone.runOutsideAngular(() => {
      window.addEventListener('online', () => {
        this.zone.run(() => this.drainRetryQueue());
      });
    });
  }

  /** Initialize the uploader for a specific attempt */
  async init(attemptId: string): Promise<void> {
    this.currentAttemptId = attemptId;
    this.uploadState.reset();
    await this.ensurePresignedUrls(attemptId);

    // Drain any leftover chunks from a previous session (F5 recovery)
    await this.retryQueue.refreshCount();
    const leftover = await this.retryQueue.dequeueAll(attemptId);
    if (leftover.length > 0) {
      this.uploadState.failedCount.set(leftover.length);
      this.drainRetryQueue();
    }
  }

  /**
   * Upload a single video chunk.
   * Takes the next presigned URL from the queue and PUTs the blob.
   * On failure, persists to IndexedDB and schedules retry.
   */
  uploadChunk(blob: Blob, attemptId: string): void {
    this.uploadState.incrementPending();
    this.consumeUrl(attemptId).then(url => {
      if (!url) {
        console.error('[UPLOADER] No presigned URL available — persisting to retry queue');
        this.persistToRetryQueue(blob, '', attemptId);
        return;
      }
      this.uploadState.incrementInFlight();

      this.putToS3(blob, url).pipe(
        retry({
          count: 3,
          delay: (_error, retryCount) => {
            const backoffMs = Math.min(
              2000 * Math.pow(2, retryCount - 1),
              environment.maxRetryDelayMs,
            );
            return of(null).pipe(delay(backoffMs));
          },
        }),
        finalize(() => this.uploadState.decrementInFlight()),
        takeUntil(this.destroy$),
      ).subscribe({
        next: () => this.uploadState.markUploaded(),
        error: (err) => {
          console.error('[UPLOADER] Chunk failed permanently, adding to retry queue', err);
          this.persistToRetryQueue(blob, url, attemptId);
        },
      });
    });
  }

  /** Process all items in the IndexedDB retry queue */
  drainRetryQueue(): void {
    if (!this.currentAttemptId) return;
    const attemptId = this.currentAttemptId;

    from(this.retryQueue.dequeueAll(attemptId)).pipe(
      switchMap(items => {
        if (items.length === 0) return EMPTY;
        return from(items).pipe(
          concatMap(item => {
            this.uploadState.incrementInFlight();
            return this.putToS3(item.blob, item.presignedUrl).pipe(
              retry({
                count: 5,
                delay: (_error, retryCount) => {
                  const backoffMs = Math.min(
                    2000 * Math.pow(2, retryCount - 1),
                    environment.maxRetryDelayMs,
                  );
                  return of(null).pipe(delay(backoffMs));
                },
              }),
              tap(() => {
                if (item.id !== undefined) {
                  this.retryQueue.remove(item.id);
                }
                this.uploadState.markRetrySuccess();
              }),
              catchError(err => {
                console.error('[Uploader] Retry queue item failed permanently', err);
                return EMPTY;
              }),
              finalize(() => this.uploadState.decrementInFlight()),
            );
          }),
        );
      }),
      takeUntil(this.destroy$),
    ).subscribe();
  }

  /**
   * Returns a promise that resolves when all uploads (including retry queue) are done.
   * Polls every 500ms.
   */
  waitForAllUploads(): Promise<void> {
    return new Promise<void>(resolve => {
      const check = () => {
        if (this.uploadState.isAllComplete()) {
          resolve();
        } else {
          setTimeout(check, 500);
        }
      };
      check();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // --- Private helpers ---

  private putToS3(blob: Blob, url: string): Observable<void> {
    return this.http.put<void>(url, blob, {
      headers: { 'Content-Type': 'video/webm' },
    });
  }

  private async persistToRetryQueue(blob: Blob, url: string, attemptId: string): Promise<void> {
    await this.retryQueue.enqueue(blob, url, attemptId);
    this.uploadState.markFailed();
  }

  /**
   * Get the next presigned URL. If running low, fetch more from backend.
   */
  private async consumeUrl(attemptId: string): Promise<string | null> {
    // Proactively refill when below threshold
    if (this.presignedUrls.length <= environment.minUrlThreshold && !this.isFetchingUrls) {
      await this.ensurePresignedUrls(attemptId);
    }

    return this.presignedUrls.shift() ?? null;
  }

  private async ensurePresignedUrls(attemptId: string): Promise<void> {
    if (this.isFetchingUrls) return;
    this.isFetchingUrls = true;
    try {
      const res = await this.fetchPresignedUrls(attemptId, environment.presignedUrlBatchSize);
      this.presignedUrls.push(...res.urls);
    } catch (err) {
      console.error('[UPLOADER] Failed to fetch presigned URLs', err);
    } finally {
      this.isFetchingUrls = false;
    }
  }

  private fetchPresignedUrls(attemptId: string, count: number): Promise<PresignedUrlResponse> {
    return new Promise((resolve, reject) => {
      this.http
        .get<PresignedUrlResponse>(
          `${environment.apiUrl}/attempts/${attemptId}/video-upload-urls`,
          { params: { count: count.toString() } },
        )
        .subscribe({ next: resolve, error: reject });
    });
  }
}
