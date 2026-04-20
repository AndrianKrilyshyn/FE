import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class UploadStateService {
  /** Chunks currently being uploaded */
  readonly pendingCount = signal(0);

  /** Chunks successfully uploaded */
  readonly uploadedCount = signal(0);

  /** Chunks in the IndexedDB retry queue */
  readonly failedCount = signal(0);

  /** Number of in-flight HTTP requests right now */
  readonly inFlightCount = signal(0);

  /** True when there's nothing left to upload and nothing in retry queue */
  readonly isAllComplete = computed(
    () => this.pendingCount() === 0 && this.failedCount() === 0 && this.inFlightCount() === 0,
  );

  /** Total chunks produced by MediaRecorder so far */
  readonly totalChunks = computed(() => this.pendingCount() + this.uploadedCount() + this.failedCount());

  incrementPending(): void {
    this.pendingCount.update(n => n + 1);
  }

  markUploaded(): void {
    this.pendingCount.update(n => Math.max(0, n - 1));
    this.uploadedCount.update(n => n + 1);
  }

  markFailed(): void {
    this.pendingCount.update(n => Math.max(0, n - 1));
    this.failedCount.update(n => n + 1);
  }

  markRetrySuccess(): void {
    this.failedCount.update(n => Math.max(0, n - 1));
    this.uploadedCount.update(n => n + 1);
  }

  incrementInFlight(): void {
    this.inFlightCount.update(n => n + 1);
  }

  decrementInFlight(): void {
    this.inFlightCount.update(n => Math.max(0, n - 1));
  }

  reset(): void {
    this.pendingCount.set(0);
    this.uploadedCount.set(0);
    this.failedCount.set(0);
    this.inFlightCount.set(0);
  }
}
