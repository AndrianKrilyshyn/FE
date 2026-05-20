// --- Auth DTOs ---

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  role: 'EXAMINER';  // Only examiners register
}

export interface AuthResponse {
  token: string;
}

// --- Candidate DTOs ---

export interface CandidateStartRequest {
  accessCode: string;
  candidateEmail: string;
  candidateName: string;
}

export interface CandidateStartResponse {
  attemptId: string;
  testId: string;
  testTitle: string;
  durationMinutes: number;
  contentSchema: import('../models/test.model').ContentSchema;
}

// --- Presigned URL DTO ---

export interface PresignedUrlResponse {
  urls: string[];
}

// --- Report DTOs ---

export type EventCategory =
  | 'LOOK_AWAY'
  | 'NO_FACE'
  | 'MULTIPLE_FACES'
  | 'PHONE'
  | 'TAB_SWITCH'
  | 'FULLSCREEN_EXIT'
  | 'AUDIO_ANOMALY'
  | 'SUSPICIOUS_BEHAVIOR';

export type EventSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Violation {
  category: EventCategory;
  startTimeSec: number;
  endTimeSec: number;
  severity: EventSeverity;
  confidence: number;
}

export interface ProctoringEvent {
  startTimeSec: number;
  endTimeSec: number;
  severity: EventSeverity;
  confidence: number;
  thumbnailUrl?: string;
  clipUrl?: string;
  violations: Violation[];
}

export interface ProctoringReport {
  id: string;
  attemptId: string;
  trustScore: number;
  totalViolations: number;
  recordingDurationSec: number;
  events: ProctoringEvent[];
}

/** Aggregated breakdown — computed on the frontend from events[].violations[] */
export interface CategoryBreakdownItem {
  category: EventCategory;
  count: number;
  totalDurationSec: number;
}

export interface AttemptDetail {
  attemptId: string;
  candidateEmail: string;
  candidateName: string;
  testTitle: string;
  status: import('../models/attempt.model').AttemptStatus;
  startedAt: string;
  finishedAt?: string;
  answersJson: string;
  contentSchema: import('../models/test.model').ContentSchema;
  report: ProctoringReport | null;
}

// --- Answers DTO ---

export interface AnswersPayload {
  [questionId: string]: string | string[];  // optionId or optionId[] for multi-choice, text for text
}
