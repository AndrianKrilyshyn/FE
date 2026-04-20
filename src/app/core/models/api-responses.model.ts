// --- Auth DTOs ---

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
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
  title: string;
  durationMinutes: number;
  contentSchema: import('./test.model').ContentSchema;
}

// --- Presigned URL DTO ---

export interface PresignedUrlResponse {
  urls: string[];
}

// --- Report DTOs ---

export interface ProctoringReport {
  id: string;
  attemptId: string;
  trustScore: number;
  totalViolations: number;
  reportMetadata: ReportMetadata;
}

export interface AttemptDetail extends ProctoringReport {
  candidateEmail: string;
  candidateName: string;
  testTitle: string;
  startedAt: string;
  finishedAt: string;
  answersJson?: string;
  contentSchema?: import('./test.model').ContentSchema;
}

export interface ReportMetadata {
  clips?: SuspiciousClip[];
  detections?: Detection[];
}

export interface SuspiciousClip {
  url: string;
  startTime: number;
  endTime: number;
  reason: string;
}

export interface Detection {
  timestamp: number;
  type: string;
  confidence: number;
}

// --- Answers DTO ---

export interface AnswersPayload {
  [questionId: string]: string | string[];  // optionId or optionId[] for multi-choice, text for text
}
