import { Component, inject, signal, OnInit, OnDestroy, ElementRef, viewChild } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { MediaCaptureService } from '../../../core/services/media-capture.service';
import { CandidateSessionService } from '../../../core/services/candidate-session.service';

@Component({
  selector: 'app-equipment-check',
  standalone: true,
  imports: [ButtonModule, MessageModule],
  template: `
    <div class="equipment-page">
      <div class="equipment-card glass-card">
        <h1>Equipment Check</h1>
        <p class="subtitle">We need to verify your camera before starting the assessment</p>

        <div class="preview-container" [class.active]="cameraActive()">
          <video #videoPreview autoplay playsinline muted></video>
          @if (!cameraActive() && !error()) {
            <div class="preview-placeholder">
              <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24"
                   fill="none" stroke="var(--color-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="23 7 16 12 23 17 23 7"/>
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
              </svg>
              <p>Requesting camera access...</p>
            </div>
          }
          @if (cameraActive()) {
            <div class="camera-status">
              <span class="status-dot active"></span>
              <span>Camera Active</span>
            </div>
          }
        </div>

        @if (error()) {
          <p-message severity="error" styleClass="w-full">
            <span>{{ error() }}</span>
          </p-message>
          <p-button
            label="Retry Camera Access"
            severity="secondary"
            [outlined]="true"
            (onClick)="requestCamera()"
            styleClass="w-full" />
        }

        @if (!browserSupported()) {
          <p-message severity="warn" styleClass="w-full">
            <span>Your browser does not support video recording. Please use <strong>Chrome</strong> or <strong>Firefox</strong>.</span>
          </p-message>
        }

        @if (cameraActive() && browserSupported()) {
          <p-button
            label="Start Assessment"
            icon="pi pi-arrow-right"
            iconPos="right"
            styleClass="w-full start-btn"
            (onClick)="onStart()" />
        }
      </div>
    </div>
  `,
  styles: [`
    .equipment-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--color-bg);
      padding: 24px;
    }
    .equipment-card {
      width: 100%;
      max-width: 560px;
      padding: 40px 32px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      text-align: center;
    }
    .equipment-card h1 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 700;
    }
    .subtitle {
      margin: 0;
      color: var(--color-muted);
      font-size: 0.875rem;
    }
    .preview-container {
      position: relative;
      width: 100%;
      aspect-ratio: 4 / 3;
      border-radius: var(--radius-md);
      overflow: hidden;
      background: var(--color-surface);
      border: 2px solid var(--color-border);
      transition: var(--transition-default);
    }
    .preview-container.active {
      border-color: var(--color-success);
      box-shadow: 0 0 20px rgba(34, 197, 94, 0.15);
    }
    .preview-container video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transform: scaleX(-1);
    }
    .preview-placeholder {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    .preview-placeholder p {
      color: var(--color-muted);
      font-size: 0.875rem;
    }
    .camera-status {
      position: absolute;
      bottom: 12px;
      left: 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: var(--radius-sm);
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(8px);
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--color-success);
    }
    .start-btn {
      margin-top: 8px;
    }
    .w-full { width: 100%; }
  `],
})
export class EquipmentCheckComponent implements OnInit, OnDestroy {
  private readonly mediaCapture = inject(MediaCaptureService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(CandidateSessionService);

  private readonly videoEl = viewChild<ElementRef<HTMLVideoElement>>('videoPreview');

  readonly cameraActive = signal(false);
  readonly error = signal('');
  readonly browserSupported = signal(true);

  ngOnInit(): void {
    // Verify session exists
    if (!this.session.hasSession()) {
      this.router.navigate(['/']);
      return;
    }

    this.browserSupported.set(MediaCaptureService.isBrowserSupported());
    if (this.browserSupported()) {
      this.requestCamera();
    }
  }

  async requestCamera(): Promise<void> {
    this.error.set('');
    try {
      const stream = await this.mediaCapture.requestCamera();
      this.cameraActive.set(true);

      setTimeout(() => {
        const video = this.videoEl()?.nativeElement;
        if (video) {
          video.srcObject = stream;
        }
      });
    } catch (err: any) {
      this.cameraActive.set(false);
      if (err.name === 'NotAllowedError') {
        this.error.set('Camera access was denied. Please allow camera permissions in your browser settings and try again.');
      } else if (err.name === 'NotFoundError') {
        this.error.set('No camera found. Please connect a webcam and try again.');
      } else {
        this.error.set(`Camera error: ${err.message || 'Unknown error'}`);
      }
    }
  }

  onStart(): void {
    this.router.navigate(['../run'], { relativeTo: this.route });
  }

  ngOnDestroy(): void {
    // Don't release camera — test-runner will use it
  }
}
