import { Injectable, inject, signal, NgZone, OnDestroy } from '@angular/core';
import { Subject, fromEvent, Subscription } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { UploaderService } from './uploader.service';

/** Selects the best supported MIME type for MediaRecorder */
function selectMimeType(): string {
  const preferred = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of preferred) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return ''; // let browser pick default
}

@Injectable({ providedIn: 'root' })
export class MediaCaptureService implements OnDestroy {
  private readonly uploader = inject(UploaderService);
  private readonly zone = inject(NgZone);

  private recorder: MediaRecorder | null = null;
  private dataSubscription: Subscription | null = null;
  private readonly destroy$ = new Subject<void>();

  /** The active camera MediaStream */
  readonly stream = signal<MediaStream | null>(null);

  /** Whether recording is currently active */
  readonly isRecording = signal(false);

  /** The MIME type being used for recording */
  readonly mimeType = signal('');

  /**
   * Request camera access.
   * Video only — audio is not recorded per spec.
   */
  async requestCamera(): Promise<MediaStream> {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 15, max: 24 },
        },
        audio: false,
      });
      this.stream.set(mediaStream);
      return mediaStream;
    } catch (err) {
      this.stream.set(null);
      throw err;
    }
  }

  /**
   * Start recording video in 30s chunks.
   * Each chunk is automatically piped to UploaderService.
   */
  startRecording(attemptId: string): void {
    const currentStream = this.stream();
    if (!currentStream) {
      throw new Error('Camera not initialized. Call requestCamera() first.');
    }

    const mime = selectMimeType();
    this.mimeType.set(mime);

    this.recorder = new MediaRecorder(currentStream, {
      mimeType: mime || undefined,
    });

    // Use RxJS to handle the ondataavailable event stream
    this.dataSubscription = fromEvent<BlobEvent>(this.recorder, 'dataavailable')
      .pipe(takeUntil(this.destroy$))
      .subscribe(event => {
        if (event.data && event.data.size > 0) {
          this.uploader.uploadChunk(event.data, attemptId);
        }
      });

    // Start with timeslice = 30s
    this.recorder.start(environment.chunkDurationMs);
    this.isRecording.set(true);
  }

  /**
   * Stop recording. Returns a promise that resolves after the final
   * dataavailable event has been processed.
   */
  stopRecording(): Promise<void> {
    return new Promise<void>((resolve) => {
      if (!this.recorder || this.recorder.state === 'inactive') {
        this.isRecording.set(false);
        resolve();
        return;
      }

      // The 'stop' event fires after the final 'dataavailable'
      this.recorder.addEventListener('stop', () => {
        this.isRecording.set(false);
        this.cleanupRecorder();
        resolve();
      }, { once: true });

      this.recorder.stop();
    });
  }

  /** Release camera — stop all tracks */
  releaseCamera(): void {
    const currentStream = this.stream();
    if (currentStream) {
      currentStream.getTracks().forEach(track => track.stop());
      this.stream.set(null);
    }
    this.cleanupRecorder();
  }

  /** Check if the browser supports MediaRecorder with WebM */
  static isBrowserSupported(): boolean {
    if (typeof MediaRecorder === 'undefined') return false;
    return MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      || MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      || MediaRecorder.isTypeSupported('video/webm');
  }

  ngOnDestroy(): void {
    this.releaseCamera();
    this.destroy$.next();
    this.destroy$.complete();
  }

  private cleanupRecorder(): void {
    this.dataSubscription?.unsubscribe();
    this.dataSubscription = null;
    this.recorder = null;
  }
}
