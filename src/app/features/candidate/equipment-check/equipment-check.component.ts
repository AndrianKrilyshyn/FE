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

        @if (!permissionRequested()) {
          <!-- Heads-up screen BEFORE requesting permissions -->
          <div class="heads-up">
            <p class="subtitle">Before starting, we need access to your camera and microphone.</p>

            <div class="requirements-list">
              <div class="requirement-item">
                <div class="req-icon camera">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="23 7 16 12 23 17 23 7"/>
                    <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
                  </svg>
                </div>
                <div class="req-text">
                  <strong>Camera & microphone</strong>
                  <span>Your webcam and mic will record during the assessment</span>
                </div>
              </div>
              <div class="requirement-item">
                <div class="req-icon lighting">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="5"/>
                    <line x1="12" y1="1" x2="12" y2="3"/>
                    <line x1="12" y1="21" x2="12" y2="23"/>
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                    <line x1="1" y1="12" x2="3" y2="12"/>
                    <line x1="21" y1="12" x2="23" y2="12"/>
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                  </svg>
                </div>
                <div class="req-text">
                  <strong>Good lighting</strong>
                  <span>Make sure your face is clearly visible and well-lit</span>
                </div>
              </div>
              <div class="requirement-item">
                <div class="req-icon face">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M8 14s1.5 2 4 2 4-2 4-2"/>
                    <line x1="9" y1="9" x2="9.01" y2="9"/>
                    <line x1="15" y1="9" x2="15.01" y2="9"/>
                  </svg>
                </div>
                <div class="req-text">
                  <strong>Face visible</strong>
                  <span>Stay centered in frame — only you should be visible</span>
                </div>
              </div>
            </div>

            <p class="permission-note">
              Your browser will ask for permission to use the camera and microphone.
              Please click <strong>Allow</strong> when prompted.
            </p>

            @if (!browserSupported()) {
              <p-message severity="warn" styleClass="w-full">
                <span>Your browser does not support video recording. Please use <strong>Chrome</strong> or <strong>Firefox</strong>.</span>
              </p-message>
            } @else {
              <p-button
                label="Enable Camera & Microphone"
                icon="pi pi-video"
                styleClass="w-full enable-btn"
                (onClick)="enableCamera()" />
            }
          </div>
        } @else {
          <!-- Camera preview AFTER permission granted (or error) -->
          <p class="subtitle">Verify your camera is working correctly</p>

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
              (onClick)="enableCamera()"
              styleClass="w-full" />
          }

          @if (cameraActive()) {
            <p-button
              label="Start Assessment"
              icon="pi pi-arrow-right"
              iconPos="right"
              styleClass="w-full start-btn"
              (onClick)="onStart()" />
          }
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

    /* Heads-up screen */
    .heads-up {
      display: flex;
      flex-direction: column;
      gap: 20px;
      text-align: left;
    }
    .heads-up .subtitle {
      text-align: center;
    }
    .requirements-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .requirement-item {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      padding: 14px 16px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
    }
    .req-icon {
      flex-shrink: 0;
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .req-icon.camera {
      background: rgba(108, 99, 255, 0.12);
      color: var(--color-primary);
    }
    .req-icon.lighting {
      background: rgba(250, 204, 21, 0.12);
      color: #facc15;
    }
    .req-icon.face {
      background: rgba(34, 197, 94, 0.12);
      color: var(--color-success);
    }
    .req-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .req-text strong {
      font-size: 0.875rem;
      color: var(--color-text);
    }
    .req-text span {
      font-size: 0.75rem;
      color: var(--color-muted);
    }
    .permission-note {
      font-size: 0.8125rem;
      color: var(--color-muted);
      text-align: center;
      margin: 0;
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      background: var(--color-surface);
      border: 1px dashed var(--color-border);
    }

    /* Camera preview */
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
  private readonly candidateSession = inject(CandidateSessionService);

  private readonly videoEl = viewChild<ElementRef<HTMLVideoElement>>('videoPreview');

  readonly cameraActive = signal(false);
  readonly error = signal('');
  readonly browserSupported = signal(true);
  readonly permissionRequested = signal(false);

  private accessCode = '';

  ngOnInit(): void {
    this.accessCode = this.route.parent?.snapshot.paramMap.get('accessCode') || '';

    // Verify session exists
    if (!this.candidateSession.hasSession) {
      this.router.navigate(['/test', this.accessCode]);
      return;
    }

    this.browserSupported.set(MediaCaptureService.isBrowserSupported());
  }

  /** User clicks "Enable Camera" — only THEN do we request permission */
  async enableCamera(): Promise<void> {
    this.permissionRequested.set(true);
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
        this.error.set('Camera/microphone access was denied. Please allow permissions in your browser settings and try again.');
      } else if (err.name === 'NotFoundError') {
        this.error.set('No camera found. Please connect a webcam and try again.');
      } else {
        this.error.set(`Camera error: ${err.message || 'Unknown error'}`);
      }
    }
  }

  onStart(): void {
    this.router.navigate(['/test', this.accessCode, 'run']);
  }

  ngOnDestroy(): void {
    // Don't release camera — test-runner will use it
  }
}
